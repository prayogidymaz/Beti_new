#!/usr/bin/env python3
"""
Simple test to manually send WebSocket messages and verify consumer functionality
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

from django.contrib.auth.models import User
from notifications.models import Notification

class ManualWebSocketTester:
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

    async def test_manual_message(self):
        """Test sending manual messages through WebSocket"""
        print("\n📋 Testing Manual WebSocket Messages")
        print("=" * 50)
        
        ws_url = f"{self.ws_url}/ws/notifications/?token={self.token}"
        
        try:
            async with websockets.connect(ws_url) as websocket:
                print("✅ WebSocket connected!")
                
                # Wait for initial unread_count message
                initial_response = await websocket.recv()
                print(f"📥 Initial response: {initial_response}")
                
                # Test sending different message types
                test_messages = [
                    {"type": "get_notifications"},
                    {"type": "mark_all_read"}
                ]
                
                for msg in test_messages:
                    print(f"\n📤 Sending: {msg}")
                    await websocket.send(json.dumps(msg))
                    
                    # Wait for response
                    try:
                        response = await asyncio.wait_for(websocket.recv(), timeout=3.0)
                        print(f"📥 Response: {response}")
                    except asyncio.TimeoutError:
                        print("⏰ No response received (timeout)")
                
                print("\n✅ Manual message test completed!")
                return True
                
        except Exception as e:
            print(f"❌ WebSocket error: {e}")
            return False

    async def run_test(self):
        """Run the complete test"""
        print("🚀 Starting Manual WebSocket Test")
        print("=" * 50)
        
        # Step 1: Authentication
        if not await self.authenticate():
            return False
        
        # Step 2: Manual message test
        if not await self.test_manual_message():
            return False
        
        print("\n🎉 All tests completed successfully!")
        return True

async def main():
    tester = ManualWebSocketTester()
    success = await tester.run_test()
    sys.exit(0 if success else 1)

if __name__ == "__main__":
    asyncio.run(main())