#!/usr/bin/env python
import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'beti_project.settings')
django.setup()

from products.models import Product
from orders.models import Order, OrderItem
from payments.models import Payment
from django.utils import timezone
import uuid

# Get first product
product = Product.objects.first()
if not product:
    print("No products found. Please create a product first.")
    exit()

print(f"Using product: {product.name} - {product.price}")

# Create test order
order = Order.objects.create(
    order_type='product',
    status='UNPAID',
    payment_status='unpaid',
    total_price=product.price,
    shipping_fee=10000,
    discount_amount=0
)

# Create order item
order_item = OrderItem.objects.create(
    order=order,
    product=product,
    quantity=1,
    product_price=product.price,
    product_name=product.name,
    line_total=product.price
)

print(f"Created order #{order.id} with total: {order.total_price}")

# Create payment
payment = Payment.objects.create(
    order=order,
    amount=order.total_price,
    transaction_status='settlement',
    payment_type='direct_payment',
    midtrans_order_id=f"BETI-{order.id}-{uuid.uuid4().hex[:8].upper()}",
    gateway_response={
        'direct_payment': True,
        'transaction_status': 'settlement',
        'payment_type': 'direct_payment'
    }
)

# Update order status to paid
order.status = 'PAID'
order.payment_status = 'paid'
order.payment_ref = payment.midtrans_order_id
order.paid_at = timezone.now()
order.save()

print(f"Created payment #{payment.id} for order #{order.id}")
print(f"Payment status: {payment.transaction_status}")
print(f"Midtrans Order ID: {payment.midtrans_order_id}")
print(f"Order status: {order.status}")

print(f"\nTest URLs:")
print(f"Payment confirmation: http://localhost:3000/payment/confirmation/{payment.id}")
print(f"API endpoint: http://localhost:8000/api/payments/{payment.id}/")