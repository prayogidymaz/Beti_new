#!/usr/bin/env python
import os
import django

# Setup Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'beti_project.settings')
django.setup()

from products.models import Product
from stores.models import Store
from users.models import User

def show_database_content():
    print('=== CURRENT DATABASE CONTENT ===')
    
    print('\n--- PRODUCTS ---')
    products = Product.objects.all()
    for p in products:
        store_name = p.store.name if p.store else 'No Store'
        print(f'ID: {p.id}, Name: {p.name}, Store: {store_name}, Stock: {p.stock}')
    print(f'Total products: {products.count()}')
    
    print('\n--- STORES ---')
    stores = Store.objects.all()
    for s in stores:
        owner_name = s.owner.username if s.owner else 'No Owner'
        print(f'ID: {s.id}, Name: {s.name}, Owner: {owner_name}')
    print(f'Total stores: {stores.count()}')
    
    print('\n--- USERS ---')
    users = User.objects.all()
    for u in users:
        print(f'ID: {u.id}, Username: {u.username}, Email: {u.email}, Is Staff: {u.is_staff}')
    print(f'Total users: {users.count()}')

def cleanup_test_data():
    print('\n=== CLEANING UP TEST DATA ===')
    
    # Delete test products
    test_products = Product.objects.filter(name__icontains='test')
    print(f'Deleting {test_products.count()} test products...')
    for p in test_products:
        print(f'  - Deleting product: {p.name}')
    test_products.delete()
    
    # Delete test stores
    test_stores = Store.objects.filter(name__icontains='test')
    print(f'Deleting {test_stores.count()} test stores...')
    for s in test_stores:
        print(f'  - Deleting store: {s.name}')
    test_stores.delete()
    
    # Delete test users (but keep admin/staff users)
    test_users = User.objects.filter(username__icontains='test', is_staff=False, is_superuser=False)
    print(f'Deleting {test_users.count()} test users...')
    for u in test_users:
        print(f'  - Deleting user: {u.username}')
    test_users.delete()
    
    print('\nCleanup completed!')

if __name__ == '__main__':
    print('BEFORE CLEANUP:')
    show_database_content()
    
    cleanup_test_data()
    
    print('\nAFTER CLEANUP:')
    show_database_content()