#!/usr/bin/env python
import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'beti_project.settings')
django.setup()

from products.models import Product
from orders.models import Order

print(f'Products: {Product.objects.count()}')
print(f'Orders (all): {Order.objects.count()}')
print(f'Cart orders: {Order.objects.filter(status="CART").count()}')

# Show some sample products
products = Product.objects.all()[:3]
for p in products:
    print(f'Product: {p.name} - {p.price}')