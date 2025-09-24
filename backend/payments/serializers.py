from rest_framework import serializers
from .models import Payment
from orders.models import Order

class PaymentSerializer(serializers.ModelSerializer):
    order_details = serializers.SerializerMethodField()
    is_paid = serializers.ReadOnlyField()
    is_pending = serializers.ReadOnlyField()
    is_failed = serializers.ReadOnlyField()
    
    class Meta:
        model = Payment
        fields = '__all__'
        read_only_fields = (
            'transaction_id', 'order_id', 'transaction_status', 
            'transaction_time', 'settlement_time', 'gateway_response'
        )
    
    def get_order_details(self, obj):
        if obj.order:
            # Get order items
            items = []
            for item in obj.order.items.all():
                items.append({
                    'id': item.id,
                    'product_name': item.product_name,
                    'quantity': item.quantity,
                    'price': item.product_price,
                    'total_price': item.line_total
                })
            
            return {
                'id': obj.order.id,
                'order_number': f"BETI-{obj.order.id}",
                'total_price': obj.order.total_price,
                'status': obj.order.status,
                'created_at': obj.order.created_at,
                'items': items,
                'shipping_address': {
                    'full_name': getattr(obj.order, 'buyer_name', ''),
                    'phone': getattr(obj.order, 'buyer_phone', ''),
                    'address': getattr(obj.order, 'shipping_address', ''),
                    'city': getattr(obj.order, 'shipping_city', ''),
                    'postal_code': getattr(obj.order, 'shipping_postal_code', '')
                }
            }
        return None

class PaymentCreateSerializer(serializers.Serializer):
    order_id = serializers.IntegerField()
    payment_method = serializers.ChoiceField(
        choices=[
            ('credit_card', 'Credit Card'),
            ('bank_transfer', 'Bank Transfer'),
            ('echannel', 'Mandiri Bill'),
            ('bca_va', 'BCA Virtual Account'),
            ('bni_va', 'BNI Virtual Account'),
            ('bri_va', 'BRI Virtual Account'),
            ('permata_va', 'Permata Virtual Account'),
            ('other_va', 'Other Virtual Account'),
            ('gopay', 'GoPay'),
            ('shopeepay', 'ShopeePay'),
            ('qris', 'QRIS'),
            ('indomaret', 'Indomaret'),
            ('alfamart', 'Alfamart'),
        ],
        default='credit_card'
    )
    
    def validate_order_id(self, value):
        try:
            order = Order.objects.get(id=value)
            if order.status != Order.Status.UNPAID:
                raise serializers.ValidationError("Order is not in unpaid status")
            return value
        except Order.DoesNotExist:
            raise serializers.ValidationError("Order not found")

class PaymentStatusSerializer(serializers.Serializer):
    payment_id = serializers.IntegerField()
    
class PaymentCancelSerializer(serializers.Serializer):
    payment_id = serializers.IntegerField()
