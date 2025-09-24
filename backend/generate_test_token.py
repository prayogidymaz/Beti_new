#!/usr/bin/env python
import os
import sys
import django

# Setup Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'beti_project.settings')
django.setup()

from users.models import User
from rest_framework_simplejwt.tokens import RefreshToken

def generate_test_token():
    try:
        # Try to get admin user first
        try:
            user = User.objects.get(username='admin')
            print(f"Using admin user: {user.username} (ID: {user.id})")
        except User.DoesNotExist:
            # If admin doesn't exist, get the first user
            user = User.objects.first()
            if not user:
                print("No users found in database!")
                return None
            print(f"Using first user: {user.username} (ID: {user.id})")
        
        # Generate JWT token
        refresh = RefreshToken.for_user(user)
        access_token = str(refresh.access_token)
        
        print(f"\n=== JWT TOKEN FOR WEBSOCKET TESTING ===")
        print(f"User: {user.username}")
        print(f"User ID: {user.id}")
        print(f"Access Token: {access_token}")
        print(f"\n=== COPY THIS TOKEN FOR TESTING ===")
        print(access_token)
        print("=" * 50)
        
        return access_token
        
    except Exception as e:
        print(f"Error generating token: {e}")
        return None

if __name__ == "__main__":
    generate_test_token()