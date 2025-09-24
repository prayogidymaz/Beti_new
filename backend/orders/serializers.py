from decimal import Decimal
from rest_framework import serializers
from .models import (
    Order, OrderItem,
    ShippingMethod, PaymentMethod, Coupon
)

class ShippingMethodSerializer(serializers.ModelSerializer):
    class Meta:
        model = ShippingMethod
        fields = ["code", "name", "price"]

class PaymentMethodSerializer(serializers.ModelSerializer):
    class Meta:
        model = PaymentMethod
        fields = ["code", "name"]

class CouponSerializer(serializers.ModelSerializer):
    class Meta:
        model = Coupon
        fields = ["id", "code", "amount"]

class OrderItemSerializer(serializers.ModelSerializer):
    # Gunakan snapshot data dari OrderItem, bukan FK product
    product_id = serializers.SerializerMethodField()
    product_name = serializers.CharField(read_only=True)
    product_price = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)
    product_image = serializers.SerializerMethodField()
    product_stock = serializers.IntegerField(read_only=True)
    line_total = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)

    class Meta:
        model = OrderItem
        fields = [
            'id', 'product_id',
            'product_name', 'product_price', 'product_image',
            'product_stock',
            'quantity', 'line_total'
        ]
        read_only_fields = fields

    def get_product_id(self, obj):
        # Ambil dari FK product jika ada, atau fallback ke snapshot
        if obj.product:
            return obj.product.id
        return None

    def get_product_image(self, obj):
        # Prioritas: snapshot product_image, lalu FK product.images
        if obj.product_image:
            request = self.context.get('request')
            if request and not obj.product_image.startswith('http'):
                return request.build_absolute_uri(obj.product_image)
            return obj.product_image
        
        # Fallback ke FK product
        try:
            if obj.product:
                imgs = getattr(obj.product, 'images', None)
                if imgs:
                    first_img = imgs.first()
                    if first_img and hasattr(first_img, 'image'):
                        url = first_img.image.url
                        request = self.context.get('request')
                        return request.build_absolute_uri(url) if request else url
        except Exception:
            pass
        return None

class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)

    # tampilkan pilihan user (read-only)
    shipping_method = ShippingMethodSerializer(read_only=True)
    payment_method = PaymentMethodSerializer(read_only=True)
    coupon = CouponSerializer(read_only=True)

    total_quantity = serializers.SerializerMethodField()
    total_price = serializers.SerializerMethodField()
    status = serializers.SerializerMethodField()
    payment_url = serializers.SerializerMethodField()

    class Meta:
        model = Order
        fields = [
            'id',
            'order_type',
            'status',
            'payment_url',
            'created_at',
            'items',
            # Tahap 2
            'shipping_method', 'shipping_fee',
            'coupon', 'discount_amount',
            'payment_method', 'payment_status',
            # Tracking fields
            'processing_at', 'shipped_at', 'delivered_at',
            'tracking_number', 'shipping_notes',
            # computed
            'total_quantity', 'total_price',
        ]
        read_only_fields = fields

    def get_status(self, obj):
        if hasattr(obj, 'status') and getattr(obj, 'status'):
            return getattr(obj, 'status')
        if hasattr(obj, 'is_paid'):
            return "PAID" if getattr(obj, 'is_paid') else "UNPAID"
        return "UNPAID"

    def get_payment_url(self, obj):
        return getattr(obj, 'payment_url', '') or ''

    def get_total_quantity(self, obj):
        return sum(int(it.quantity or 0) for it in obj.items.all())

    def get_total_price(self, obj):
        # Gunakan line_total yang sudah dihitung di OrderItem.save()
        subtotal = sum(it.line_total for it in obj.items.all())
        total = subtotal - Decimal(obj.discount_amount or 0) + Decimal(obj.shipping_fee or 0)
        return max(total, Decimal('0.00'))


class CartSerializer(serializers.ModelSerializer):
    """
    Serializer khusus untuk cart response yang sesuai dengan format frontend
    """
    items = OrderItemSerializer(many=True, read_only=True)
    total = serializers.SerializerMethodField()

    class Meta:
        model = Order
        fields = ['id', 'items', 'total']
        read_only_fields = fields

    def get_total(self, obj):
        # Gunakan line_total yang sudah dihitung di OrderItem.save()
        subtotal = sum(it.line_total for it in obj.items.all())
        total = subtotal - Decimal(obj.discount_amount or 0) + Decimal(obj.shipping_fee or 0)
        return max(total, Decimal('0.00'))
