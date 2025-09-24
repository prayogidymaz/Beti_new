# backend/realtime/consumers.py
import json
import asyncio
from channels.generic.websocket import AsyncWebsocketConsumer
from channels.db import database_sync_to_async
from django.conf import settings
import logging

logger = logging.getLogger(__name__)

class BaseAuthConsumer(AsyncWebsocketConsumer):
    """Base consumer with AUTH message authentication"""
    
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.user = None
        self.authenticated = False
        self.auth_timeout = 10  # seconds to wait for AUTH message
        self.auth_task = None
    
    async def connect(self):
        # Accept connection but don't authenticate yet
        # Wait for AUTH message
        await self.accept()
        logger.info("WebSocket connection accepted, waiting for AUTH message")
        
        # Start auth timeout task
        self.auth_task = asyncio.create_task(self.auth_timeout_handler())
    
    async def auth_timeout_handler(self):
        """Close connection if no AUTH message received within timeout"""
        try:
            await asyncio.sleep(self.auth_timeout)
            if not self.authenticated:
                logger.warning("AUTH timeout - closing connection")
                await self.send(text_data=json.dumps({
                    'type': 'AUTH_FAIL',
                    'reason': 'Authentication timeout'
                }))
                await self.close(code=4008)  # Policy violation
        except asyncio.CancelledError:
            # Auth completed successfully
            pass
    
    async def receive(self, text_data):
        try:
            data = json.loads(text_data)
            message_type = data.get('type')
            
            if message_type == 'AUTH' and not self.authenticated:
                await self.handle_auth_message(data)
            elif message_type == 'TOKEN_REFRESH':
                await self.handle_token_refresh_message(data)
            elif self.authenticated:
                # Pass to child class for handling
                await self.handle_authenticated_message(data)
            else:
                # Not authenticated yet, reject other messages
                await self.send(text_data=json.dumps({
                    'type': 'ERROR',
                    'message': 'Authentication required'
                }))
        except json.JSONDecodeError:
            logger.error("Invalid JSON received")
            await self.send(text_data=json.dumps({
                'type': 'ERROR',
                'message': 'Invalid JSON format'
            }))
    
    async def handle_auth_message(self, data):
        """Handle AUTH message with token"""
        token = data.get('token')
        if not token:
            await self.send(text_data=json.dumps({
                'type': 'AUTH_FAIL',
                'reason': 'Token required'
            }))
            await self.close(code=4001)
            return
        
        # Authenticate user
        user = await self.get_user_from_token(token)
        if not user:
            await self.send(text_data=json.dumps({
                'type': 'AUTH_FAIL',
                'reason': 'Invalid token'
            }))
            await self.close(code=4001)
            return
        
        # Authentication successful
        self.user = user
        self.authenticated = True
        
        # Cancel auth timeout task
        if self.auth_task:
            self.auth_task.cancel()
        
        # Send success response
        await self.send(text_data=json.dumps({
            'type': 'AUTH_OK',
            'user_id': user.id
        }))
        
        logger.info(f"WebSocket authenticated for user {user.id}")
        
        # Call post-auth hook for child classes
        await self.on_authenticated()
    
    async def handle_token_refresh_message(self, data):
        """Handle TOKEN_REFRESH message to refresh access token"""
        refresh_token = data.get('refresh_token')
        if not refresh_token:
            await self.send(text_data=json.dumps({
                'type': 'TOKEN_REFRESH_FAIL',
                'reason': 'Refresh token required'
            }))
            return
        
        # Validate refresh token and get new access token
        new_access_token = await self.refresh_access_token(refresh_token)
        if not new_access_token:
            await self.send(text_data=json.dumps({
                'type': 'TOKEN_REFRESH_FAIL',
                'reason': 'Invalid refresh token'
            }))
            return
        
        # Send new access token to client
        await self.send(text_data=json.dumps({
            'type': 'TOKEN_REFRESH_OK',
            'access_token': new_access_token
        }))
        
        logger.info(f"Token refreshed successfully for user {getattr(self, 'user', 'unknown')}")
    
    async def handle_authenticated_message(self, data):
        """Handle messages after authentication - override in child classes"""
        message_type = data.get('type')
        
        if message_type == 'ping':
            await self.send(text_data=json.dumps({
                'type': 'pong',
                'timestamp': data.get('timestamp')
            }))
    
    async def on_authenticated(self):
        """Called after successful authentication - override in child classes"""
        pass
    
    @database_sync_to_async
    def get_user_from_token(self, token):
        try:
            # Use rest_framework_simplejwt for token validation
            from rest_framework_simplejwt.tokens import AccessToken
            from django.contrib.auth import get_user_model
            
            # Validate and decode token
            access_token = AccessToken(token)
            user_id = access_token.get('user_id')
            
            if user_id:
                User = get_user_model()
                return User.objects.get(id=user_id)
        except Exception as e:  # Catch all exceptions including InvalidToken
            logger.error(f"Token validation failed: {e}")
        return None
    
    @database_sync_to_async
    def refresh_access_token(self, refresh_token):
        """Validate refresh token and generate new access token"""
        try:
            from rest_framework_simplejwt.tokens import RefreshToken
            
            # Validate refresh token
            refresh = RefreshToken(refresh_token)
            
            # Generate new access token
            new_access_token = str(refresh.access_token)
            return new_access_token
            
        except Exception as e:  # Catch all exceptions including InvalidToken
            logger.error(f"Token refresh failed: {e}")
            return None
    
    async def disconnect(self, close_code):
        # Cancel auth timeout task if still running
        if self.auth_task:
            self.auth_task.cancel()
        
        logger.info(f"WebSocket disconnected for user {getattr(self, 'user', 'unknown')} with code {close_code}")


