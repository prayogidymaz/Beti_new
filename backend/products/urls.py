from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    ProductViewSet,
    SellerProductViewSet,
    ProductImageViewSet,
    ProductReviewViewSet,
    ProductImageUploadView,
    get_categories,
    get_brands_by_category,
    get_all_brands,
    search_suggestions,
    popular_searches,
    test_endpoint,
    get_sold_products,
    create_product_simple,
    seller_products_simple,
    seller_product_detail_simple,
)

router = DefaultRouter()
router.register(r'products', ProductViewSet, basename='products')
router.register(r'seller/products', SellerProductViewSet, basename='seller-products')
router.register(r'images', ProductImageViewSet, basename='product-images')
router.register(r'reviews', ProductReviewViewSet, basename='product-reviews')

urlpatterns = [
    path('', include(router.urls)),
    path('upload-image/', ProductImageUploadView.as_view(), name='product-image-upload'),
    path('seller/sold-products/', get_sold_products, name='get-sold-products'),
    path('categories/', get_categories, name='get-categories'),
    path('brands/', get_all_brands, name='get-all-brands'),
    path('categories/<int:category_id>/brands/', get_brands_by_category, name='get-brands-by-category'),
    # Search endpoints moved to search_urls.py to avoid duplication
    path('test/', test_endpoint, name='test-endpoint'),
    path('create-simple/', create_product_simple, name='create-product-simple'),
    path('seller-simple/', seller_products_simple, name='seller-products-simple'),
    path('seller-simple/<int:product_id>/', seller_product_detail_simple, name='seller-product-detail-simple'),
]
