# backend/products/views.py
from django.db.models import Q, Avg, Count, Case, When, IntegerField, Value
from rest_framework import viewsets, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from django.http import JsonResponse
from rest_framework.response import Response
from rest_framework.pagination import PageNumberPagination
from rest_framework.permissions import IsAuthenticated
from django.db.models import Q
from django.core.cache import cache
from django.utils.decorators import method_decorator
from django.views.decorators.cache import cache_page
from django.contrib.postgres.search import SearchVector, SearchQuery, SearchRank
import re
from .models import Product, ProductCategory, Brand, ProductReview
from .serializers import ProductSerializer, ProductReviewSerializer, ProductReviewCreateSerializer

def calculate_similarity(text1, text2):
    """Calculate simple similarity between two strings"""
    if not text1 or not text2:
        return 0
    
    text1 = text1.lower().strip()
    text2 = text2.lower().strip()
    
    if text1 == text2:
        return 100
    
    if text1 in text2 or text2 in text1:
        return 80
    
    # Check for partial matches
    words1 = set(text1.split())
    words2 = set(text2.split())
    
    if words1 & words2:  # Common words
        return 60
    
    # Check for character similarity (simple Levenshtein-like)
    common_chars = set(text1) & set(text2)
    if len(common_chars) > len(text1) * 0.5:
        return 40
    
    return 0

def get_search_synonyms(term):
    """Get synonyms for search terms to improve search results"""
    synonyms_map = {
        'hp': ['handphone', 'phone', 'smartphone', 'ponsel'],
        'handphone': ['hp', 'phone', 'smartphone', 'ponsel'],
        'phone': ['hp', 'handphone', 'smartphone', 'ponsel'],
        'smartphone': ['hp', 'handphone', 'phone', 'ponsel'],
        'ponsel': ['hp', 'handphone', 'phone', 'smartphone'],
        'laptop': ['notebook', 'komputer', 'pc'],
        'notebook': ['laptop', 'komputer', 'pc'],
        'komputer': ['laptop', 'notebook', 'pc', 'computer'],
        'pc': ['laptop', 'notebook', 'komputer', 'computer'],
        'computer': ['laptop', 'notebook', 'komputer', 'pc'],
        'baju': ['pakaian', 'clothing', 'shirt', 'kaos'],
        'pakaian': ['baju', 'clothing', 'shirt', 'kaos'],
        'clothing': ['baju', 'pakaian', 'shirt', 'kaos'],
        'shirt': ['baju', 'pakaian', 'clothing', 'kaos'],
        'kaos': ['baju', 'pakaian', 'clothing', 'shirt'],
        'sepatu': ['shoes', 'sandal', 'footwear'],
        'shoes': ['sepatu', 'sandal', 'footwear'],
        'sandal': ['sepatu', 'shoes', 'footwear'],
        'footwear': ['sepatu', 'shoes', 'sandal'],
        'elektronik': ['electronic', 'gadget', 'device'],
        'electronic': ['elektronik', 'gadget', 'device'],
        'gadget': ['elektronik', 'electronic', 'device'],
        'device': ['elektronik', 'electronic', 'gadget'],
        'game': ['gaming', 'permainan', 'console'],
        'gaming': ['game', 'permainan', 'console'],
        'permainan': ['game', 'gaming', 'console'],
        'console': ['game', 'gaming', 'permainan'],
    }
    
    term_lower = term.lower()
    synonyms = synonyms_map.get(term_lower, [])
    return [term_lower] + synonyms

