from rest_framework import serializers
from .models import Product, ProductImage, ProductReview, ProductCategory
from beti_project.security_utils import InputSanitizer, FileValidator

# ------- Images -------
class ProductImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductImage
        fields = ["id", "image"]  # cukup id+image untuk FE

# ------- Reviews -------
class ProductReviewSerializer(serializers.ModelSerializer):
    user_name = serializers.CharField(source='user.username', read_only=True)
    product_name = serializers.CharField(source='product.name', read_only=True)
    
    class Meta:
        model = ProductReview
        fields = [
            "id", "user", "user_name", "product", "product_name", "order", 
            "review_type", "rating", "store_rating", "comment",
            "delivery_rating", "service_rating", "product_quality_rating",
            "pros", "cons", "review_images", "is_verified_purchase", 
            "helpful_count", "created_at", "updated_at"
        ]
        read_only_fields = ["user", "user_name", "product_name", "created_at", "updated_at", "helpful_count"]

    def validate_rating(self, value):
        if not (1 <= value <= 5):
            raise serializers.ValidationError("Rating harus antara 1-5")
        return value
    
    def validate_comment(self, value):
        """Sanitize review comment to prevent XSS"""
        if value:
            return InputSanitizer.sanitize_html(value)
        return value
    
    def validate_store_rating(self, value):
        if value is not None and not (1 <= value <= 5):
            raise serializers.ValidationError("Store rating harus antara 1-5")
        return value
    
    def validate_delivery_rating(self, value):
        if value is not None and not (1 <= value <= 5):
            raise serializers.ValidationError("Delivery rating harus antara 1-5")
        return value
    
    def validate_service_rating(self, value):
        if value is not None and not (1 <= value <= 5):
            raise serializers.ValidationError("Service rating harus antara 1-5")
        return value
    
    def validate_product_quality_rating(self, value):
        if value is not None and not (1 <= value <= 5):
            raise serializers.ValidationError("Product quality rating harus antara 1-5")
        return value


class ProductReviewCreateSerializer(serializers.ModelSerializer):
    """Serializer khusus untuk membuat review baru"""
    
    class Meta:
        model = ProductReview
        fields = [
            "product", "order", "review_type", "rating", "store_rating", 
            "comment", "delivery_rating", "service_rating", 
            "product_quality_rating", "pros", "cons", "review_images"
        ]
    
    def validate(self, data):
        # Validasi bahwa user sudah menerima produk dari order tersebut
        order = data.get('order')
        product = data.get('product')
        
        if order and product:
            # Cek apakah order sudah delivered
            if order.status != 'DELIVERED':
                raise serializers.ValidationError("Hanya bisa review setelah pesanan diterima")
            
            # Cek apakah produk ada di order tersebut
            if not order.items.filter(product=product).exists():
                raise serializers.ValidationError("Produk tidak ditemukan dalam pesanan ini")
        
        return data
    
    def create(self, validated_data):
        # Set user dari request
        validated_data['user'] = self.context['request'].user
        
        # Set is_verified_purchase jika ada order
        if validated_data.get('order'):
            validated_data['is_verified_purchase'] = True
        
        return super().create(validated_data)

# ------- Category -------
class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductCategory
        fields = "__all__"

# ------- Product -------
class ProductSerializer(serializers.ModelSerializer):
    """
    Serializer serbaguna:
    - images: daftar semua gambar (jika dibutuhkan)
    - image:  gambar pertama (thumbnail) → memudahkan FE grid
    - stock:  via method agar aman walau field belum ada
    - category_id: untuk tulis (POST/PUT) — map ke relasi 'category'
    """
    images = ProductImageSerializer(many=True, read_only=True)
    reviews = ProductReviewSerializer(many=True, read_only=True)

    category = CategorySerializer(read_only=True)
    category_id = serializers.PrimaryKeyRelatedField(
        queryset=ProductCategory.objects.all(),
        source="category",
        write_only=True,
        required=False,
        allow_null=True,
    )

    image = serializers.SerializerMethodField()
    store_name = serializers.CharField(source='store.name', read_only=True)
    seller_name = serializers.CharField(source='seller.username', read_only=True)  # Keep for backward compatibility
    # stock sekarang field biasa, bukan SerializerMethodField

    class Meta:
        model = Product
        fields = [
            "id", "name", "brand", "custom_brand", "description", "price",
            "stock", "is_active",  # stock dan is_active sebagai field biasa
            "category", "category_id",
            "store", "store_name", "seller", "seller_name",
            "image", "images",    # image (thumbnail), images (list)
            "reviews", "highlights",
            "sku", "weight", "country", "condition", "category_fields",  # New fields
        ]
        read_only_fields = ["seller", "seller_name", "store_name"]

    def validate_name(self, value):
        """Sanitize product name"""
        return InputSanitizer.sanitize_text(value)
    
    def validate_description(self, value):
        """Sanitize product description"""
        if value:
            return InputSanitizer.sanitize_html(value)
        return value
    
    def validate_highlights(self, value):
        """Validate and sanitize product highlights"""
        if value:
            # Sanitize input
            sanitized = InputSanitizer.sanitize_text(value)
            # Check length
            if len(sanitized) > 15:
                raise serializers.ValidationError("Highlight produk maksimal 15 karakter")
            return sanitized
        return value
    
    def validate_category_fields(self, value):
        """Validate category-specific fields"""
        if not isinstance(value, dict):
            raise serializers.ValidationError("Category fields harus berupa object JSON")
        
        # Sanitize string values in category fields
        sanitized_fields = {}
        for key, val in value.items():
            if isinstance(val, str):
                sanitized_fields[key] = InputSanitizer.sanitize_text(val)
            elif isinstance(val, list):
                # Handle arrays of strings
                sanitized_fields[key] = [InputSanitizer.sanitize_text(item) if isinstance(item, str) else item for item in val]
            else:
                sanitized_fields[key] = val
        
        return sanitized_fields
    
    def validate_condition(self, value):
        """Validate product condition"""
        valid_conditions = ['new', 'like_new', 'good', 'fair', 'poor']
        if value and value not in valid_conditions:
            raise serializers.ValidationError(f"Kondisi harus salah satu dari: {', '.join(valid_conditions)}")
        return value

    def get_image(self, obj):
        """Ambil URL gambar pertama untuk thumbnail."""
        try:
            qs = getattr(obj, "images", None)
            if not qs:
                # Return placeholder image if no images relation
                request = self.context.get('request')
                placeholder_url = "/media/product_images/placeholder.svg"
                if request:
                    return request.build_absolute_uri(placeholder_url)
                else:
                    return f"http://localhost:8000{placeholder_url}"
            
            first = qs.first()
            if first and getattr(first, "image", None):
                # Return absolute URL with backend domain
                request = self.context.get('request')
                if request:
                    return request.build_absolute_uri(first.image.url)
                else:
                    # Fallback to localhost:8000 if no request context
                    return f"http://localhost:8000{first.image.url}"
            else:
                # Return placeholder image if no actual images
                request = self.context.get('request')
                placeholder_url = "/media/product_images/placeholder.svg"
                if request:
                    return request.build_absolute_uri(placeholder_url)
                else:
                    return f"http://localhost:8000{placeholder_url}"
        except Exception:
            # Return placeholder image on any exception
            request = self.context.get('request')
            placeholder_url = "/media/product_images/placeholder.svg"
            if request:
                return request.build_absolute_uri(placeholder_url)
            else:
                return f"http://localhost:8000{placeholder_url}"

    # get_stock method dihapus karena stock sekarang field biasa