class SellerNotificationConsumer(BaseAuthConsumer):
    """WebSocket consumer for seller notifications"""
    
    async def on_authenticated(self):
        """Called after successful authentication"""
        # Get seller ID from URL
        self.seller_id = self.scope['url_route']['kwargs']['seller_id']
        
        # Verify user owns this store
        if not await self.verify_seller_access():
            await self.send(text_data=json.dumps({
                'type': 'ERROR',
                'message': 'Access denied to seller notifications'
            }))
            await self.close(code=4003)
            return
        
        # Join seller notification group
        self.group_name = f'seller_notifications_{self.seller_id}'
        await self.channel_layer.group_add(
            self.group_name,
            self.channel_name
        )
        
        logger.info(f"Seller {self.seller_id} joined notification group")
    
    @database_sync_to_async
    def verify_seller_access(self):
        try:
            from stores.models import Store
            store = Store.objects.get(id=self.seller_id, owner=self.user)
            return True
        except Exception:  # Catch Store.DoesNotExist and other exceptions
            return False
    
    async def disconnect(self, close_code):
        if hasattr(self, 'group_name'):
            await self.channel_layer.group_discard(
                self.group_name,
                self.channel_name
            )
        await super().disconnect(close_code)
    
    async def handle_authenticated_message(self, data):
        """Handle messages after authentication"""
        await super().handle_authenticated_message(data)
        # Add any seller-specific message handling here if needed
    
    # Handler for notification messages
    async def notification_message(self, event):
        await self.send(text_data=json.dumps({
            'type': 'notification',
            'notification': event['notification']
        }))