def create_search_query(search_term):
    """Create advanced search query with fuzzy matching and synonyms"""
    if not search_term:
        return Q()
    
    search_term = search_term.strip().lower()
    words = search_term.split()
    
    # Get synonyms for the search term and individual words
    all_terms = get_search_synonyms(search_term)
    for word in words:
        if len(word) > 2:
            all_terms.extend(get_search_synonyms(word))
    
    # Remove duplicates while preserving order
    all_terms = list(dict.fromkeys(all_terms))
    
    # Build queries using all terms (original + synonyms)
    final_q = Q()
    
    for term in all_terms:
        # Exact match (highest priority)
        exact_q = Q(
            Q(name__iexact=term) |
            Q(brand__iexact=term) |
            Q(custom_brand__iexact=term)
        )
        
        # Contains match (high priority)
        contains_q = Q(
            Q(name__icontains=term) |
            Q(brand__icontains=term) |
            Q(custom_brand__icontains=term) |
            Q(description__icontains=term) |
            Q(category__name__icontains=term)
        )
        
        final_q |= exact_q | contains_q
    
    # Word-based search for original words (medium priority)
    word_q = Q()
    for word in words:
        if len(word) > 2:  # Skip very short words
            word_synonyms = get_search_synonyms(word)
            for syn in word_synonyms:
                word_q |= Q(
                    Q(name__icontains=syn) |
                    Q(brand__icontains=syn) |
                    Q(custom_brand__icontains=syn) |
                    Q(description__icontains=syn) |
                    Q(category__name__icontains=syn)
                )
    
    # Regex search for partial matches (lower priority)
    regex_pattern = '.*'.join(re.escape(char) for char in search_term if char.isalnum())
    regex_q = Q(
        Q(name__iregex=regex_pattern) |
        Q(brand__iregex=regex_pattern) |
        Q(custom_brand__iregex=regex_pattern)
    )
    
    return final_q | word_q | regex_q

class ProductPagination(PageNumberPagination):
    page_size = 12
    page_size_query_param = "page_size"
    max_page_size = 100

@method_decorator(cache_page(60 * 2), name='list')  # Cache list view for 2 minutes
class ProductViewSet(viewsets.ReadOnlyModelViewSet):
    """
    GET /api/products/
      - ?search=... / ?q=...
      - ?category=... (ID kategori atau nama kategori)
      - ?min_price=...&max_price=...
      - ?ordering=price|-price|created|-created|name|-name
      - ?page=1&page_size=12
    """
    queryset = Product.objects.filter(is_active=True).order_by("-id")
    serializer_class = ProductSerializer
    pagination_class = ProductPagination
    permission_classes = [AllowAny]  # Allow public access to product list

    def get_queryset(self):
        qs = super().get_queryset()
        p = self.request.query_params

        # filter berdasarkan seller untuk isolasi data
        seller_id = p.get("seller")
        if seller_id:
            try:
                seller_id = int(seller_id)
                qs = qs.filter(seller_id=seller_id)
            except (ValueError, TypeError):
                pass

        # Enhanced search with fuzzy matching and ranking
        search = p.get("search") or p.get("q")
        if search:
            search_query = create_search_query(search)
            qs = qs.filter(search_query)
            
            # Add relevance scoring
            search_lower = search.lower()
            qs = qs.annotate(
                relevance_score=Case(
                    # Exact name match (highest score)
                    When(name__iexact=search, then=Value(100)),
                    # Name contains search term
                    When(name__icontains=search, then=Value(90)),
                    # Brand exact match
                    When(Q(brand__iexact=search) | Q(custom_brand__iexact=search), then=Value(85)),
                    # Brand contains search term
                    When(Q(brand__icontains=search) | Q(custom_brand__icontains=search), then=Value(80)),
                    # Category match
                    When(category__name__icontains=search, then=Value(70)),
                    # Description contains search term
                    When(description__icontains=search, then=Value(60)),
                    # Default score for other matches
                    default=Value(50),
                    output_field=IntegerField()
                )
            ).order_by('-relevance_score', '-created_at')

        # filter kategori
        category = p.get("category")
        if category:
            try:
                category_id = int(category)
                qs = qs.filter(category_id=category_id)
            except (ValueError, TypeError):
                # Jika bukan ID, coba filter berdasarkan nama kategori
                qs = qs.filter(category__name__icontains=category)

        # filter brand
        brand = p.get("brand")
        if brand:
            qs = qs.filter(
                Q(brand__icontains=brand) | Q(custom_brand__icontains=brand)
            )

        # filter harga
        min_price = p.get("min_price") or p.get("min")
        max_price = p.get("max_price") or p.get("max")
        try:
            if min_price is not None and min_price != "":
                qs = qs.filter(price__gte=float(min_price))
        except ValueError:
            pass
        try:
            if max_price is not None and max_price != "":
                qs = qs.filter(price__lte=float(max_price))
        except ValueError:
            pass

        # filter stok
        stock_status = p.get("stock_status")
        if stock_status == "in_stock":
            qs = qs.filter(stock__gt=0)
        elif stock_status == "out_of_stock":
            qs = qs.filter(stock=0)
        elif stock_status == "low_stock":
            qs = qs.filter(stock__lte=5, stock__gt=0)

        # filter rating minimum
        min_rating = p.get("min_rating")
        if min_rating:
            try:
                min_rating = float(min_rating)
                qs = qs.annotate(
                    avg_rating=Avg('reviews__rating')
                ).filter(avg_rating__gte=min_rating)
            except (ValueError, TypeError):
                pass

        # Enhanced ordering dengan lebih banyak opsi
        ordering = p.get("ordering")
        ORDER_MAP = {
            "created": "created_at",
            "-created": "-created_at",
            "newest": "-created_at",
            "oldest": "created_at",
            "price": "price",
            "-price": "-price",
            "price_low": "price",
            "price_high": "-price",
            "name": "name",
            "-name": "-name",
            "name_asc": "name",
            "name_desc": "-name",
            "stock": "-stock",
            "-stock": "stock",
            "popular": "-reviews__count",
            "rating": "-avg_rating",
        }
        
        if ordering in ORDER_MAP:
            if ordering in ["popular", "rating"]:
                if ordering == "popular":
                    qs = qs.annotate(review_count=Count('reviews')).order_by('-review_count')
                elif ordering == "rating":
                    qs = qs.annotate(avg_rating=Avg('reviews__rating')).order_by('-avg_rating')
            else:
                qs = qs.order_by(ORDER_MAP[ordering])

        # filter status (active/inactive)
        status_filter = p.get("status")
        if status_filter == "active":
            qs = qs.filter(is_active=True)
        elif status_filter == "inactive":
            qs = qs.filter(is_active=False)
        # jika tidak ada status filter, default tetap menggunakan is_active=True dari queryset awal

        return qs


