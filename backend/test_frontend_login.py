#!/usr/bin/env python
import os
import sys
import django
import requests

# Setup Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'beti_project.settings')
django.setup()

from users.models import User

try:
    # Test login API endpoint
    login_url = 'http://localhost:8000/api/token/'
    login_data = {
        'username': 'admin',  # Using username instead of email
        'password': 'admin123'  # You may need to adjust this
    }
    
    print(f"Testing login API: {login_url}")
    print(f"Login data: {login_data}")
    
    # Try to login
    response = requests.post(login_url, json=login_data)
    print(f"\nLogin Status Code: {response.status_code}")
    print(f"Login Response: {response.text}")
    
    if response.status_code == 200:
        token_data = response.json()
        access_token = token_data.get('access_token', token_data.get('access'))  # Support both formats
        
        if access_token:
            print(f"\nLogin successful! Access token: {access_token[:50]}...")
            
            # Test orders API with this token
            orders_url = 'http://localhost:8000/api/orders/seller/orders/'
            headers = {'Authorization': f'Bearer {access_token}'}
            
            orders_response = requests.get(orders_url, headers=headers)
            print(f"\nOrders API Status: {orders_response.status_code}")
            
            if orders_response.status_code == 200:
                orders_data = orders_response.json()
                print(f"Orders count: {orders_data.get('count', 0)}")
                
                # Check if order 51 is in the results
                results = orders_data.get('results', [])
                order_51 = next((order for order in results if order.get('id') == 51), None)
                
                if order_51:
                    print(f"\n✅ Order #51 found in API response!")
                    print(f"   Status: {order_51.get('status')}")
                    print(f"   Total: {order_51.get('total_price')}")
                else:
                    print(f"\n❌ Order #51 NOT found in API response")
                    print(f"   Available order IDs: {[order.get('id') for order in results[:5]]}")
            else:
                print(f"Orders API failed: {orders_response.text}")
        else:
            print("No access token in response")
    else:
        print(f"Login failed: {response.text}")
        
        # Try to find admin user and check credentials
        print("\nChecking admin user in database:")
        admin_users = User.objects.filter(username__icontains='admin')
        for admin in admin_users:
            print(f"  - Username: {admin.username}, Email: {admin.email}, Is Active: {admin.is_active}")
            
except Exception as e:
    print(f"Error: {e}")
    import traceback
    traceback.print_exc()