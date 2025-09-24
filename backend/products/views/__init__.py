from rest_framework import viewsets, permissions, status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.decorators import api_view, action, permission_classes
from rest_framework.pagination import PageNumberPagination
from django.db.models import Q, Case, When, IntegerField, Value, Count
from django.db.models.functions import Length
from django.contrib.postgres.search import SearchQuery, SearchRank
from django.core.cache import cache
from django.utils import timezone
from django.db import models
from difflib import SequenceMatcher
import time
from products.models import Product, ProductImage, ProductCategory, ProductReview, Brand, SearchAnalytics, PopularSearchTerms
from products.serializers import (
    ProductSerializer,
    ProductImageSerializer,
    CategorySerializer,
    ProductReviewSerializer,
    ProductReviewCreateSerializer
)

# Helper functions for advanced search
def calculate_similarity(text1, text2):
    """Calculate similarity between two strings using SequenceMatcher"""
    if not text1 or not text2:
        return 0.0
    return SequenceMatcher(None, text1.lower(), text2.lower()).ratio()

def get_search_synonyms(term):
    """Get synonyms for search terms"""
    synonyms_map = {
        'laptop': ['notebook', 'komputer'],
        'phone': ['handphone', 'hp', 'smartphone', 'ponsel'],
        'handphone': ['phone', 'hp', 'smartphone', 'ponsel'],
        'hp': ['phone', 'handphone', 'smartphone', 'ponsel'],
        'baju': ['pakaian', 'clothing', 'shirt', 'kemeja'],
        'sepatu': ['shoes', 'footwear', 'sandal'],
        'elektronik': ['electronic', 'gadget', 'device'],
        'gadget': ['elektronik', 'electronic', 'device'],
        'game': ['gaming', 'permainan'],
    }
    
    term_lower = term.lower()
    if term_lower in synonyms_map:
        return [term] + synonyms_map[term_lower]
    return [term]

def get_fuzzy_matches(search_term, threshold=0.6):
    """Get potential fuzzy matches for search term"""
    fuzzy_candidates = {
        'laptop': ['leptop', 'laptob', 'labtop'],
        'phone': ['fone', 'phon', 'pone'],
        'handphone': ['henphone', 'handpone', 'hanphone'],
        'gaming': ['gamin', 'gamming', 'geming'],
        'elektronik': ['electronik', 'elektronick', 'elektonik'],
        'gadget': ['gadet', 'gadged', 'gaget'],
        'sepatu': ['sepatu', 'spatu', 'septu'],
        'baju': ['baju', 'bajuu', 'baju'],
    }
    
    matches = []
    search_lower = search_term.lower()
    
    # Check if search term is a fuzzy match for any key
    for correct_term, typos in fuzzy_candidates.items():
        if search_lower in typos or calculate_similarity(search_lower, correct_term) >= threshold:
            matches.append(correct_term)
    
    return matches

def create_postgres_search_query(search_terms):
    """Create PostgreSQL full-text search query"""
    if not search_terms:
        return None
    
    # Combine all search terms into a single search query
    search_text = ' '.join(search_terms)
    
    # Get synonyms and fuzzy matches for all terms
    all_expanded_terms = []
    for term in search_terms:
        synonyms = get_search_synonyms(term)
        fuzzy_matches = get_fuzzy_matches(term)
        all_expanded_terms.extend([term] + synonyms + fuzzy_matches)
    
    # Create search query with expanded terms
    expanded_search_text = ' | '.join(all_expanded_terms)
    search_query = SearchQuery(expanded_search_text, search_type='raw')
    
    return search_query

def create_advanced_search_query(search_term):
    """Create advanced search query with synonyms and fuzzy matching"""
    if not search_term:
        return None
    
    # Get all search terms including synonyms
    search_terms = get_search_synonyms(search_term)
    
    # Add fuzzy matches
    fuzzy_matches = get_fuzzy_matches(search_term)
    for fuzzy_match in fuzzy_matches:
        search_terms.extend(get_search_synonyms(fuzzy_match))
    
    # Remove duplicates
    search_terms = list(set(search_terms))
    
    # Build query for exact and contains matches
    q_objects = None
    
    for term in search_terms:
        term_query = (
            Q(name__icontains=term) |
            Q(brand__icontains=term) |
            Q(custom_brand__icontains=term) |
            Q(category__name__icontains=term) |
            Q(description__icontains=term)
        )
        
        if q_objects is None:
            q_objects = term_query
        else:
            q_objects |= term_query
    
    return q_objects


class ProductPagination(PageNumberPagination):
    page_size = 12
    page_size_query_param = 'page_size'
    max_page_size = 100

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
    permission_classes = [permissions.IsAuthenticated]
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

