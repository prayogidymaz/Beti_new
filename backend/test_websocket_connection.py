#!/usr/bin/env python3
"""
WebSocket Connection Test Script

This script tests the WebSocket notification system by:
1. Authenticating with the API
2. Connecting to the WebSocket endpoint
3. Creating a test notification
4. Verifying the notification is received via WebSocket
"""

import asyncio
import websockets
import json
import requests
import sys
import os

# Add the project directory to Python path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

# Django setup
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'beti_project.settings')
import django
django.setup()

from users.models import User
from notifications.models import Notification

class WebSocketTester:
    def __init__(self):
        self.base_url = "http://127.0.0.1:8000"
        self.ws_url = "ws://127.0.0.1:8000/ws/notifications/"
        self.token = None
        self.user = None
        
    def authenticate(self, username="testuser", password="testpass123"):
        """Authenticate and get access token"""
        print(f"🔐 Authenticating user: {username}")
        
        try:
            response = requests.post(f"{self.base_url}/api/token/", json={
                "username": username,
                "password": password
            })
            
            if response.status_code == 200:
                data = response.json()
                self.token = data["access"]
                print(f"✅ Authentication successful! Token: {self.token[:20]}...")
                
                # Get user info
                user_response = requests.get(f"{self.base_url}/api/users/profile/", 
                                           headers={"Authorization": f"Bearer {self.token}"})
                
                if user_response.status_code == 200:
                    self.user = user_response.json()
                    print(f"✅ User info retrieved: {self.user['username']} (ID: {self.user['id']})")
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
    
    async def create_test_notification(self):
        """Create a test notification using Django ORM"""
        from channels.db import database_sync_to_async
        
        @database_sync_to_async
        def create_notification():
            user = User.objects.get(id=self.user['id'])
            notification = Notification.objects.create(
                user=user,
                title="Test Notification",
                message="This is a test notification for WebSocket testing",
                notification_type="info"
            )
            return notification
        
        return await create_notification()
    
    async def test_websocket_connection(self):
        """Test WebSocket connection and authentication"""
        if not self.token:
            print("❌ No authentication token available")
            return False
            
        # Add token to WebSocket URL as query parameter
        ws_url_with_token = f"{self.ws_url}?token={self.token}"
        print(f"🔌 Connecting to WebSocket: {ws_url_with_token}")
        
        try:
            async with websockets.connect(ws_url_with_token) as websocket:
                print("✅ WebSocket connection established!")
                
                # Send authentication message
                auth_message = {
                    "type": "auth",
                    "token": self.token
                }
                
                print(f"📤 Sending auth message: {json.dumps(auth_message)}")
                await websocket.send(json.dumps(auth_message))
                
                # Wait for authentication response
                try:
                    response = await asyncio.wait_for(websocket.recv(), timeout=5.0)
                    print(f"📥 Received response: {response}")
                    
                    try:
                        data = json.loads(response)
                        if data.get("type") == "unread_count":
                            print(f"✅ WebSocket authentication successful! Unread notifications: {data.get('count', 0)}")
                            return True
                        else:
                            print(f"❌ Unexpected WebSocket response: {data}")
                            return False
                    except json.JSONDecodeError:
                        print(f"❌ Invalid JSON response: {response}")
                        return False
                        
                except asyncio.TimeoutError:
                    print("❌ Timeout waiting for authentication response")
                    return False
                    
        except websockets.exceptions.ConnectionClosed as e:
            print(f"❌ WebSocket connection closed: {e}")
            return False
        except Exception as e:
            print(f"❌ WebSocket connection error: {e}")
            return False
    
    async def test_notification_flow(self):
        """Test the complete notification flow"""
        if not self.token or not self.user:
            print("❌ Authentication required for notification test")
            return False
            
        print("🔔 Testing complete notification flow...")
        
        try:
            # Connect to WebSocket with token
            ws_url_with_token = f"{self.ws_url}?token={self.token}"
            async with websockets.connect(ws_url_with_token) as websocket:
                print("✅ WebSocket connected for notification test")
                
                # Authenticate
                auth_message = {"type": "auth", "token": self.token}
                await websocket.send(json.dumps(auth_message))
                
                # Wait for auth confirmation
                auth_response = await asyncio.wait_for(websocket.recv(), timeout=5.0)
                print(f"📥 Auth response: {auth_response}")
                
                # Create test notification directly using Django ORM
                print("📝 Creating test notification via Django ORM...")
                try:
                    # Create notification directly
                    notification = await self.create_test_notification()
                    print(f"✅ Notification created: {notification.title}")
                    
                    # Wait for WebSocket notification
                    print("⏳ Waiting for WebSocket notification...")
                    try:
                        ws_message = await asyncio.wait_for(websocket.recv(), timeout=10.0)
                        print(f"📥 WebSocket notification received: {ws_message}")
                        
                        try:
                            ws_data = json.loads(ws_message)
                            if ws_data.get("type") == "new_notification":
                                print("✅ Notification flow test successful!")
                                return True
                            else:
                                print(f"❌ Unexpected WebSocket message type: {ws_data.get('type')}")
                                return False
                        except json.JSONDecodeError:
                            print(f"❌ Invalid WebSocket JSON: {ws_message}")
                            return False
                            
                    except asyncio.TimeoutError:
                        print("❌ Timeout waiting for WebSocket notification")
                        return False
                        
                except Exception as e:
                    print(f"❌ Failed to create notification: {e}")
                    return False
                    
        except Exception as e:
            print(f"❌ Notification flow test error: {e}")
            return False

async def main():
    """Main test function"""
    print("🚀 Starting WebSocket Notification System Test")
    print("=" * 50)
    
    tester = WebSocketTester()
    
    # Step 1: Authentication
    print("\n📋 Step 1: Authentication")
    if not tester.authenticate():
        print("❌ Authentication failed. Exiting.")
        return False
    
    # Step 2: Basic WebSocket Connection Test
    print("\n📋 Step 2: WebSocket Connection Test")
    if not await tester.test_websocket_connection():
        print("❌ WebSocket connection test failed. Exiting.")
        return False
    
    # Step 3: Complete Notification Flow Test
    print("\n📋 Step 3: Complete Notification Flow Test")
    if not await tester.test_notification_flow():
        print("❌ Notification flow test failed.")
        return False
    
    print("\n🎉 All tests passed! WebSocket notification system is working correctly.")
    return True

if __name__ == "__main__":
    try:
        result = asyncio.run(main())
        sys.exit(0 if result else 1)
    except KeyboardInterrupt:
        print("\n⏹️ Test interrupted by user")
        sys.exit(1)
    except Exception as e:
        print(f"\n💥 Unexpected error: {e}")
        sys.exit(1)