class OrderTrackingConsumer(BaseAuthConsumer):
    """WebSocket consumer for order tracking"""
    
    async def on_authenticated(self):
        """Called after successful authentication"""
        # Get order ID from URL
        self.order_id = self.scope['url_route']['kwargs']['order_id']
        
        # Verify user has access to this order
        if not await self.verify_order_access():
            await self.send(text_data=json.dumps({
                'type': 'ERROR',
                'message': 'Access denied to order tracking'
            }))
            await self.close(code=4003)
            return
        
        # Join order tracking group
        self.group_name = f'order_tracking_{self.order_id}'
        await self.channel_layer.group_add(
            self.group_name,
            self.channel_name
        )
        
        logger.info(f"User {self.user.id} joined order tracking for order {self.order_id}")
    
    @database_sync_to_async
    def verify_order_access(self):
        try:
            from orders.models import Order
            order = Order.objects.get(id=self.order_id)
            # User can access if they are buyer or seller
            return (order.user == self.user or 
                   order.items.filter(product__store__owner=self.user).exists())
        except Exception:  # Catch Order.DoesNotExist and other exceptions
            return False
    
    async def disconnect(self, close_code):
        if hasattr(self, 'group_name'):
            await self.channel_layer.group_discard(
                self.group_name,
                self.channel_name
            )
        await super().disconnect(close_code)
    
    async def handle_authenticated_message(self, data):
        """Handle messages after authentication"""
        await super().handle_authenticated_message(data)
        
        message_type = data.get('type')
        if message_type == 'request_status':
            # Send current order status
            await self.send_current_status()
    
    @database_sync_to_async
    def get_order_status(self):
        try:
            from orders.models import Order
            order = Order.objects.get(id=self.order_id)
            return {
                'id': order.id,
                'status': order.status,
                'tracking_number': order.tracking_number,
                'estimated_delivery': order.estimated_delivery.isoformat() if order.estimated_delivery else None,
                'updated_at': order.updated_at.isoformat()
            }
        except Exception:  # Catch Order.DoesNotExist and other exceptions
            return None
    
    async def send_current_status(self):
        status = await self.get_order_status()
        if status:
            await self.send(text_data=json.dumps({
                'type': 'status_update',
                'order': status
            }))
    
    # Handler for order update messages
    async def order_update(self, event):
        await self.send(text_data=json.dumps({
            'type': 'order_update',
            'update': event['update']
        }))


class BuyerOrderConsumer(BaseAuthConsumer):
    """WebSocket consumer for buyer's all orders"""
    
    async def on_authenticated(self):
        """Called after successful authentication"""
        # Get buyer ID from URL
        self.buyer_id = self.scope['url_route']['kwargs']['buyer_id']
        
        # Verify user is the buyer
        if str(self.user.id) != str(self.buyer_id):
            await self.send(text_data=json.dumps({
                'type': 'ERROR',
                'message': 'Access denied to buyer orders'
            }))
            await self.close(code=4003)
            return
        
        # Join buyer orders group
        self.group_name = f'buyer_orders_{self.buyer_id}'
        await self.channel_layer.group_add(
            self.group_name,
            self.channel_name
        )
        
        logger.info(f"Buyer {self.buyer_id} joined orders group")
    
    async def disconnect(self, close_code):
        if hasattr(self, 'group_name'):
            await self.channel_layer.group_discard(
                self.group_name,
                self.channel_name
            )
        await super().disconnect(close_code)
    
    async def handle_authenticated_message(self, data):
        """Handle messages after authentication"""
        await super().handle_authenticated_message(data)
        # Add any buyer-specific message handling here if needed
    
    # Handler for order update messages
    async def order_update(self, event):
        await self.send(text_data=json.dumps({
            'type': 'order_update',
            'update': event['update']
        }))


class ProductStockConsumer(BaseAuthConsumer):
    """WebSocket consumer for product stock updates"""
    
    async def on_authenticated(self):
        """Called after successful authentication"""
        # Get product ID from URL
        self.product_id = self.scope['url_route']['kwargs']['product_id']
        
        # Join product stock group
        self.group_name = f'product_stock_{self.product_id}'
        await self.channel_layer.group_add(
            self.group_name,
            self.channel_name
        )
        
        logger.info(f"User {self.user.id} joined stock updates for product {self.product_id}")
    
    async def disconnect(self, close_code):
        if hasattr(self, 'group_name'):
            await self.channel_layer.group_discard(
                self.group_name,
                self.channel_name
            )
        await super().disconnect(close_code)
    
    async def handle_authenticated_message(self, data):
        """Handle messages after authentication"""
        await super().handle_authenticated_message(data)
        # Add any product-specific message handling here if needed
    
    # Handler for stock update messages
    async def stock_update(self, event):
        await self.send(text_data=json.dumps({
            'type': 'stock_update',
            'product_id': event['product_id'],
            'stock': event['stock'],
            'timestamp': event['timestamp']
        }))