@api_view(['GET'])
@permission_classes([AllowAny])
def get_categories(request):
    """Get all active product categories"""
    categories = ProductCategory.objects.filter(is_active=True).order_by('name')
    data = [{
        'id': cat.id,
        'name': cat.name,
        'slug': cat.slug,
        'description': cat.description
    } for cat in categories]
    
    return Response(data)


@api_view(['GET'])
def get_search_filters(request):
    """Get available filters for search (brands, price ranges, etc.)"""
    # Try to get cached data first
    cache_key = 'search_filters_data'
    cached_data = cache.get(cache_key)
    
    if cached_data is not None:
        return Response(cached_data)
    
    # Get unique brands
    brands = Product.objects.exclude(
        Q(brand__isnull=True) | Q(brand='') | 
        Q(custom_brand__isnull=True) | Q(custom_brand='')
    ).values_list('brand', 'custom_brand').distinct()
    
    brand_list = set()
    for brand, custom_brand in brands:
        if brand:
            brand_list.add(brand)
        if custom_brand:
            brand_list.add(custom_brand)
    
    # Get price range statistics
    from django.db.models import Min, Max
    price_stats = Product.objects.aggregate(
        min_price=Min('price'),
        max_price=Max('price')
    )
    
    # Get stock statistics
    stock_stats = {
        'in_stock': Product.objects.filter(stock__gt=0).count(),
        'out_of_stock': Product.objects.filter(stock=0).count(),
        'low_stock': Product.objects.filter(stock__lte=5, stock__gt=0).count(),
    }
    
    data = {
        'brands': sorted(list(brand_list)),
        'price_range': {
            'min': float(price_stats['min_price'] or 0),
            'max': float(price_stats['max_price'] or 0)
        },
        'stock_stats': stock_stats,
        'rating_options': [1, 2, 3, 4, 5]
    }
    
    # Cache the data for 15 minutes (900 seconds)
    cache.set(cache_key, data, 900)
    
    return Response(data)