class ProductViewSet(viewsets.ModelViewSet):
    queryset = Product.objects.filter(is_active=True).order_by("-id")
    serializer_class = ProductSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]
    pagination_class = ProductPagination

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

        search = p.get("search") or p.get("q")
        if search:
            # Track search analytics
            self._track_search_analytics(search)
            
            search_terms = search.strip().split()
            
            # Try PostgreSQL full-text search first (more efficient)
            postgres_query = create_postgres_search_query(search_terms)
            if postgres_query:
                # Use full-text search with ranking
                qs = qs.filter(search_vector=postgres_query).annotate(
                    search_rank=SearchRank('search_vector', postgres_query)
                ).order_by('-search_rank', '-id')
            else:
                # Fallback to advanced search with synonyms and fuzzy matching
                advanced_query = create_advanced_search_query(search)
                if advanced_query:
                    qs = qs.filter(advanced_query)
                
                # Add relevance scoring for better ranking
                qs = qs.annotate(
                    relevance_score=Case(
                        # Exact name match gets highest score
                        When(name__iexact=search, then=Value(100)),
                        # Name contains search term gets high score
                        When(name__icontains=search, then=Value(80)),
                        # Brand match gets medium score
                        When(brand__icontains=search, then=Value(60)),
                        # Category match gets lower score
                        When(category__name__icontains=search, then=Value(40)),
                        # Description match gets lowest score
                        When(description__icontains=search, then=Value(20)),
                        default=Value(10),
                        output_field=IntegerField()
                    )
                ).order_by('-relevance_score', '-id')

        # filter kategori
        category = p.get("category")
        if category:
            try:
                category_id = int(category)
                qs = qs.filter(category_id=category_id)
            except (ValueError, TypeError):
                # Jika bukan ID, coba filter berdasarkan nama kategori
                qs = qs.filter(category__name__icontains=category)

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

        # ordering mapping
        ordering = p.get("ordering")
        ORDER_MAP = {
            "created": "id",
            "-created": "-id",
            "price": "price",
            "-price": "-price",
            "name": "name",
            "-name": "-name",
        }
        if ordering in ORDER_MAP:
            qs = qs.order_by(ORDER_MAP[ordering])

        return qs

    def _track_search_analytics(self, search_term):
        """Track search analytics for the given search term"""
        try:
            # Create search analytics record
            SearchAnalytics.objects.create(
                search_query=search_term.lower().strip(),
                results_count=0,  # Will be updated later with actual results
                search_type='postgres'
            )
            
            # Update popular search terms
            self._update_popular_search_terms(search_term)
            
        except Exception as e:
            # Log error but don't break the search functionality
            print(f"Error tracking search analytics: {e}")
    
    def _update_popular_search_terms(self, search_term):
        """Update popular search terms based on search frequency"""
        try:
            # Get count of searches for this term
            search_count = SearchAnalytics.objects.filter(
                search_query=search_term.lower().strip()
            ).count()
            
            # If search count is high enough, add to popular terms
            if search_count >= 3:  # Threshold for popular terms
                popular_term, created = PopularSearchTerms.objects.get_or_create(
                    term=search_term.lower().strip(),
                    defaults={
                        'search_count': search_count
                    }
                )
                
                if not created:
                    popular_term.search_count = search_count
                    popular_term.save()
                    
        except Exception as e:
            print(f"Error updating popular search terms: {e}")

    def perform_create(self, serializer):
        serializer.save(seller=self.request.user)
    
    @action(detail=True, methods=['post'], permission_classes=[permissions.IsAuthenticated])
    def image(self, request, pk=None):
        """Upload image for a specific product"""
        product = self.get_object()
        image_file = request.FILES.get('image')
        
        if not image_file:
            return Response({'error': 'Image file is required'}, status=status.HTTP_400_BAD_REQUEST)
        
        product_image = ProductImage.objects.create(product=product, image=image_file)
        serializer = ProductImageSerializer(product_image)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

class ProductImageViewSet(viewsets.ModelViewSet):
    queryset = ProductImage.objects.all()
    serializer_class = ProductImageSerializer
    permission_classes = [permissions.IsAuthenticated]

class CategoryViewSet(viewsets.ModelViewSet):
    queryset = ProductCategory.objects.all()
    serializer_class = CategorySerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]

