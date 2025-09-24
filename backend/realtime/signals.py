# backend/realtime/signals.py
from django.db.models.signals import post_save, pre_save
from django.dispatch import receiver
from django.utils import timezone
from orders.models import Order, OrderItem
from products.models import Product
from .consumers import (
    send_seller_notification,
    send_order_update,
    send_buyer_order_update,
    send_stock_update
)
import logging

logger = logging.getLogger(__name__)

@receiver(post_save, sender=Order)
def order_status_changed(sender, instance, created, **kwargs):
    """Send notifications when order status changes"""
    try:
        if created:
            # New order created
            for item in instance.items.all():
                seller_id = item.product.store.id
                
                # Send notification to seller
                notification_data = {
                    'id': instance.id,
                    'orderId': instance.id,
                    'type': 'new_order',
                    'title': 'Pesanan Baru!',
                    'message': f'Anda mendapat pesanan baru #{instance.id}',
                    'timestamp': timezone.now().isoformat(),
                    'read': False,
                    'data': {
                        'customerName': instance.user.get_full_name() or instance.user.username,
                        'totalAmount': float(instance.total_price),
                        'productName': item.product.name
                    }
                }
                
                send_seller_notification(seller_id, notification_data)
                logger.info(f"Sent new order notification to seller {seller_id}")
            
            # Send update to buyer
            buyer_update = {
                'orderId': instance.id,
                'type': 'status_change',
                'title': 'Pesanan Dibuat',
                'message': f'Pesanan #{instance.id} berhasil dibuat',
                'timestamp': timezone.now().isoformat(),
                'data': {
                    'newStatus': instance.status,
                    'trackingNumber': getattr(instance, 'tracking_number', '')
                }
            }
            
            send_buyer_order_update(instance.user.id, buyer_update)
            send_order_update(instance.id, buyer_update)
            
        else:
            # Check if status changed
            try:
                old_instance = Order.objects.get(pk=instance.pk)
                if hasattr(old_instance, '_state') and old_instance._state.adding:
                    return  # Skip if this is a new instance
                    
                # Get previous status from database
                previous_order = Order.objects.filter(pk=instance.pk).first()
                if previous_order and hasattr(previous_order, '_original_status'):
                    old_status = previous_order._original_status
                else:
                    # Fallback: assume status changed if we can't determine old status
                    old_status = None
                
                if old_status != instance.status:
                    # Status changed - send notifications
                    status_messages = {
                        'pending': 'Pesanan menunggu konfirmasi',
                        'confirmed': 'Pesanan dikonfirmasi dan akan diproses',
                        'processing': 'Pesanan sedang diproses',
                        'shipped': 'Pesanan telah dikirim',
                        'delivered': 'Pesanan telah sampai',
                        'cancelled': 'Pesanan dibatalkan'
                    }
                    
                    message = status_messages.get(instance.status, f'Status pesanan diubah menjadi {instance.status}')
                    
                    # Send to sellers
                    for item in instance.items.all():
                        seller_id = item.product.store.id
                        
                        if instance.status == 'confirmed':
                            notification_type = 'payment_confirmed'
                            title = 'Pembayaran Dikonfirmasi'
                        elif instance.status == 'cancelled':
                            notification_type = 'cancellation_request'
                            title = 'Pesanan Dibatalkan'
                        else:
                            notification_type = 'new_order'
                            title = 'Update Pesanan'
                        
                        notification_data = {
                            'id': int(f"{instance.id}{int(timezone.now().timestamp())}"),
                            'orderId': instance.id,
                            'type': notification_type,
                            'title': title,
                            'message': f'Pesanan #{instance.id}: {message}',
                            'timestamp': timezone.now().isoformat(),
                            'read': False,
                            'data': {
                                'customerName': instance.user.get_full_name() or instance.user.username,
                                'totalAmount': float(instance.total_price)
                            }
                        }
                        
                        send_seller_notification(seller_id, notification_data)
                    
                    # Send to buyer
                    buyer_update = {
                        'orderId': instance.id,
                        'type': 'status_change',
                        'title': 'Status Pesanan Diperbarui',
                        'message': message,
                        'timestamp': timezone.now().isoformat(),
                        'data': {
                            'newStatus': instance.status,
                            'trackingNumber': getattr(instance, 'tracking_number', ''),
                            'estimatedDelivery': getattr(instance, 'estimated_delivery', None).isoformat() if getattr(instance, 'estimated_delivery', None) else None
                        }
                    }
                    
                    send_buyer_order_update(instance.user.id, buyer_update)
                    send_order_update(instance.id, buyer_update)
                    
                    logger.info(f"Sent status change notification for order {instance.id}: {old_status} -> {instance.status}")
                    
            except Order.DoesNotExist:
                # This is a new order, already handled above
                pass
                
    except Exception as e:
        logger.error(f"Error sending order notifications: {e}")

