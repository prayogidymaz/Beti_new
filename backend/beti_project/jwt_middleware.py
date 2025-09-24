"""
JWT Authentication Middleware for Django Channels WebSocket connections.

This middleware extracts JWT tokens from WebSocket connections and authenticates users.
"""

import jwt
from django.contrib.auth.models import AnonymousUser
from django.contrib.auth import get_user_model
from django.conf import settings
from channels.middleware import BaseMiddleware
from channels.db import database_sync_to_async
from urllib.parse import parse_qs
import logging

logger = logging.getLogger(__name__)
User = get_user_model()


@database_sync_to_async
def get_user_from_token(token):
    """
    Get user from JWT token.
    """
    try:
        # Decode the JWT token
        payload = jwt.decode(
            token, 
            settings.SECRET_KEY, 
            algorithms=['HS256']
        )
        
        # Get user ID from payload
        user_id = payload.get('user_id')
        if not user_id:
            logger.warning("No user_id found in JWT payload")
            return AnonymousUser()
        
        # Get user from database
        user = User.objects.get(id=user_id)
        logger.info(f"JWT authentication successful for user: {user.username} (ID: {user.id})")
        return user
        
    except jwt.ExpiredSignatureError:
        logger.warning("JWT token has expired")
        return AnonymousUser()
    except jwt.InvalidTokenError as e:
        logger.warning(f"Invalid JWT token: {e}")
        return AnonymousUser()
    except User.DoesNotExist:
        logger.warning(f"User with ID {user_id} does not exist")
        return AnonymousUser()
    except Exception as e:
        logger.error(f"Unexpected error during JWT authentication: {e}")
        return AnonymousUser()


class JwtAuthMiddleware(BaseMiddleware):
    """
    Custom JWT authentication middleware for WebSocket connections.
    
    This middleware looks for JWT tokens in:
    1. Query parameters: ?token=<jwt_token>
    2. WebSocket subprotocols: Sec-WebSocket-Protocol header
    3. Authorization header (if available)
    """
    
    async def __call__(self, scope, receive, send):
        # Only process WebSocket connections
        if scope["type"] != "websocket":
            return await super().__call__(scope, receive, send)
        
        print(f"🔍 JWT MIDDLEWARE CALLED - WebSocket connection detected")
        print(f"🔍 Query string: {scope.get('query_string', b'').decode()}")
        print(f"🔍 Full scope keys: {list(scope.keys())}")
        print(f"🔍 Scope path: {scope.get('path', 'N/A')}")
        print(f"🔍 Scope raw_path: {scope.get('raw_path', b'N/A')}")
        
        # Initialize user as anonymous
        scope["user"] = AnonymousUser()
        
        # Try to extract token from various sources
        token = await self.get_token_from_scope(scope)
        
        if token:
            logger.info(f"JWT token found in WebSocket connection: {token[:20]}...")
            # Authenticate user with token
            user = await get_user_from_token(token)
            scope["user"] = user
            
            if user != AnonymousUser():
                logger.info(f"WebSocket authentication successful for user: {user.username}")
            else:
                logger.warning("WebSocket authentication failed - invalid token")
        else:
            logger.warning("No JWT token found in WebSocket connection")
        
        return await super().__call__(scope, receive, send)
    
    async def get_token_from_scope(self, scope):
        """
        Extract JWT token from WebSocket scope.
        """
        print(f"🔍 EXTRACTING TOKEN from scope: {scope.get('type', 'unknown')}")
        
        # Method 1: Check query parameters
        query_string = scope.get("query_string", b"").decode()
        print(f"🔍 Raw query string: '{query_string}'")
        
        if query_string:
            query_params = parse_qs(query_string)
            print(f"🔍 Parsed query params: {query_params}")
            token = query_params.get("token", [None])[0]
            if token:
                print(f"🔍 JWT token FOUND in query parameters: {token[:20]}...")
                return token
            else:
                print(f"🔍 NO 'token' parameter found in query string")
        else:
            print(f"🔍 Query string is EMPTY")
        
        # Method 2: Check WebSocket subprotocols
        subprotocols = scope.get("subprotocols", [])
        for protocol in subprotocols:
            if protocol.startswith("access_token."):
                token = protocol.replace("access_token.", "")
                logger.info("JWT token found in WebSocket subprotocol")
                return token
        
        # Method 3: Check headers (if available)
        headers = dict(scope.get("headers", []))
        auth_header = headers.get(b"authorization", b"").decode()
        if auth_header.startswith("Bearer "):
            token = auth_header[7:]  # Remove "Bearer " prefix
            logger.info("JWT token found in Authorization header")
            return token
        
        return None


def JwtAuthMiddlewareStack(inner):
    """
    Convenience function to create JWT auth middleware stack.
    """
    return JwtAuthMiddleware(inner)