class ProductImageUploadView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, *args, **kwargs):
        product_id = request.data.get('product')
        image_file = request.FILES.get('image')

        if not product_id or not image_file:
            return Response({'error': 'Product ID dan image dibutuhkan'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            product = Product.objects.get(pk=product_id)
        except Product.DoesNotExist:
            return Response({'error': 'Produk tidak ditemukan'}, status=status.HTTP_404_NOT_FOUND)

        product_image = ProductImage.objects.create(product=product, image=image_file)
        serializer = ProductImageSerializer(product_image)
        return Response(serializer.data, status=status.HTTP_201_CREATED)


@api_view(['GET'])
@permission_classes([permissions.AllowAny])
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


class SellerProductViewSet(viewsets.ModelViewSet):
    """
    ViewSet khusus untuk seller yang hanya bisa melihat dan mengelola produk mereka sendiri
    Endpoint: /api/seller/products/
    """
    serializer_class = ProductSerializer
    permission_classes = [permissions.AllowAny]  # Allow any access for testing
    authentication_classes = []  # Disable all authentication
    pagination_class = ProductPagination

    def get_queryset(self):
        # Handle both authenticated and non-authenticated requests
        if hasattr(self.request, 'user') and self.request.user.is_authenticated:
            return Product.objects.filter(seller=self.request.user).order_by("-id")
        else:
            # For testing without authentication, show all products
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
            
        store = getattr(user, 'store', None) if hasattr(user, 'store') else None
        serializer.save(seller=user, store=store)


@api_view(['GET'])
@permission_classes([permissions.AllowAny])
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
@permission_classes([permissions.AllowAny])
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


@api_view(['GET'])
def search_suggestions(request):
    """
    Get search suggestions based on query parameter
    """
    query = request.GET.get('q', '').strip()
    
    if not query or len(query) < 2:
        return Response({
            'suggestions': [],
            'categories': [],
            'brands': [],
            'popular_searches': []
        })
    
    # Check cache first
    cache_key = f'search_suggestions_{query.lower()}'
    cached_result = cache.get(cache_key)
    if cached_result:
        return Response(cached_result)
    
    try:
        # Get product name suggestions
        product_suggestions = Product.objects.filter(
            Q(name__icontains=query) | 
            Q(brand__icontains=query) |
            Q(custom_brand__icontains=query),
            is_active=True
        ).values_list('name', flat=True).distinct()[:5]
        
        # Get category suggestions
        category_suggestions = ProductCategory.objects.filter(
            name__icontains=query,
            is_active=True
        ).values_list('name', flat=True)[:3]
        
        # Get brand suggestions
        brand_suggestions = list(set(
            list(Product.objects.filter(
                brand__icontains=query,
                is_active=True
            ).exclude(brand__isnull=True).exclude(brand='').values_list('brand', flat=True)[:3]) +
            list(Product.objects.filter(
                custom_brand__icontains=query,
                is_active=True
            ).exclude(custom_brand__isnull=True).exclude(custom_brand='').values_list('custom_brand', flat=True)[:3])
        ))[:5]
        
        # Get popular search suggestions based on analytics
        popular_suggestions = PopularSearchTerms.objects.filter(
            term__icontains=query
        ).order_by('-search_count')[:3].values_list('term', flat=True)
        
        # Add synonyms and fuzzy matches
        synonyms = get_search_synonyms(query)
        fuzzy_matches = get_fuzzy_matches(query)
        
        # Combine all suggestions
        all_suggestions = list(product_suggestions) + list(popular_suggestions) + synonyms + fuzzy_matches
        unique_suggestions = list(dict.fromkeys(all_suggestions))[:8]  # Remove duplicates, keep order
        
        result = {
            'suggestions': unique_suggestions,
            'categories': list(category_suggestions),
            'brands': brand_suggestions,
            'popular_searches': list(popular_suggestions)
        }
        
        # Cache the result for 5 minutes
        cache.set(cache_key, result, 300)
        
        return Response(result)
        
    except Exception as e:
        return Response({
            'suggestions': [],
            'categories': [],
            'brands': [],
            'popular_searches': [],
            'error': str(e)
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

@api_view(['GET'])
def popular_searches(request):
    """
    Get popular search terms based on analytics data and product names
    """
    cache_key = 'popular_searches'
    cached_result = cache.get(cache_key)
    if cached_result:
        return Response(cached_result)
    
    try:
        # Get popular search terms from analytics
        analytics_popular = PopularSearchTerms.objects.order_by('-search_count')[:10].values_list('term', flat=True)
        
        # Get popular product names (most common words)
        popular_products = Product.objects.filter(is_active=True).values_list('name', flat=True)[:20]
        
        # Get popular categories
        popular_categories = ProductCategory.objects.filter(is_active=True).values_list('name', flat=True)[:10]
        
        # Extract common keywords from product names
        keywords = []
        for name in popular_products:
            words = name.lower().split()
            keywords.extend([word for word in words if len(word) > 3])
        
        # Count frequency and get top keywords
        from collections import Counter
        keyword_counts = Counter(keywords)
        popular_keywords = [word for word, count in keyword_counts.most_common(10)]
        
        # Combine with predefined popular terms
        predefined_popular = ['gaming', 'laptop', 'phone', 'smartphone', 'computer', 'elektronik', 'fashion', 'sepatu', 'baju']
        
        # Merge analytics data with other popular terms
        all_popular = list(analytics_popular) + popular_keywords + list(popular_categories) + predefined_popular
        unique_popular = list(dict.fromkeys(all_popular))[:15]
        
        # Get trending searches (recent high-frequency searches)
        trending_searches = SearchAnalytics.objects.filter(
            created_at__gte=timezone.now() - timezone.timedelta(days=7)
        ).values('search_query').annotate(
            count=Count('search_query')
        ).order_by('-count')[:8].values_list('search_query', flat=True)
        
        result = {
            'popular_searches': unique_popular,
            'trending_categories': list(popular_categories)[:5],
            'trending_keywords': popular_keywords[:8],
            'trending_searches': list(trending_searches),
            'analytics_based': list(analytics_popular)
        }
        
        # Cache for 1 hour
        cache.set(cache_key, result, 3600)
        
        return Response(result)
        
    except Exception as e:
        return Response({
            'popular_searches': [],
            'trending_categories': [],
            'trending_keywords': [],
            'trending_searches': [],
            'analytics_based': [],
            'error': str(e)
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


# track_search_analytics moved to search_analytics.py to avoid duplication


@api_view(['GET'])
def get_search_filters(request):
    """
    Get available filters for search (brands, price ranges, etc.)
    """
    # Try to get cached data first
    cache_key = 'search_filters_data'
    cached_data = cache.get(cache_key)
    
    if cached_data is not None:
        return Response(cached_data)
    
    try:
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
        
        # Get categories
        categories = ProductCategory.objects.filter(is_active=True).values('id', 'name')
        
        # Get stock statistics
        stock_stats = {
            'in_stock': Product.objects.filter(stock__gt=0).count(),
            'out_of_stock': Product.objects.filter(stock=0).count(),
            'low_stock': Product.objects.filter(stock__lte=5, stock__gt=0).count(),
        }
        
        data = {
            'brands': sorted(list(brand_list)),
            'categories': list(categories),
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
        
    except Exception as e:
        return Response(
            {'error': f'Failed to get search filters: {str(e)}'}, 
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


def _update_popular_search_terms_external(search_term):
    """
    Update popular search terms based on search frequency (external version)
    """
    try:
        term = search_term.lower().strip()
        
        # Get or create popular search term
        popular_term, created = PopularSearchTerms.objects.get_or_create(
            term=term,
            defaults={'search_count': 1}
        )
        
        if not created:
            popular_term.search_count += 1
            popular_term.save()
            
    except Exception as e:
        # Log error but don't break the search functionality
        print(f"Error updating popular search terms: {e}")


@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def test_endpoint(request):
    """Simple test endpoint without authentication"""
    from django.http import JsonResponse
    return JsonResponse({
        'success': True,
        'message': 'Test endpoint working without authentication',
        'method': request.method
    })


@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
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
@permission_classes([permissions.AllowAny])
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


@api_view(['POST', 'GET'])
@permission_classes([permissions.AllowAny])
def seller_products_simple(request):
    """
    Simple seller products endpoint without ViewSet complexity
    """
    try:
        from django.contrib.auth import get_user_model
        User = get_user_model()
        
        if request.method == 'GET':
            # List all products for testing
            products = Product.objects.all().order_by('-id')[:10]
            serializer = ProductSerializer(products, many=True)
            return Response(serializer.data, status=200)
            
        elif request.method == 'POST':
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


@api_view(['PUT', 'DELETE', 'GET'])
@permission_classes([permissions.AllowAny])
def seller_product_detail_simple(request, product_id):
    """
    Simple seller product detail endpoint for UPDATE and DELETE operations
    """
    try:
        from django.contrib.auth import get_user_model
        User = get_user_model()
        
        # Get the product
        try:
            product = Product.objects.get(id=product_id)
        except Product.DoesNotExist:
            return Response({'error': 'Product not found'}, status=404)
        
        if request.method == 'GET':
            # Get product detail
            serializer = ProductSerializer(product)
            return Response(serializer.data, status=200)
            
        elif request.method == 'PUT':
            # Update product
            user = User.objects.filter(username='admin').first() or User.objects.first()
            if not user:
                return Response({'error': 'No users found in database'}, status=400)
            
            data = request.data.copy()
            data['seller'] = user.id
            
            serializer = ProductSerializer(product, data=data)
            if serializer.is_valid():
                updated_product = serializer.save(seller=user)
                return Response(ProductSerializer(updated_product).data, status=200)
            else:
                return Response(serializer.errors, status=400)
                
        elif request.method == 'DELETE':
            # Delete product
            product.delete()
            return Response({'message': 'Product deleted successfully'}, status=204)
                
    except Exception as e:
        return Response({'error': str(e)}, status=500)
