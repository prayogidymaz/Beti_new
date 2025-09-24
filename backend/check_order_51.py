#!/usr/bin/env python
import os
import sys
import django

# Setup Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'beti_project.settings')
django.setup()

from orders.models import Order, OrderItem
from users.models import User
from products.models import Product

try:
    # Check if order 51 exists
    order = Order.objects.filter(id=51).first()
    
    if order:
        print(f"Order found:")
        print(f"ID: {order.id}")
        print(f"Status: {order.status}")
        print(f"User: {order.user}")
        print(f"Total Price: {order.total_price}")
        print(f"Created At: {order.created_at}")
        print(f"Order Type: {order.order_type}")
        
        # Check order items
        items = OrderItem.objects.filter(order=order)
        print(f"\nOrder Items ({items.count()}):")
        for item in items:
            print(f"  - Product: {item.product_name}")
            print(f"    Product ID: {item.product.id if item.product else 'None'}")
            print(f"    Seller: {item.product.seller if item.product else 'None'}")
            print(f"    Quantity: {item.quantity}")
            print(f"    Price: {item.product_price}")
            print(f"    Line Total: {item.line_total}")
            print()
        
        # Check if any seller can see this order
        sellers = User.objects.filter(is_seller=True)
        print(f"\nChecking which sellers can see this order:")
        for seller in sellers:
            seller_orders = Order.objects.filter(
                items__product__seller=seller
            ).distinct()
            if order in seller_orders:
                print(f"  ✓ Seller {seller.username} can see this order")
            else:
                print(f"  ✗ Seller {seller.username} cannot see this order")
                
    else:
        print("Order 51 not found")
        
        # Show all orders
        all_orders = Order.objects.all().order_by('-id')
        print(f"\nTotal orders in database: {all_orders.count()}")
        for order in all_orders[:5]:  # Show first 5
            print(f"  Order {order.id}: {order.status} - {order.total_price} - User: {order.user}")
            
except Exception as e:
    print(f"Error: {e}")
    import traceback
    traceback.print_exc()