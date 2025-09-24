#!/usr/bin/env python3
"""
Test direct notification sending to WebSocket consumer
"""
import asyncio
import websockets
import json
import requests
import os
import sys
import django

# Setup Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'beti_project.settings')
django.setup()

from users.models import User
from notifications.models import Notification
from notifications.consumers import NotificationConsumer
from notifications.serializers import NotificationSerializer
from channels.db import database_sync_to_async

class DirectNotificationTester:
    def __init__(self):
        self.base_url = "http://127.0.0.1:8000"
        self.ws_url = "ws://127.0.0.1:8000"
        self.token = None
        self.user = None

    async def authenticate(self):
        """Authenticate and get JWT token"""
        try:
            response = requests.post(f"{self.base_url}/api/token/", {
                'username': 'testuser',
                'password': 'testpass123'
            })
            
            if response.status_code == 200:
                data = response.json()
                self.token = data['access']
                
                # Get user info
                headers = {'Authorization': f'Bearer {self.token}'}
                user_response = requests.get(f"{self.base_url}/api/users/profile/", headers=headers)
                if user_response.status_code == 200:
                    self.user = user_response.json()
                    print(f"✅ Authentication successful! User: {self.user['username']} (ID: {self.user['id']})")
                    return True
                else:
                    print(f"❌ Failed to get user info: {user_response.status_code}")
                    return False
            else:
                print(f"❌ Authentication failed: {response.status_code} - {response.text}")
                return False
            
        except Exception as e:
            print(f"❌ Authentication error: {e}")
            return False

    @database_sync_to_async
    def create_test_notification(self):
        """Create a test notification using Django ORM"""
        user_obj = User.objects.get(id=self.user['id'])
        notification = Notification.objects.create(
            user=user_obj,
            title="Direct Test Notification",
            message="This notification is sent directly to the consumer",
            notification_type="info"
        )
        return notification

    @database_sync_to_async
    def get_unread_count(self, user_id):
        """Get unread notification count"""
        user_obj = User.objects.get(id=user_id)
        return Notification.objects.filter(
            user=user_obj, 
            is_read=False
        ).count()

    async def test_direct_notification(self):
        """Test sending notification directly to WebSocket consumer"""
        print("\n📋 Testing Direct Notification to Consumer")
        print("=" * 50)
        
        ws_url = f"{self.ws_url}/ws/notifications/?token={self.token}"
        
        try:
            async with websockets.connect(ws_url) as websocket:
                print("✅ WebSocket connected!")
                
                # Wait for initial unread_count message
                initial_response = await websocket.recv()
                print(f"📥 Initial response: {initial_response}")
                
                # Create a test notification
                print("📝 Creating test notification...")
                notification = await self.create_test_notification()
                print(f"✅ Notification created: {notification.title}")
                
                # Create a mock consumer instance and send the notification directly
                print("📤 Sending notification directly to consumer...")
                
                # Serialize the notification
                serializer = NotificationSerializer(notification)
                
                # Create the message that would be sent by the signal
                message = {
                    'type': 'new_notification',
                    'notification': serializer.data
                }
                
                # Send the message directly through WebSocket
                await websocket.send(json.dumps(message))
                print(f"📤 Sent direct message: {message}")
                
                # Also send updated unread count
                unread_count = await self.get_unread_count(self.user['id'])
                
                unread_message = {
                    'type': 'unread_count',
                    'count': unread_count
                }
                
                await websocket.send(json.dumps(unread_message))
                print(f"📤 Sent unread count: {unread_message}")
                
                print("\n✅ Direct notification test completed!")
                return True
                
        except Exception as e:
            print(f"❌ WebSocket error: {e}")
            return False

    async def run_test(self):
        """Run the complete test"""
        print("🚀 Starting Direct Notification Test")
        print("=" * 50)
        
        # Step 1: Authentication
        if not await self.authenticate():
            return False
        
        # Step 2: Direct notification test
        if not await self.test_direct_notification():
            return False
        
        print("\n🎉 All tests completed successfully!")
        return True

async def main():
    tester = DirectNotificationTester()
    success = await tester.run_test()
    sys.exit(0 if success else 1)

if __name__ == "__main__":
    asyncio.run(main())