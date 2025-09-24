"""
Realtime broadcast utilities for WebSocket messaging
"""
from channels.layers import get_channel_layer
import asyncio
import json
import logging
from datetime import datetime
from typing import Dict, Any, Optional

logger = logging.getLogger(__name__)

def broadcast_to_group(group_name: str, event: Dict[str, Any]) -> None:
    """
    Broadcast an event to a specific WebSocket group
    
    Args:
        group_name: Name of the group to broadcast to
        event: Event data to broadcast
    """
    channel_layer = get_channel_layer()
    
    if not channel_layer:
        logger.warning("No channel layer configured, skipping broadcast")
        return
    
    # Standardize event format
    standardized_event = {
        "type": event.get("type", "unknown"),
        "data": event.get("data", {}),
        "origin": "backend",
        "timestamp": datetime.now().isoformat(),
        "group": group_name
    }
    
    try:
        # Create async task to send message
        asyncio.create_task(
            channel_layer.group_send(
                group_name,
                {
                    "type": "broadcast.message",
                    "event": standardized_event
                }
            )
        )
        logger.info(f"Broadcasted {event.get('type')} to group {group_name}")
    except Exception as e:
        logger.error(f"Failed to broadcast to group {group_name}: {str(e)}")

def broadcast_to_global(event: Dict[str, Any]) -> None:
    """
    Broadcast an event to all connected clients
    
    Args:
        event: Event data to broadcast
    """
    broadcast_to_group("global", event)

def broadcast_to_seller(seller_id: int, event: Dict[str, Any]) -> None:
    """
    Broadcast an event to a specific seller
    
    Args:
        seller_id: ID of the seller
        event: Event data to broadcast
    """
    broadcast_to_group(f"seller_{seller_id}", event)

def broadcast_to_buyer(buyer_id: int, event: Dict[str, Any]) -> None:
    """
    Broadcast an event to a specific buyer
    
    Args:
        buyer_id: ID of the buyer
        event: Event data to broadcast
    """
    broadcast_to_group(f"buyer_{buyer_id}", event)

def broadcast_product_event(event_type: str, product_data: Dict[str, Any], seller_id: Optional[int] = None) -> None:
    """
    Broadcast product-related events
    
    Args:
        event_type: Type of event (created, updated, deleted)
        product_data: Product data
        seller_id: Optional seller ID for targeted broadcast
    """
    event = {
        "type": f"product.{event_type}",
        "data": product_data
    }
    
    # Broadcast to global (for home page)
    broadcast_to_global(event)
    
    # Broadcast to specific seller if provided
    if seller_id:
        broadcast_to_seller(seller_id, event)

def broadcast_order_event(event_type: str, order_data: Dict[str, Any], seller_id: Optional[int] = None, buyer_id: Optional[int] = None) -> None:
    """
    Broadcast order-related events
    
    Args:
        event_type: Type of event (created, updated, status_changed)
        order_data: Order data
        seller_id: Optional seller ID for targeted broadcast
        buyer_id: Optional buyer ID for targeted broadcast
    """
    event = {
        "type": f"order.{event_type}",
        "data": order_data
    }
    
    # Broadcast to global
    broadcast_to_global(event)
    
    # Broadcast to specific seller if provided
    if seller_id:
        broadcast_to_seller(seller_id, event)
    
    # Broadcast to specific buyer if provided
    if buyer_id:
        broadcast_to_buyer(buyer_id, event)

def broadcast_notification_event(event_type: str, notification_data: Dict[str, Any], user_id: Optional[int] = None) -> None:
    """
    Broadcast notification-related events
    
    Args:
        event_type: Type of event (created, read, deleted)
        notification_data: Notification data
        user_id: Optional user ID for targeted broadcast
    """
    event = {
        "type": f"notification.{event_type}",
        "data": notification_data
    }
    
    # Broadcast to specific user if provided
    if user_id:
        broadcast_to_group(f"user_{user_id}", event)
    else:
        broadcast_to_global(event)

class RealtimeEventBuilder:
    """
    Builder class for creating standardized realtime events
    """
    
    def __init__(self, event_type: str):
        self.event_type = event_type
        self.event_data = {}
        self.metadata = {}
    
    def with_data(self, data: Dict[str, Any]) -> 'RealtimeEventBuilder':
        """Add data to the event"""
        self.event_data.update(data)
        return self
    
    def with_metadata(self, **kwargs) -> 'RealtimeEventBuilder':
        """Add metadata to the event"""
        self.metadata.update(kwargs)
        return self
    
    def build(self) -> Dict[str, Any]:
        """Build the final event"""
        return {
            "type": self.event_type,
            "data": self.event_data,
            "metadata": self.metadata
        }
    
    def broadcast_to_global(self) -> None:
        """Build and broadcast to global group"""
        broadcast_to_global(self.build())
    
    def broadcast_to_seller(self, seller_id: int) -> None:
        """Build and broadcast to seller group"""
        broadcast_to_seller(seller_id, self.build())
    
    def broadcast_to_buyer(self, buyer_id: int) -> None:
        """Build and broadcast to buyer group"""
        broadcast_to_buyer(buyer_id, self.build())