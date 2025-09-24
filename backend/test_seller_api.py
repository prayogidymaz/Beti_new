#!/usr/bin/env python
import os
import sys
import django
import requests

# Setup Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'beti_project.settings')
django.setup()

from users.models import User
from rest_framework_simplejwt.tokens import RefreshToken

try:
    # Get admin user
    admin = User.objects.get(username='admin')
    print(f"Admin user: {admin.username} (ID: {admin.id}, is_seller: {admin.is_seller})")
    
    # Generate token
    token = RefreshToken.for_user(admin).access_token
    print(f"Generated token for admin")
    
    # Test API endpoint
    url = 'http://localhost:8000/api/orders/seller/orders/'
    headers = {'Authorization': f'Bearer {token}'}
    
    print(f"\nTesting API: {url}")
    print(f"Headers: {headers}")
    
    response = requests.get(url, headers=headers)
    print(f"\nStatus Code: {response.status_code}")
    print(f"Response Headers: {dict(response.headers)}")
    print(f"Response Text: {response.text[:500]}...")  # First 500 chars
    
    if response.status_code == 200:
        try:
            data = response.json()
            print(f"\nJSON Response:")
            print(f"Type: {type(data)}")
            if isinstance(data, list):
                print(f"Number of orders: {len(data)}")
                for i, order in enumerate(data[:3]):  # Show first 3 orders
                    print(f"  Order {i+1}: ID={order.get('id')}, Status={order.get('status')}, Total={order.get('total_price')}")
            else:
                print(f"Data: {data}")
        except Exception as e:
            print(f"Error parsing JSON: {e}")
    else:
        print(f"API Error: {response.status_code} - {response.text}")
        
except Exception as e:
    print(f"Error: {e}")
    import traceback
    traceback.print_exc()