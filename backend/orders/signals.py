from django.db.models.signals import post_save, post_delete
from django.dispatch import receiver
from django.utils import timezone
from django.core.cache import cache
from .models import Order, OrderItem
from realtime.utils import broadcast_order_event, RealtimeEventBuilder


@receiver(post_save, sender=Order)
def order_saved(sender, instance, created, **kwargs):
    """Handle Order model save events for realtime broadcasting"""
    
    # Invalidate cache
    cache_keys = [
        f"order_{instance.id}",
        f"user_orders_{instance.user_id}" if instance.user_id else None,
        "orders_list",
        "seller_orders",
        "buyer_orders"
    ]
    cache.delete_many([key for key in cache_keys if key])
    
    # Determine event type based on status changes
    event_type = "order.created" if created else "order.updated"
    
    # Check for specific status changes
    if not created and hasattr(instance, '_state') and instance._state.adding is False:
        # Get previous status from database
        try:
            old_instance = Order.objects.get(pk=instance.pk)
            if hasattr(old_instance, 'status') and old_instance.status != instance.status:
                event_type = "order.status_changed"
        except Order.DoesNotExist:
            pass
    
    # Build event data
    event_builder = RealtimeEventBuilder(
        event_type=event_type
    )
    
    # Add order data
    order_data = {
        "id": instance.id,
        "user_id": instance.user_id,
        "order_type": instance.order_type,
        "status": instance.status,
        "total_price": str(instance.total_price),
        "total_quantity": instance.total_quantity,
        "payment_status": instance.payment_status,
        "created_at": instance.created_at.isoformat() if instance.created_at else None,
        "updated_at": instance.updated_at.isoformat() if instance.updated_at else None,
        "paid_at": instance.paid_at.isoformat() if instance.paid_at else None,
        "processing_at": instance.processing_at.isoformat() if instance.processing_at else None,
        "shipped_at": instance.shipped_at.isoformat() if instance.shipped_at else None,
        "delivered_at": instance.delivered_at.isoformat() if instance.delivered_at else None,
        "tracking_number": instance.tracking_number,
        "shipping_notes": instance.shipping_notes,
    }
    
    # Add shipping and payment info if available
    if instance.shipping_method:
        order_data["shipping_method"] = {
            "id": instance.shipping_method.id,
            "name": instance.shipping_method.name,
            "price": instance.shipping_method.price
        }
    
    if instance.payment_method:
        order_data["payment_method"] = {
            "id": instance.payment_method.id,
            "name": instance.payment_method.name
        }
    
    # Add coupon info if available
    if instance.coupon:
        order_data["coupon"] = {
            "id": instance.coupon.id,
            "code": instance.coupon.code,
            "amount": instance.coupon.amount
        }
    
    # Add order items data
    order_items = []
    for item in instance.items.all():
        item_data = {
            "id": item.id,
            "product_id": item.product_id,
            "product_name": item.product_name,
            "product_price": str(item.product_price),
            "product_image": item.product_image,
            "quantity": item.quantity,
            "line_total": str(item.line_total)
        }
        order_items.append(item_data)
    
    order_data["items"] = order_items
    
    event_builder.with_data(order_data)
    
    # Add metadata
    event_builder.with_metadata(
        created=created,
        status=instance.status,
        user_id=instance.user_id,
        order_type=instance.order_type
    )
    
    event = event_builder.build()
    
    # Broadcast to relevant groups
    groups_to_notify = ["global"]
    
    # Notify buyer
    if instance.user_id:
        groups_to_notify.append(f"buyer_{instance.user_id}")
    
    # Notify sellers of products in this order
    seller_ids = set()
    for item in instance.items.all():
        if item.product and hasattr(item.product, 'seller_id') and item.product.seller_id:
            seller_ids.add(item.product.seller_id)
    
    for seller_id in seller_ids:
        groups_to_notify.append(f"seller_{seller_id}")
    
    # Send to all relevant groups
    for group in groups_to_notify:
        broadcast_order_event(group, event)


