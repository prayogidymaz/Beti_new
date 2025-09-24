# backend/products/signals.py
from django.db.models.signals import post_save, post_delete
from django.dispatch import receiver
from django.core.cache import cache
from django.utils import timezone
from .models import Product, ProductReview
from realtime.utils import broadcast_product_event, RealtimeEventBuilder

@receiver(post_save, sender=Product)
def product_saved(sender, instance, created, **kwargs):
    """Handle product save events - cache invalidation and realtime broadcasting"""
    # Cache invalidation
    cache.delete('search_filters_data')
    try:
        cache_keys = cache.keys('search_suggestions_*')
        if cache_keys:
            cache.delete_many(cache_keys)
    except AttributeError:
        pass
    cache.clear()
    
    # Realtime broadcasting
    try:
        event_type = "product.created" if created else "product.updated"
        
        event_builder = RealtimeEventBuilder(event_type)
        
        product_data = {
            "id": instance.id,
            "name": instance.name,
            "price": str(instance.price),
            "stock": instance.stock,
            "seller_id": instance.seller_id,
            "store_id": instance.store_id if instance.store else None,
            "category_id": instance.category_id if instance.category else None,
            "is_active": instance.is_active,
            "highlights": instance.highlights,
            "condition": instance.condition,
            "created_at": instance.created_at.isoformat() if instance.created_at else None,
        }
        
        event_builder.with_data(product_data)
        
        if created:
            event_builder.with_metadata(
                action="create",
                description=f"New product '{instance.name}' created by seller {instance.seller_id}"
            )
        else:
            event_builder.with_metadata(
                action="update", 
                description=f"Product '{instance.name}' updated"
            )
        
        event = event_builder.build()
        
        # Broadcast to different groups
        broadcast_product_event("global", event)
        if instance.seller_id:
            broadcast_product_event(f"seller_{instance.seller_id}", event)
        if instance.store_id:
            broadcast_product_event(f"store_{instance.store_id}", event)
        if instance.category_id:
            broadcast_product_event(f"category_{instance.category_id}", event)
            
    except Exception as e:
        import logging
        logger = logging.getLogger(__name__)
        logger.error(f"Error broadcasting product save event: {str(e)}")


@receiver(post_delete, sender=Product)
def product_deleted(sender, instance, **kwargs):
    """Handle product delete events - cache invalidation and realtime broadcasting"""
    # Cache invalidation
    cache.delete('search_filters_data')
    try:
        cache_keys = cache.keys('search_suggestions_*')
        if cache_keys:
            cache.delete_many(cache_keys)
    except AttributeError:
        pass
    cache.clear()
    
    # Realtime broadcasting
    try:
        event_builder = RealtimeEventBuilder("product.deleted")
        
        product_data = {
            "id": instance.id,
            "name": instance.name,
            "seller_id": instance.seller_id,
            "store_id": instance.store_id if instance.store else None,
            "category_id": instance.category_id if instance.category else None,
        }
        
        event_builder.with_data(product_data)
        event_builder.with_metadata(
            action="delete",
            description=f"Product '{instance.name}' deleted"
        )
        
        event = event_builder.build()
        
        # Broadcast to different groups
        broadcast_product_event("global", event)
        if instance.seller_id:
            broadcast_product_event(f"seller_{instance.seller_id}", event)
        if instance.store_id:
            broadcast_product_event(f"store_{instance.store_id}", event)
        if instance.category_id:
            broadcast_product_event(f"category_{instance.category_id}", event)
            
    except Exception as e:
        import logging
        logger = logging.getLogger(__name__)
        logger.error(f"Error broadcasting product delete event: {str(e)}")

@receiver(post_save, sender=ProductReview)
@receiver(post_delete, sender=ProductReview)
def invalidate_review_cache(sender, **kwargs):
    """Invalidate cache when product review is created, updated, or deleted"""
    # Clear search filters cache (affects rating statistics)
    cache.delete('search_filters_data')
    
    # Clear product list cache
    cache.clear()