@api_view(['GET'])
@permission_classes([AllowAny])
def get_brands_by_category(request, category_id):
    """Get brands for a specific category"""
    try:
        category = ProductCategory.objects.get(id=category_id, is_active=True)
        brands = Brand.objects.filter(category=category, is_active=True).order_by('name')
        
        data = [{
            'id': brand.id,
            'name': brand.name,
            'slug': brand.slug,
            'description': brand.description
        } for brand in brands]
        
        return Response({
            'category': {
                'id': category.id,
                'name': category.name
            },
            'brands': data
        })
        
    except ProductCategory.DoesNotExist:
        return Response(
            {'error': 'Category not found'}, 
            status=status.HTTP_404_NOT_FOUND
        )


@api_view(['GET'])
def search_suggestions(request):
    """Get search suggestions based on query"""
    query = request.GET.get('q', '').strip()
    if not query or len(query) < 2:
        return Response({
            'suggestions': [],
            'categories': [],
            'brands': [],
            'popular_searches': []
        })
    
    # Try to get cached suggestions first
    cache_key = f'search_suggestions_{query.lower()}'
    cached_suggestions = cache.get(cache_key)
    
    if cached_suggestions is not None:
        return Response(cached_suggestions)
    
    # Search in product names
    product_suggestions = Product.objects.filter(
        name__icontains=query
    ).values_list('name', flat=True).distinct()[:5]
    
    # Search in brands
    brand_suggestions = Product.objects.filter(
        Q(brand__icontains=query) | Q(custom_brand__icontains=query)
    ).values_list('brand', 'custom_brand').distinct()[:3]
    
    brands = set()
    for brand, custom_brand in brand_suggestions:
        if brand and query.lower() in brand.lower():
            brands.add(brand)
        if custom_brand and query.lower() in custom_brand.lower():
            brands.add(custom_brand)
    
    # Search in categories
    category_suggestions = ProductCategory.objects.filter(
        name__icontains=query, is_active=True
    ).values_list('name', flat=True)[:3]
    
    # Get popular searches (mock data for now)
    popular_searches = [
        'smartphone', 'laptop', 'baju', 'sepatu', 'tas'
    ] if query.lower() in ['s', 'sm', 'sma'] else []
    
    suggestions = {
        'suggestions': list(product_suggestions),
        'brands': list(brands),
        'categories': list(category_suggestions),
        'popular_searches': popular_searches
    }
    
    # Cache suggestions for 5 minutes (300 seconds)
    cache.set(cache_key, suggestions, 300)
    
    return Response(suggestions)

@api_view(['POST'])
def track_search_analytics(request):
    """Track search queries for analytics"""
    query = request.data.get('query', '').strip()
    results_count = request.data.get('results_count', 0)
    user_id = request.user.id if request.user.is_authenticated else None
    
    if not query:
        return Response({'error': 'Query is required'}, status=400)
    
    # Store in cache for analytics (in production, use proper analytics service)
    cache_key = f'search_analytics_{query.lower()}'
    analytics_data = cache.get(cache_key, {'count': 0, 'no_results_count': 0})
    
    analytics_data['count'] += 1
    if results_count == 0:
        analytics_data['no_results_count'] += 1
    
    cache.set(cache_key, analytics_data, 86400)  # Store for 24 hours
    
    return Response({'status': 'tracked'})

@api_view(['GET'])
def get_search_analytics(request):
    """Get search analytics data (admin only)"""
    if not request.user.is_staff:
        return Response({'error': 'Permission denied'}, status=403)
    
    # In production, this would query a proper analytics database
    # For now, return sample data
    analytics = {
        'popular_searches': [
            {'query': 'iphone', 'count': 150, 'no_results_rate': 0.02},
            {'query': 'laptop', 'count': 120, 'no_results_rate': 0.15},
            {'query': 'baju', 'count': 100, 'no_results_rate': 0.05},
        ],
        'no_results_searches': [
            {'query': 'macbook', 'count': 25},
            {'query': 'samsung galaxy', 'count': 20},
            {'query': 'nike shoes', 'count': 15},
        ]
    }
    
    return Response(analytics)


