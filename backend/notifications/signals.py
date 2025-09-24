import json
from django.db.models.signals import post_save
from django.dispatch import receiver
from channels.layers import get_channel_layer
from asgiref.sync import async_to_sync
from .models import Notification
from .serializers import NotificationSerializer


@receiver(post_save, sender=Notification)
def notification_created(sender, instance, created, **kwargs):
    """Send real-time notification when a new notification is created"""
    print(f"🔔 SIGNAL FIRED: notification_created, created={created}, user_id={instance.user.id}")
    if created:
        channel_layer = get_channel_layer()
        group_name = f"notifications_{instance.user.id}"
        print(f"🔔 Sending to group: {group_name}")
        
        # Serialize the notification
        serializer = NotificationSerializer(instance)
        
        # Send to the user's notification group
        async_to_sync(channel_layer.group_send)(
            group_name,
            {
                'type': 'notification_message',
                'message': {
                    'type': 'new_notification',
                    'notification': serializer.data
                }
            }
        )
        
        # Also send updated unread count
        unread_count = Notification.objects.filter(
            user=instance.user, 
            is_read=False
        ).count()
        
        async_to_sync(channel_layer.group_send)(
            group_name,
            {
                'type': 'notification_message',
                'message': {
                    'type': 'unread_count',
                    'count': unread_count
                }
            }
        )