@receiver(post_delete, sender=Order)
def order_deleted(sender, instance, **kwargs):
    """Handle Order model delete events for realtime broadcasting"""
    
    # Invalidate cache
    cache_keys = [
        f"order_{instance.id}",
        f"user_orders_{instance.user_id}" if instance.user_id else None,
        "orders_list",
        "seller_orders",
        "buyer_orders"
    ]
    cache.delete_many([key for key in cache_keys if key])
    
    # Build event data
    event_builder = RealtimeEventBuilder(
        event_type="order.deleted"
    )
    
    # Add minimal order data for deletion event
    order_data = {
        "id": instance.id,
        "user_id": instance.user_id,
        "order_type": instance.order_type,
        "status": instance.status,
        "total_price": str(instance.total_price),
        "total_quantity": instance.total_quantity
    }
    
    event_builder.with_data(order_data)
    
    # Add metadata
    event_builder.with_metadata(
        deleted=True,
        user_id=instance.user_id,
        order_type=instance.order_type
    )
    
    event = event_builder.build()
    
    # Broadcast to relevant groups
    groups_to_notify = ["global"]
    
    # Notify buyer
    if instance.user_id:
        groups_to_notify.append(f"buyer_{instance.user_id}")
    
    # Notify sellers of products in this order
    seller_ids = set()
    for item in instance.items.all():
        if item.product and hasattr(item.product, 'seller_id') and item.product.seller_id:
            seller_ids.add(item.product.seller_id)
    
    for seller_id in seller_ids:
        groups_to_notify.append(f"seller_{seller_id}")
    
    # Send to all relevant groups
    for group in groups_to_notify:
        broadcast_order_event(group, event)


@receiver(post_save, sender=OrderItem)
def order_item_saved(sender, instance, created, **kwargs):
    """Handle OrderItem model save events for realtime broadcasting"""
    
    # Invalidate cache related to the order
    cache_keys = [
        f"order_{instance.order_id}",
        f"user_orders_{instance.order.user_id}" if instance.order.user_id else None,
        "orders_list",
        "seller_orders",
        "buyer_orders"
    ]
    cache.delete_many([key for key in cache_keys if key])
    
    # Trigger order recalculation
    instance.order.recalc()
    
    # Build event data
    event_type = "order_item.created" if created else "order_item.updated"
    
    event_builder = RealtimeEventBuilder(
        event_type=event_type
    )
    
    # Add order item data
    item_data = {
        "id": instance.id,
        "order_id": instance.order_id,
        "product_id": instance.product_id,
        "product_name": instance.product_name,
        "product_price": str(instance.product_price),
        "product_image": instance.product_image,
        "quantity": instance.quantity,
        "line_total": str(instance.line_total)
    }
    
    event_builder.with_data(item_data)
    
    # Add metadata
    event_builder.with_metadata(
        created=created,
        order_id=instance.order_id,
        product_id=instance.product_id
    )
    
    event = event_builder.build()
    
    # Broadcast to relevant groups
    groups_to_notify = ["global"]
    
    # Notify buyer
    if instance.order.user_id:
        groups_to_notify.append(f"buyer_{instance.order.user_id}")
    
    # Notify seller if product has seller
    if instance.product and hasattr(instance.product, 'seller_id') and instance.product.seller_id:
        groups_to_notify.append(f"seller_{instance.product.seller_id}")
    
    # Send to all relevant groups
    for group in groups_to_notify:
        broadcast_order_event(group, event)


@receiver(post_delete, sender=OrderItem)
def order_item_deleted(sender, instance, **kwargs):
    """Handle OrderItem model delete events for realtime broadcasting"""
    
    # Invalidate cache related to the order
    cache_keys = [
        f"order_{instance.order_id}",
        f"user_orders_{instance.order.user_id}" if instance.order.user_id else None,
        "orders_list",
        "seller_orders",
        "buyer_orders"
    ]
    cache.delete_many([key for key in cache_keys if key])
    
    # Trigger order recalculation
    instance.order.recalc()
    
    # Build event data
    event_builder = RealtimeEventBuilder(
        event_type="order_item.deleted"
    )
    
    # Add minimal order item data for deletion event
    item_data = {
        "id": instance.id,
        "order_id": instance.order_id,
        "product_id": instance.product_id,
        "product_name": instance.product_name,
        "quantity": instance.quantity
    }
    
    event_builder.with_data(item_data)
    
    # Add metadata
    event_builder.with_metadata(
        deleted=True,
        order_id=instance.order_id,
        product_id=instance.product_id
    )
    
    event = event_builder.build()
    
    # Broadcast to relevant groups
    groups_to_notify = ["global"]
    
    # Notify buyer
    if instance.order.user_id:
        groups_to_notify.append(f"buyer_{instance.order.user_id}")
    
    # Notify seller if product has seller
    if instance.product and hasattr(instance.product, 'seller_id') and instance.product.seller_id:
        groups_to_notify.append(f"seller_{instance.product.seller_id}")
    
    # Send to all relevant groups
    for group in groups_to_notify:
        broadcast_order_event(group, event)