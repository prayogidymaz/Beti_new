#!/usr/bin/env python
import os
import sys
import django
from decimal import Decimal

# Setup Django environment
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'beti_project.settings')
django.setup()

from django.contrib.auth import get_user_model
from products.models import Product, ProductImage, ProductCategory
from stores.models import Store
from django.core.files.base import ContentFile
import requests
from io import BytesIO

User = get_user_model()

def create_sample_products():
    """Create sample products with images"""
    
    # Get or create a seller user
    seller, created = User.objects.get_or_create(
        username='sample_seller',
        defaults={
            'email': 'seller@example.com',
            'is_seller': True,
            'is_customer': False
        }
    )
    if created:
        seller.set_password('password123')
        seller.save()
        print(f"Created seller user: {seller.username}")
    
    # Get or create a store
    store, created = Store.objects.get_or_create(
        name='Sample Store',
        defaults={
            'owner': seller,
            'description': 'Sample store for testing',
            'address': 'Sample Address',
            'phone': '081234567890'
        }
    )
    if created:
        print(f"Created store: {store.name}")
    
    # Get or create category
    try:
        category = ProductCategory.objects.filter(name='Electronics').first()
        if not category:
            category = ProductCategory.objects.create(
                name='Electronics',
                description='Electronic products',
                slug='electronics'
            )
            print(f"Created category: {category.name}")
        else:
            print(f"Using existing category: {category.name}")
    except Exception as e:
        print(f"Error with category: {e}")
        # Use first available category as fallback
        category = ProductCategory.objects.first()
        if not category:
            category = ProductCategory.objects.create(
                name='General',
                description='General products',
                slug='general'
            )
    
    # Sample product data
    products_data = [
        {
            'name': 'Smartphone Samsung Galaxy',
            'description': 'Smartphone terbaru dengan kamera canggih dan performa tinggi',
            'price': Decimal('5000000'),
            'stock': 10,
            'image_urls': [
                'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=400&h=400&fit=crop',
                'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?w=400&h=400&fit=crop'
            ]
        },
        {
            'name': 'Laptop Gaming ASUS',
            'description': 'Laptop gaming dengan spesifikasi tinggi untuk gaming dan produktivitas',
            'price': Decimal('15000000'),
            'stock': 5,
            'image_urls': [
                'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=400&h=400&fit=crop',
                'https://images.unsplash.com/photo-1525547719571-a2d4ac8945e2?w=400&h=400&fit=crop'
            ]
        },
        {
            'name': 'Headphone Wireless Sony',
            'description': 'Headphone wireless dengan noise cancelling dan kualitas suara premium',
            'price': Decimal('2500000'),
            'stock': 15,
            'image_urls': [
                'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&h=400&fit=crop',
                'https://images.unsplash.com/photo-1484704849700-f032a568e944?w=400&h=400&fit=crop'
            ]
        },
        {
            'name': 'Smartwatch Apple Watch',
            'description': 'Smartwatch dengan fitur kesehatan dan fitness tracking',
            'price': Decimal('4000000'),
            'stock': 8,
            'image_urls': [
                'https://images.unsplash.com/photo-1434493789847-2f02dc6ca35d?w=400&h=400&fit=crop',
                'https://images.unsplash.com/photo-1551816230-ef5deaed4a26?w=400&h=400&fit=crop'
            ]
        },
        {
            'name': 'Tablet iPad Pro',
            'description': 'Tablet profesional untuk kreativitas dan produktivitas',
            'price': Decimal('12000000'),
            'stock': 6,
            'image_urls': [
                'https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?w=400&h=400&fit=crop',
                'https://images.unsplash.com/photo-1561154464-82e9adf32764?w=400&h=400&fit=crop'
            ]
        }
    ]
    
    for product_data in products_data:
        # Create or get product
        product, created = Product.objects.get_or_create(
            name=product_data['name'],
            defaults={
                'description': product_data['description'],
                'price': product_data['price'],
                'stock': product_data['stock'],
                'category': category,
                'store': store,
                'seller': seller,
                'is_active': True
            }
        )
        
        if created:
            print(f"Created product: {product.name}")
            
            # Add images to product
            for i, image_url in enumerate(product_data['image_urls']):
                try:
                    # Download image
                    response = requests.get(image_url, timeout=10)
                    if response.status_code == 200:
                        # Create ProductImage
                        image_content = ContentFile(response.content)
                        image_name = f"{product.name.lower().replace(' ', '_')}_{i+1}.jpg"
                        
                        product_image = ProductImage.objects.create(
                            product=product
                        )
                        product_image.image.save(image_name, image_content, save=True)
                        print(f"  Added image {i+1} to {product.name}")
                        
                except Exception as e:
                    print(f"  Failed to add image {i+1} to {product.name}: {e}")
        else:
            print(f"Product already exists: {product.name}")

if __name__ == '__main__':
    print("Creating sample products with images...")
    create_sample_products()
    print("Done!")