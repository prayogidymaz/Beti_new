from django.db import models
from django.contrib.auth import get_user_model
from django.core.validators import MinLengthValidator

User = get_user_model()

class Store(models.Model):
    owner = models.OneToOneField(User, on_delete=models.CASCADE, related_name='store')
    name = models.CharField(
        max_length=100, 
        validators=[MinLengthValidator(3)],
        help_text="Nama toko (minimal 3 karakter)"
    )
    slug = models.SlugField(max_length=100, unique=True, help_text="URL slug untuk toko")
    description = models.TextField(
        max_length=500, 
        blank=True, 
        help_text="Deskripsi toko (maksimal 500 karakter)"
    )
    logo = models.ImageField(
        upload_to='store_logos/', 
        blank=True, 
        null=True,
        help_text="Logo toko"
    )
    banner = models.ImageField(
        upload_to='store_banners/', 
        blank=True, 
        null=True,
        help_text="Banner toko"
    )
    address = models.TextField(blank=True, help_text="Alamat toko")
    phone = models.CharField(max_length=20, blank=True, help_text="Nomor telepon toko")
    email = models.EmailField(blank=True, help_text="Email toko")
    
    # Social media links
    website = models.URLField(blank=True, help_text="Website toko")
    instagram = models.CharField(max_length=100, blank=True, help_text="Username Instagram")
    facebook = models.CharField(max_length=100, blank=True, help_text="Username Facebook")
    
    # Store settings
    is_active = models.BooleanField(default=True, help_text="Apakah toko aktif")
    is_verified = models.BooleanField(default=False, help_text="Apakah toko terverifikasi")
    
    # Timestamps
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        verbose_name = "Store"
        verbose_name_plural = "Stores"
        ordering = ['-created_at']
    
    def __str__(self):
        return self.name
    
    @property
    def total_products(self):
        """Menghitung total produk di toko"""
        return self.products.filter(is_active=True).count()
    
    @property
    def average_rating(self):
        """Menghitung rata-rata rating toko dari review produk"""
        from products.models import ProductReview
        reviews = ProductReview.objects.filter(
            product__store=self,
            store_rating__isnull=False
        )
        if reviews.exists():
            return reviews.aggregate(avg_rating=models.Avg('store_rating'))['avg_rating']
        return 0