@api_view(['GET'])
@permission_classes([AllowAny])
def get_all_brands(request):
    """Get all active brands grouped by category"""
    categories = ProductCategory.objects.filter(is_active=True).prefetch_related('brands').order_by('name')
    
    data = []
    for category in categories:
        brands = category.brands.filter(is_active=True).order_by('name')
        if brands.exists():
            data.append({
                'category': {
                    'id': category.id,
                    'name': category.name,
                    'slug': category.slug
                },
                'brands': [{
                    'id': brand.id,
                    'name': brand.name,
                    'slug': brand.slug,
                    'description': brand.description
                } for brand in brands]
            })
    
    return Response(data)


class SellerProductViewSet(viewsets.ModelViewSet):
    """
    ViewSet khusus untuk seller yang hanya bisa melihat dan mengelola produk mereka sendiri
    Endpoint: /api/seller/products/
    """
    serializer_class = ProductSerializer
    permission_classes = [AllowAny]  # Explicitly allow any access for testing
    authentication_classes = []  # Disable all authentication
    pagination_class = ProductPagination

    def get_queryset(self):
        # Show products based on authentication status
        if hasattr(self.request, 'user') and self.request.user.is_authenticated:
            # Hanya tampilkan produk milik seller yang sedang login
            return Product.objects.filter(seller=self.request.user)
        else:
            # Show all products when not authenticated (for testing)
            return Product.objects.all().order_by("-id")

    def perform_create(self, serializer):
        # Handle both authenticated and non-authenticated requests
        if hasattr(self.request, 'user') and self.request.user.is_authenticated:
            user = self.request.user
        else:
            # Use default user for testing without authentication
            from django.contrib.auth import get_user_model
            User = get_user_model()
            user = User.objects.filter(username='admin').first() or User.objects.first()
            
        store = getattr(user, 'store', None) if hasattr(user, 'store') else None
        serializer.save(seller=user, store=store)

    def perform_update(self, serializer):
        # Handle both authenticated and non-authenticated requests
        if hasattr(self.request, 'user') and self.request.user.is_authenticated:
            user = self.request.user
        else:
            # Use default user for testing without authentication
            from django.contrib.auth import get_user_model
            User = get_user_model()
            user = User.objects.filter(username='admin').first() or User.objects.first()
        serializer.save(seller=user)