# Utility functions for sending notifications
from channels.layers import get_channel_layer
from asgiref.sync import async_to_sync

def send_seller_notification(seller_id, notification_data):
    """Send notification to seller"""
    channel_layer = get_channel_layer()
    group_name = f'seller_notifications_{seller_id}'
    
    async_to_sync(channel_layer.group_send)(
        group_name,
        {
            'type': 'notification_message',
            'notification': notification_data
        }
    )

def send_order_update(order_id, update_data):
    """Send order update to tracking group"""
    channel_layer = get_channel_layer()
    group_name = f'order_tracking_{order_id}'
    
    async_to_sync(channel_layer.group_send)(
        group_name,
        {
            'type': 'order_update',
            'update': update_data
        }
    )

def send_buyer_order_update(buyer_id, update_data):
    """Send order update to buyer's orders group"""
    channel_layer = get_channel_layer()
    group_name = f'buyer_orders_{buyer_id}'
    
    async_to_sync(channel_layer.group_send)(
        group_name,
        {
            'type': 'order_update',
            'update': update_data
        }
    )

def send_stock_update(product_id, stock_data):
    """Send stock update to product group"""
    channel_layer = get_channel_layer()
    group_name = f'product_stock_{product_id}'
    
    async_to_sync(channel_layer.group_send)(
        group_name,
        {
            'type': 'stock_update',
            'product_id': product_id,
            'stock': stock_data['stock'],
            'timestamp': stock_data['timestamp']
        }
    )


