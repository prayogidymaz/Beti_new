#!/usr/bin/env python
import os
import django
import requests

# Setup Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'beti_project.settings')
django.setup()

from users.models import User

# Get seller user
try:
    seller = User.objects.get(username='seller')
    print(f"Found seller: {seller.username} ({seller.email})")
    
    # Login to get token
    login_data = {
        'username': seller.username,
        'password': 'password123'  # Default password
    }
    
    response = requests.post('http://localhost:8000/api/token/', json=login_data)
    
    if response.status_code == 200:
        token_data = response.json()
        access_token = token_data.get('access_token', token_data.get('access'))  # Support both formats
        print(f"Access Token: {access_token}")
        
        # Test profile endpoint
        headers = {'Authorization': f'Bearer {access_token}'}
        profile_response = requests.get('http://localhost:8000/api/users/profile/', headers=headers)
        
        if profile_response.status_code == 200:
            profile_data = profile_response.json()
            print(f"Profile data: {profile_data}")
        else:
            print(f"Profile request failed: {profile_response.status_code} - {profile_response.text}")
    else:
        print(f"Login failed: {response.status_code} - {response.text}")
        
except User.DoesNotExist:
    print("Seller user not found")
except Exception as e:
    print(f"Error: {e}")