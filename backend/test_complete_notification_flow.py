#!/usr/bin/env python3
"""
Complete Notification Flow Test with Redis Channel Layer
========================================================
This test verifies that the entire notification system works:
1. WebSocket connection with JWT authentication
2. Signal-triggered notification creation
3. Automatic WebSocket message delivery via Redis
"""

import os
import sys
import django
import asyncio
import websockets
import json
import requests
from datetime import datetime

# Setup Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'beti_project.settings')
django.setup()

from django.contrib.auth import get_user_model
from notifications.models import Notification
from channels.db import database_sync_to_async

User = get_user_model()

class CompleteNotificationFlowTester:
    def __init__(self):
        self.base_url = "http://127.0.0.1:8000"
        self.ws_url = "ws://127.0.0.1:8000/ws/notifications/"
        self.user = None
        self.access_token = None
        self.websocket = None

    async def authenticate(self):
        """Authenticate and get JWT token"""
        try:
            # Get user info
            response = requests.get(f"{self.base_url}/api/users/profile/", 
                                  headers={'Authorization': f'Bearer {self.access_token}'})
            
            if response.status_code == 200:
                self.user = response.json()
                print(f"✅ Authentication successful! User: {self.user['username']} (ID: {self.user['id']})")
                return True
            else:
                print(f"❌ Failed to get user info. Status: {response.status_code}")
                return False
                
        except Exception as e:
            print(f"❌ Authentication error: {e}")
            return False

    async def get_jwt_token(self):
        """Get JWT token for testuser"""
        try:
            login_data = {
                "username": "testuser",
                "password": "testpass123"
            }
            
            response = requests.post(f"{self.base_url}/api/token/", json=login_data)
            
            if response.status_code == 200:
                tokens = response.json()
                self.access_token = tokens.get('access_token', tokens.get('access'))  # Support both formats
                print("✅ JWT token obtained successfully")
                return True
            else:
                print(f"❌ Failed to get JWT token. Status: {response.status_code}")
                return False
                
        except Exception as e:
            print(f"❌ JWT token error: {e}")
            return False

    @database_sync_to_async
    def create_notification_via_signal(self):
        """Create a notification that should trigger the signal"""
        user_obj = User.objects.get(id=self.user['id'])
        
        # Create notification - this should trigger the post_save signal
        notification = Notification.objects.create(
            user=user_obj,
            title="Redis Flow Test Notification",
            message="This notification should be automatically sent via Redis channel layer",
            notification_type="success"
        )
        
        print(f"📝 Created notification: {notification.title} (ID: {notification.id})")
        return notification

    @database_sync_to_async
    def get_unread_count(self):
        """Get current unread notification count"""
        user_obj = User.objects.get(id=self.user['id'])
        count = Notification.objects.filter(user=user_obj, is_read=False).count()
        return count

    async def test_complete_flow(self):
        """Test the complete notification flow with Redis"""
        print("🚀 Starting Complete Notification Flow Test with Redis")
        print("=" * 60)
        
        # Step 1: Get JWT token
        if not await self.get_jwt_token():
            return False
            
        # Step 2: Authenticate
        if not await self.authenticate():
            return False

        print(f"\n📋 Testing Complete Notification Flow")
        print("=" * 60)
        
        try:
            # Step 3: Connect to WebSocket with JWT in URL
            ws_url_with_token = f"{self.ws_url}?token={self.access_token}"
            self.websocket = await websockets.connect(ws_url_with_token)
            print("✅ WebSocket connected!")
            
            # Step 4: Receive initial unread count
            initial_response = await asyncio.wait_for(self.websocket.recv(), timeout=5.0)
            initial_data = json.loads(initial_response)
            print(f"📥 Initial response: {initial_data}")
            
            # Step 5: Create notification (this should trigger signal and send WebSocket message)
            print("\n🔔 Creating notification via signal...")
            notification = await self.create_notification_via_signal()
            
            # Step 6: Wait for automatic WebSocket message from signal
            print("⏳ Waiting for automatic WebSocket message from signal...")
            
            messages_received = []
            try:
                # Wait for up to 10 seconds for messages
                for i in range(10):
                    try:
                        message = await asyncio.wait_for(self.websocket.recv(), timeout=1.0)
                        data = json.loads(message)
                        messages_received.append(data)
                        print(f"📥 Received message {i+1}: {data}")
                        
                        # Check if we received the notification
                        if data.get('type') == 'new_notification':
                            if data.get('notification', {}).get('id') == notification.id:
                                print("🎉 SUCCESS! Received the exact notification we created!")
                                break
                                
                    except asyncio.TimeoutError:
                        continue
                        
            except Exception as e:
                print(f"⚠️ Error waiting for messages: {e}")
            
            # Step 7: Analyze results
            print(f"\n📊 Test Results:")
            print(f"   - Messages received: {len(messages_received)}")
            
            notification_received = False
            unread_count_updated = False
            
            for msg in messages_received:
                if msg.get('type') == 'new_notification':
                    if msg.get('notification', {}).get('id') == notification.id:
                        notification_received = True
                        print(f"   ✅ Notification message received correctly")
                elif msg.get('type') == 'unread_count':
                    unread_count_updated = True
                    print(f"   ✅ Unread count updated: {msg.get('count')}")
            
            if notification_received and unread_count_updated:
                print(f"\n🎉 COMPLETE SUCCESS! Redis channel layer is working perfectly!")
                print(f"   - Signal fired correctly")
                print(f"   - Redis routed message to WebSocket consumer")
                print(f"   - Client received notification in real-time")
                return True
            elif notification_received:
                print(f"\n✅ PARTIAL SUCCESS! Notification received but unread count may not be updated")
                return True
            else:
                print(f"\n❌ FAILED! No notification message received via WebSocket")
                print(f"   This suggests the Redis channel layer is not working properly")
                return False
                
        except Exception as e:
            print(f"❌ WebSocket test error: {e}")
            return False
        finally:
            if self.websocket:
                await self.websocket.close()

async def main():
    """Main test function"""
    tester = CompleteNotificationFlowTester()
    
    success = await tester.test_complete_flow()
    
    if success:
        print(f"\n🎉 All tests completed successfully!")
        print(f"✅ The notification system is working perfectly with Redis!")
    else:
        print(f"\n❌ Tests failed!")
        print(f"❌ The notification system needs further debugging")

if __name__ == "__main__":
    asyncio.run(main())