class ProductReviewViewSet(viewsets.ModelViewSet):
    """
    ViewSet untuk mengelola review produk
    - GET /api/reviews/ - List semua review
    - GET /api/reviews/{id}/ - Detail review
    - POST /api/reviews/ - Buat review baru
    - PUT/PATCH /api/reviews/{id}/ - Update review
    - DELETE /api/reviews/{id}/ - Hapus review
    """
    queryset = ProductReview.objects.all().order_by('-created_at')
    permission_classes = [IsAuthenticated]
    pagination_class = ProductPagination
    
    def get_serializer_class(self):
        if self.action == 'create':
            return ProductReviewCreateSerializer
        return ProductReviewSerializer
    
    def get_queryset(self):
        qs = super().get_queryset()
        p = self.request.query_params
        
        # Filter berdasarkan produk
        product_id = p.get('product')
        if product_id:
            try:
                qs = qs.filter(product_id=int(product_id))
            except (ValueError, TypeError):
                pass
        
        # Filter berdasarkan user (untuk melihat review sendiri)
        user_id = p.get('user')
        if user_id:
            try:
                qs = qs.filter(user_id=int(user_id))
            except (ValueError, TypeError):
                pass
        
        # Filter berdasarkan toko (seller)
        seller_id = p.get('seller')
        if seller_id:
            try:
                qs = qs.filter(product__seller_id=int(seller_id))
            except (ValueError, TypeError):
                pass
        
        # Filter berdasarkan rating
        rating = p.get('rating')
        if rating:
            try:
                qs = qs.filter(rating=int(rating))
            except (ValueError, TypeError):
                pass
        
        # Filter berdasarkan review type
        review_type = p.get('review_type')
        if review_type in ['product', 'store']:
            qs = qs.filter(review_type=review_type)
        
        # Filter hanya verified purchase
        verified_only = p.get('verified_only')
        if verified_only and verified_only.lower() == 'true':
            qs = qs.filter(is_verified_purchase=True)
        
        return qs
    
    def perform_create(self, serializer):
        # Set user dari request
        serializer.save(user=self.request.user)
    
    def perform_update(self, serializer):
        # Pastikan user hanya bisa update review miliknya
        if serializer.instance.user != self.request.user:
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied("Anda hanya bisa mengupdate review sendiri")
        serializer.save()
    
    def perform_destroy(self, instance):
        # Pastikan user hanya bisa hapus review miliknya
        if instance.user != self.request.user:
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied("Anda hanya bisa menghapus review sendiri")
        instance.delete()


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_sold_products(request):
    """
    Endpoint untuk mendapatkan data produk yang sudah terjual oleh seller
    Endpoint: /api/products/seller/sold-products/
    """
    from orders.models import OrderItem
    from django.db.models import Sum, Count
    
    # Ambil semua order items dari produk milik seller yang sedang login
    sold_items = OrderItem.objects.filter(
        product__seller=request.user,
        order__status__in=['completed', 'delivered']  # Hanya order yang sudah selesai
    ).select_related('product', 'order')
    
    # Hitung total revenue dan jumlah produk terjual
    stats = sold_items.aggregate(
        total_revenue=Sum('line_total'),
        total_quantity=Sum('quantity'),
        count=Count('id')
    )
    
    # Group by product untuk mendapatkan detail per produk
    products_data = []
    product_sales = {}
    
    for item in sold_items:
        product_id = item.product.id
        if product_id not in product_sales:
            product_sales[product_id] = {
                'product': item.product,
                'total_quantity': 0,
                'total_revenue': 0,
                'orders_count': 0,
                'orders': []
            }
        
        product_sales[product_id]['total_quantity'] += item.quantity
        product_sales[product_id]['total_revenue'] += float(item.line_total)
        product_sales[product_id]['orders_count'] += 1
        product_sales[product_id]['orders'].append({
            'order_id': item.order.id,
            'quantity': item.quantity,
            'price': float(item.product_price),
            'total_price': float(item.line_total),
            'order_date': item.order.created_at.isoformat(),
            'customer_name': f"{item.order.user.first_name} {item.order.user.last_name}".strip() or item.order.user.username
        })
    
    # Convert ke format yang diinginkan
    for product_id, data in product_sales.items():
        product = data['product']
        products_data.append({
            'id': product.id,
            'name': product.name,
            'slug': product.slug,
            'price': float(product.price),
            'image': product.image.url if product.image else None,
            'category': product.category.name if product.category else None,
            'brand': product.brand.name if product.brand else None,
            'total_quantity_sold': data['total_quantity'],
            'total_revenue': data['total_revenue'],
            'orders_count': data['orders_count'],
            'orders': data['orders'][:10]  # Limit to 10 recent orders per product
        })
    
    # Sort by total revenue descending
    products_data.sort(key=lambda x: x['total_revenue'], reverse=True)
    
    return Response({
        'count': stats['count'] or 0,
        'total_revenue': float(stats['total_revenue'] or 0),
        'total_quantity': stats['total_quantity'] or 0,
        'products': products_data
    })


@api_view(['POST'])
@permission_classes([AllowAny])
def create_product_simple(request):
    """
    Simple product creation endpoint without authentication
    """
    try:
        from django.contrib.auth import get_user_model
        User = get_user_model()
        
        # Get default user
        user = User.objects.filter(username='admin').first() or User.objects.first()
        if not user:
            return Response({'error': 'No users found in database'}, status=400)
        
        # Create product data
        data = request.data.copy()
        data['seller'] = user.id
        
        serializer = ProductSerializer(data=data)
        if serializer.is_valid():
            product = serializer.save(seller=user)
            return Response(ProductSerializer(product).data, status=201)
        else:
            return Response(serializer.errors, status=400)
            
    except Exception as e:
        return Response({'error': str(e)}, status=500)
