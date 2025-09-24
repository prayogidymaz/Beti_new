from rest_framework.decorators import api_view
from rest_framework.response import Response
from rest_framework import status
from django.core.cache import cache
from django.db.models import Q, Min, Max, Count
from products.models import Product, ProductCategory, SearchAnalytics, PopularSearchTerms


@api_view(['POST'])
def track_search_analytics(request):
    """
    Track search queries for analytics
    """
    query = request.data.get('query', '').strip()
    results_count = request.data.get('results_count', 0)
    user_id = request.user.id if request.user.is_authenticated else None
    
    if not query:
        return Response({'error': 'Query is required'}, status=status.HTTP_400_BAD_REQUEST)
    
    try:
        # Create search analytics record
        SearchAnalytics.objects.create(
            search_query=query.lower().strip(),
            results_count=results_count,
            search_type='frontend',
            user_id=user_id
        )
        
        # Update popular search terms
        _update_popular_search_terms(query)
        
        return Response({'status': 'tracked'})
        
    except Exception as e:
        return Response(
            {'error': f'Failed to track analytics: {str(e)}'}, 
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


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


def _update_popular_search_terms(search_term):
    """
    Update popular search terms based on search frequency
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