@receiver(pre_save, sender=Order)
def store_original_status(sender, instance, **kwargs):
    """Store original status before save"""
    if instance.pk:
        try:
            original = Order.objects.get(pk=instance.pk)
            instance._original_status = original.status
        except Order.DoesNotExist:
            instance._original_status = None
    else:
        instance._original_status = None

@receiver(post_save, sender=Product)
def product_stock_changed(sender, instance, created, **kwargs):
    """Send stock update notifications"""
    try:
        if not created:  # Only for updates, not new products
            # Send stock update to all connected clients
            stock_data = {
                'stock': instance.stock,
                'timestamp': timezone.now().isoformat()
            }
            
            send_stock_update(instance.id, stock_data)
            logger.info(f"Sent stock update for product {instance.id}: {instance.stock}")
            
            # If stock is low, notify seller
            if instance.stock <= 5 and instance.stock > 0:
                notification_data = {
                    'id': int(f"{instance.id}{int(timezone.now().timestamp())}"),
                    'orderId': 0,  # Not related to specific order
                    'type': 'new_order',  # Using existing type for now
                    'title': 'Stok Menipis',
                    'message': f'Stok produk "{instance.name}" tinggal {instance.stock}',
                    'timestamp': timezone.now().isoformat(),
                    'read': False,
                    'data': {
                        'productName': instance.name,
                        'stock': instance.stock
                    }
                }
                
                send_seller_notification(instance.store.id, notification_data)
                
            elif instance.stock == 0:
                notification_data = {
                    'id': int(f"{instance.id}{int(timezone.now().timestamp())}"),
                    'orderId': 0,
                    'type': 'new_order',
                    'title': 'Stok Habis',
                    'message': f'Produk "{instance.name}" sudah habis',
                    'timestamp': timezone.now().isoformat(),
                    'read': False,
                    'data': {
                        'productName': instance.name,
                        'stock': 0
                    }
                }
                
                send_seller_notification(instance.store.id, notification_data)
                
    except Exception as e:
        logger.error(f"Error sending stock notifications: {e}")

# Review signals will be added when review model is available
# @receiver(post_save, sender=Review)
# def review_created(sender, instance, created, **kwargs):
#     """Send notification when new review is created"""
#     try:
#         if created:
#             # Send notification to seller
#             seller_id = instance.product.store.id
#             
#             notification_data = {
#                 'id': int(f"{instance.id}{int(timezone.now().timestamp())}"),
#                 'orderId': 0,
#                 'type': 'review_received',
#                 'title': 'Review Baru',
#                 'message': f'Produk "{instance.product.name}" mendapat review {instance.rating} bintang',
#                 'timestamp': timezone.now().isoformat(),
#                 'read': False,
#                 'data': {
#                     'productName': instance.product.name,
#                     'rating': instance.rating,
#                     'customerName': instance.user.get_full_name() or instance.user.username
#                 }
#             }
#             
#             send_seller_notification(seller_id, notification_data)
#             logger.info(f"Sent review notification to seller {seller_id}")
#             
#     except Exception as e:
#         logger.error(f"Error sending review notification: {e}")

# Connect signals when module is imported
def connect_signals():
    """Ensure all signals are connected"""
    # Signals are automatically connected when this module is imported
    pass