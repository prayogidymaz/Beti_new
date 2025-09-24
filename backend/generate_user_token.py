#!/usr/bin/env python
import os
import sys
import django

# Setup Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'beti_project.settings')
django.setup()

from users.models import User
from rest_framework_simplejwt.tokens import RefreshToken

def list_all_users():
    """List all users in the database"""
    users = User.objects.all()
    print("\n=== ALL USERS IN DATABASE ===")
    for user in users:
        print(f"ID: {user.id} | Username: {user.username} | Email: {user.email} | Active: {user.is_active}")
    print("=" * 50)
    return users

def generate_token_for_user(user_identifier):
    """Generate JWT token for specific user by username or ID"""
    try:
        # Try to get user by ID first (if it's a number)
        if user_identifier.isdigit():
            user = User.objects.get(id=int(user_identifier))
        else:
            # Try to get user by username
            user = User.objects.get(username=user_identifier)
        
        # Generate JWT token
        refresh = RefreshToken.for_user(user)
        access_token = str(refresh.access_token)
        
        print(f"\n=== JWT TOKEN GENERATED ===")
        print(f"User: {user.username}")
        print(f"User ID: {user.id}")
        print(f"Email: {user.email}")
        print(f"Active: {user.is_active}")
        print(f"\nAccess Token:")
        print(access_token)
        print("\n=== COPY THIS TOKEN FOR WEBSOCKET TESTING ===")
        print(access_token)
        print("=" * 60)
        
        return access_token
        
    except User.DoesNotExist:
        print(f"❌ User '{user_identifier}' not found!")
        return None
    except Exception as e:
        print(f"❌ Error generating token: {e}")
        return None

def main():
    print("🔑 JWT Token Generator for WebSocket Testing")
    print("=" * 50)
    
    # List all users first
    users = list_all_users()
    
    if not users:
        print("❌ No users found in database!")
        return
    
    # Check if user provided argument
    if len(sys.argv) > 1:
        user_identifier = sys.argv[1]
        generate_token_for_user(user_identifier)
    else:
        print("\n📝 Usage:")
        print("python generate_user_token.py <username_or_id>")
        print("\n📝 Examples:")
        print("python generate_user_token.py admin")
        print("python generate_user_token.py testuser")
        print("python generate_user_token.py 1")
        print("python generate_user_token.py 17")
        
        # Generate token for first user as default
        first_user = users.first()
        if first_user:
            print(f"\n🔄 Generating token for first user ({first_user.username}) as default...")
            generate_token_for_user(str(first_user.id))

if __name__ == "__main__":
    main()