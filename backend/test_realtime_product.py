#!/usr/bin/env python
"""
Test script to add a product and trigger realtime updates
"""
import os
import django
import sys

# Setup Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'beti_project.settings')
django.setup()

from products.models import Product, ProductCategory
from stores.models import Store
from users.models import User
from decimal import Decimal
import time

def test_realtime_product_creation():
    print("🧪 Testing realtime product creation...")
    
    # Get or create a test store
    try:
        store = Store.objects.first()
        if not store:
            # Create a test user and store
            user = User.objects.create_user(
                username='testuser',
                email='test@example.com',
                password='testpass123'
            )
            store = Store.objects.create(
                name='Test Store',
                owner=user,
                description='Test store for realtime testing'
            )
            print(f"✅ Created test store: {store.name}")
        else:
            print(f"✅ Using existing store: {store.name}")
    except Exception as e:
        print(f"❌ Error creating store: {e}")
        return
    
    # Create a new product
    try:
        # Get the first available category
        category = ProductCategory.objects.first()
        if not category:
            print("❌ No categories found in database")
            return
            
        product = Product.objects.create(
            name=f'Test Product {int(time.time())}',
            description='This is a test product for realtime updates',
            price=Decimal('99.99'),
            stock=10,
            store=store,
            category=category,
            seller=store.owner  # Use the store owner as the seller
        )
        print(f"✅ Created product: {product.name} (ID: {product.id})")
        print(f"📊 Total products now: {Product.objects.count()}")
        
        # The realtime signal should automatically trigger updates
        print("🔄 Realtime signal should have been triggered!")
        print("🌐 Check the frontend to see if the product appears in real-time")
        
    except Exception as e:
        print(f"❌ Error creating product: {e}")

if __name__ == '__main__':
    test_realtime_product_creation()