class RealtimeSyncConsumer(BaseAuthConsumer):
    """
    Comprehensive WebSocket consumer for realtime sync across all pages
    Handles global events and user-specific subscriptions
    """
    
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.subscribed_groups = set()
    
    async def on_authenticated(self):
        """Called after successful authentication"""
        # Always join global group for general updates
        await self.join_group("global")
        
        # Join user-specific group
        await self.join_group(f"user_{self.user.id}")
        
        # Check user role and join appropriate groups
        if await self.is_seller():
            # Join seller-specific group
            seller_stores = await self.get_user_stores()
            for store_id in seller_stores:
                await self.join_group(f"seller_{store_id}")
        
        # Join buyer group (all users can be buyers)
        await self.join_group(f"buyer_{self.user.id}")
        
        logger.info(f"User {self.user.id} authenticated and joined realtime sync groups")
    
    async def join_group(self, group_name):
        """Join a WebSocket group"""
        await self.channel_layer.group_add(group_name, self.channel_name)
        self.subscribed_groups.add(group_name)
        logger.debug(f"User {self.user.id} joined group: {group_name}")
    
    async def leave_group(self, group_name):
        """Leave a WebSocket group"""
        await self.channel_layer.group_discard(group_name, self.channel_name)
        self.subscribed_groups.discard(group_name)
        logger.debug(f"User {self.user.id} left group: {group_name}")
    
    @database_sync_to_async
    def is_seller(self):
        """Check if user is a seller (has stores)"""
        try:
            from stores.models import Store
            return Store.objects.filter(owner=self.user).exists()
        except Exception:
            return False
    
    @database_sync_to_async
    def get_user_stores(self):
        """Get list of store IDs owned by user"""
        try:
            from stores.models import Store
            return list(Store.objects.filter(owner=self.user).values_list('id', flat=True))
        except Exception:
            return []
    
    async def disconnect(self, close_code):
        """Clean up group subscriptions on disconnect"""
        for group_name in self.subscribed_groups:
            await self.channel_layer.group_discard(group_name, self.channel_name)
        await super().disconnect(close_code)
    
    async def handle_authenticated_message(self, data):
        """Handle messages after authentication"""
        await super().handle_authenticated_message(data)
        
        message_type = data.get('type')
        
        if message_type == 'subscribe':
            # Handle subscription requests
            await self.handle_subscription(data)
        elif message_type == 'unsubscribe':
            # Handle unsubscription requests
            await self.handle_unsubscription(data)
        elif message_type == 'get_status':
            # Send current subscription status
            await self.send_subscription_status()
    
    async def handle_subscription(self, data):
        """Handle subscription to specific groups"""
        group_type = data.get('group_type')
        group_id = data.get('group_id')
        
        if not group_type:
            await self.send_error("Group type required for subscription")
            return
        
        # Validate subscription permissions
        if await self.can_subscribe_to_group(group_type, group_id):
            group_name = f"{group_type}_{group_id}" if group_id else group_type
            await self.join_group(group_name)
            
            await self.send(text_data=json.dumps({
                'type': 'subscription_success',
                'group': group_name
            }))
        else:
            await self.send_error(f"Access denied to {group_type} group")
    
    async def handle_unsubscription(self, data):
        """Handle unsubscription from specific groups"""
        group_type = data.get('group_type')
        group_id = data.get('group_id')
        
        group_name = f"{group_type}_{group_id}" if group_id else group_type
        
        if group_name in self.subscribed_groups:
            await self.leave_group(group_name)
            
            await self.send(text_data=json.dumps({
                'type': 'unsubscription_success',
                'group': group_name
            }))
    
    async def can_subscribe_to_group(self, group_type, group_id):
        """Check if user can subscribe to a specific group"""
        if group_type == 'global':
            return True
        elif group_type == 'seller' and group_id:
            return await self.user_owns_store(group_id)
        elif group_type == 'buyer' and group_id:
            return str(self.user.id) == str(group_id)
        elif group_type == 'product':
            return True  # Anyone can subscribe to product updates
        elif group_type == 'order' and group_id:
            return await self.user_has_order_access(group_id)
        return False
    
    @database_sync_to_async
    def user_owns_store(self, store_id):
        """Check if user owns the store"""
        try:
            from stores.models import Store
            return Store.objects.filter(id=store_id, owner=self.user).exists()
        except Exception:
            return False
    
    @database_sync_to_async
    def user_has_order_access(self, order_id):
        """Check if user has access to the order"""
        try:
            from orders.models import Order
            order = Order.objects.get(id=order_id)
            return (order.user == self.user or 
                   order.items.filter(product__store__owner=self.user).exists())
        except Exception:
            return False
    
    async def send_subscription_status(self):
        """Send current subscription status to client"""
        await self.send(text_data=json.dumps({
            'type': 'subscription_status',
            'groups': list(self.subscribed_groups),
            'user_id': self.user.id
        }))
    
    async def send_error(self, message):
        """Send error message to client"""
        await self.send(text_data=json.dumps({
            'type': 'error',
            'message': message
        }))
    
    # Event handlers for different types of broadcasts
    async def broadcast_message(self, event):
        """Handle broadcast messages from the broadcast utility"""
        await self.send(text_data=json.dumps(event['event']))
    
    # Legacy handlers for backward compatibility
    async def notification_message(self, event):
        """Handle notification messages"""
        await self.send(text_data=json.dumps({
            'type': 'notification',
            'notification': event['notification']
        }))
    
    async def order_update(self, event):
        """Handle order update messages"""
        await self.send(text_data=json.dumps({
            'type': 'order_update',
            'update': event['update']
        }))
    
    async def stock_update(self, event):
        """Handle stock update messages"""
        await self.send(text_data=json.dumps({
            'type': 'stock_update',
            'product_id': event['product_id'],
            'stock': event['stock'],
            'timestamp': event['timestamp']
        }))