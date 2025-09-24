#!/usr/bin/env python3
"""
Test script to verify WebSocket connection with JWT token in URL
"""
import asyncio
import websockets
import json
import os
import sys
import django

# Setup Django
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'beti_project.settings')
django.setup()

from users.models import User
from rest_framework_simplejwt.tokens import AccessToken
from channels.db import database_sync_to_async

async def test_websocket_with_token():
    """Test WebSocket connection with JWT token in URL"""
    print("\n🔧 Testing WebSocket Connection with Token Fix")
    print("=" * 50)
    
    try:
        # Get a test user and create token
        @database_sync_to_async
        def get_user_and_token():
            user = User.objects.first()
            if not user:
                return None, None
            token = AccessToken.for_user(user)
            return user, str(token)
        
        user, token_str = await get_user_and_token()
        if not user:
            print("❌ No users found in database")
            return False
        
        print(f"✅ Created token for user: {user.username}")
        print(f"🔑 Token (first 20 chars): {token_str[:20]}...")
        
        # Test WebSocket connection with token in URL
        ws_url = f"ws://127.0.0.1:8000/ws/notifications/?token={token_str}"
        print(f"🔗 Connecting to: ws://127.0.0.1:8000/ws/notifications/?token=...")
        
        async with websockets.connect(ws_url) as websocket:
            print("✅ WebSocket connected successfully!")
            
            # Wait for initial messages
            try:
                message = await asyncio.wait_for(websocket.recv(), timeout=5.0)
                print(f"📥 Received message: {message}")
                
                # Parse the message
                data = json.loads(message)
                if data.get('type') == 'unread_count':
                    print(f"✅ Received unread count: {data.get('count', 0)}")
                    return True
                else:
                    print(f"📋 Received other message type: {data.get('type')}")
                    return True
                    
            except asyncio.TimeoutError:
                print("⏰ No initial message received (timeout)")
                return True  # Connection was successful even without message
                
    except websockets.ConnectionClosedError as e:
        print(f"❌ WebSocket connection closed: {e}")
        return False
    except Exception as e:
        print(f"❌ Error: {e}")
        return False

if __name__ == "__main__":
    result = asyncio.run(test_websocket_with_token())
    if result:
        print("\n✅ WebSocket token fix is working!")
    else:
        print("\n❌ WebSocket token fix failed!")