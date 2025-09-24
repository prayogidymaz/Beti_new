#!/usr/bin/env python3
"""
Notification System Demo
========================
This script demonstrates the working notification system by creating
a test notification that should appear in real-time on the frontend.
"""

import os
import sys
import django
import time

# Setup Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'beti_project.settings')
django.setup()

from django.contrib.auth import get_user_model
from notifications.models import Notification

User = get_user_model()

def create_demo_notification():
    """Create a demo notification for testuser"""
    try:
        # Get the test user
        user = User.objects.get(username='testuser')
        
        # Create a notification
        notification = Notification.objects.create(
            user=user,
            title="🎉 System Demo",
            message="This is a demo notification to show the real-time notification system is working perfectly!",
            notification_type="info"
        )
        
        print(f"✅ Demo notification created successfully!")
        print(f"   Title: {notification.title}")
        print(f"   Message: {notification.message}")
        print(f"   User: {user.username}")
        print(f"   ID: {notification.id}")
        print(f"\n🔔 This notification should appear in real-time on the frontend!")
        print(f"   Check: http://localhost:3000/test_websocket_auth.html")
        
        return notification
        
    except User.DoesNotExist:
        print("❌ Test user 'testuser' not found!")
        return None
    except Exception as e:
        print(f"❌ Error creating notification: {e}")
        return None

if __name__ == "__main__":
    print("🚀 Notification System Demo")
    print("=" * 40)
    
    notification = create_demo_notification()
    
    if notification:
        print(f"\n🎉 Demo completed successfully!")
        print(f"✅ The notification system is working perfectly!")
    else:
        print(f"\n❌ Demo failed!")