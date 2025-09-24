from django.db import models
from django.utils import timezone
from django.conf import settings
from django.contrib.postgres.search import SearchVectorField
from django.contrib.postgres.indexes import GinIndex
from users.models import User
from stores.models import Store


class ProductCategory(models.Model):
    name = models.CharField(max_length=100)
    slug = models.SlugField(max_length=100, unique=True, blank=True, null=True)
    description = models.TextField(blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(default=timezone.now)

    class Meta:
        verbose_name_plural = "Product Categories"
        ordering = ['name']

    def __str__(self):
        return self.name


class Brand(models.Model):
    name = models.CharField(max_length=100)
    slug = models.SlugField(max_length=100, unique=True, blank=True, null=True)
    category = models.ForeignKey(ProductCategory, on_delete=models.CASCADE, related_name='brands')
    logo = models.ImageField(upload_to='brand_logos/', blank=True, null=True)
    description = models.TextField(blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(default=timezone.now)

    class Meta:
        ordering = ['name']
        unique_together = [['name', 'category']]

    def __str__(self):
        return f"{self.name} ({self.category.name})"

class Product(models.Model):
    name = models.CharField(max_length=200)
    brand = models.CharField(max_length=100, blank=True, null=True)
    custom_brand = models.CharField(max_length=100, blank=True, help_text="Isi jika brand tidak tersedia di daftar")
    description = models.TextField()
    price = models.DecimalField(max_digits=10, decimal_places=2)
    stock = models.IntegerField(default=0)
    category = models.ForeignKey(ProductCategory, on_delete=models.CASCADE, blank=True, null=True)
    store = models.ForeignKey('stores.Store', on_delete=models.CASCADE, related_name='products', null=True, blank=True)
    seller = models.ForeignKey(User, on_delete=models.CASCADE)  # Keep for backward compatibility
    is_active = models.BooleanField(default=True)
    highlights = models.CharField(max_length=15, blank=True, help_text="Highlight produk singkat (maks 15 karakter)")
    
    # Additional product fields
    sku = models.CharField(max_length=100, blank=True, null=True, help_text="Stock Keeping Unit")
    weight = models.DecimalField(max_digits=8, decimal_places=2, blank=True, null=True, help_text="Berat produk dalam gram")
    country = models.CharField(max_length=100, blank=True, null=True, help_text="Asal negara produk")
    condition = models.CharField(max_length=50, choices=[
        ('new', 'Baru'),
        ('like_new', 'Seperti Baru'),
        ('good', 'Baik'),
        ('fair', 'Cukup'),
        ('poor', 'Kurang Baik')
    ], default='new')
    
    # Category-specific fields stored as JSON
    category_fields = models.JSONField(default=dict, blank=True, help_text="Field spesifik kategori dalam format JSON")
    
    created_at = models.DateTimeField(default=timezone.now)
    search_vector = SearchVectorField(null=True, blank=True)

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['name']),
            models.Index(fields=['brand']),
            models.Index(fields=['custom_brand']),
            models.Index(fields=['price']),
            models.Index(fields=['stock']),
            models.Index(fields=['category']),
            models.Index(fields=['seller']),
            models.Index(fields=['is_active']),
            models.Index(fields=['created_at']),
            models.Index(fields=['category', 'price']),
            models.Index(fields=['seller', 'is_active']),
            models.Index(fields=['name', 'brand']),
            GinIndex(fields=['search_vector']),
        ]

    def __str__(self):
        return self.name

class ProductImage(models.Model):
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name='images')
    image = models.ImageField(upload_to='product_images/')

class ProductReview(models.Model):
    REVIEW_TYPE_CHOICES = (
        ('product', 'Product Review'),
        ('store', 'Store Review'),
    )
    
    product = models.ForeignKey(Product, related_name='reviews', on_delete=models.CASCADE)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    order = models.ForeignKey('orders.Order', on_delete=models.CASCADE, null=True, blank=True, help_text="Order yang direview")
    review_type = models.CharField(max_length=10, choices=REVIEW_TYPE_CHOICES, default='product')
    
    # Rating fields
    rating = models.IntegerField(help_text="Rating 1-5")
    store_rating = models.IntegerField(null=True, blank=True, help_text="Rating untuk toko (1-5)")
    
    # Review content
    comment = models.TextField(blank=True)
    
    # Shopping experience fields
    delivery_rating = models.IntegerField(null=True, blank=True, help_text="Rating pengiriman (1-5)")
    service_rating = models.IntegerField(null=True, blank=True, help_text="Rating pelayanan (1-5)")
    product_quality_rating = models.IntegerField(null=True, blank=True, help_text="Rating kualitas produk (1-5)")
    
    # Additional feedback
    pros = models.TextField(blank=True, help_text="Hal positif dari pembelian")
    cons = models.TextField(blank=True, help_text="Hal negatif dari pembelian")
    
    # Review images
    review_images = models.JSONField(default=list, blank=True, help_text="URL gambar review")
    
    # Metadata
    is_verified_purchase = models.BooleanField(default=False, help_text="Apakah pembelian terverifikasi")
    helpful_count = models.IntegerField(default=0, help_text="Jumlah yang menganggap review helpful")
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        unique_together = ['user', 'product', 'order']  # Satu user hanya bisa review satu produk per order
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['product']),
            models.Index(fields=['user']),
            models.Index(fields=['rating']),
            models.Index(fields=['created_at']),
            models.Index(fields=['product', 'rating']),
            models.Index(fields=['is_verified_purchase']),
        ]
    
    def __str__(self):
        return f'{self.product.name} - {self.user.username}'

class SearchAnalytics(models.Model):
    """
    Model to track search analytics and failed searches
    """
    search_query = models.CharField(max_length=255)
    results_count = models.IntegerField(default=0)
    user = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    user_agent = models.TextField(blank=True)
    search_type = models.CharField(max_length=50, choices=[
        ('postgres', 'PostgreSQL Full-text'),
        ('advanced', 'Advanced Search'),
        ('fallback', 'Fallback Search')
    ], default='postgres')
    execution_time_ms = models.FloatField(null=True, blank=True, help_text="Search execution time in milliseconds")
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['search_query']),
            models.Index(fields=['results_count']),
            models.Index(fields=['created_at']),
            models.Index(fields=['search_type']),
            models.Index(fields=['search_query', 'results_count']),
        ]
    
    def __str__(self):
        return f"Search: '{self.search_query}' ({self.results_count} results)"

class PopularSearchTerms(models.Model):
    """
    Model to store and track popular search terms
    """
    term = models.CharField(max_length=255, unique=True)
    search_count = models.IntegerField(default=1)
    last_searched = models.DateTimeField(auto_now=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        ordering = ['-search_count', '-last_searched']
        indexes = [
            models.Index(fields=['term']),
            models.Index(fields=['search_count']),
            models.Index(fields=['last_searched']),
        ]
    
    def __str__(self):
        return f"{self.term} ({self.search_count} searches)"
