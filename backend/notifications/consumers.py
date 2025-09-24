import json
from channels.generic.websocket import AsyncWebsocketConsumer
from channels.db import database_sync_to_async
from django.contrib.auth.models import AnonymousUser
from .models import Notification
from .serializers import NotificationSerializer


class NotificationConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        # Get user from scope (set by JWT middleware)
        self.user = self.scope["user"]
        
        if self.user == AnonymousUser():
            # Reject connection for unauthenticated users
            await self.close()
            return
        
        # Create a unique group name for this user
        self.group_name = f"notifications_{self.user.id}"
        
        # Join the user's notification group
        await self.channel_layer.group_add(
            self.group_name,
            self.channel_name
        )
        
        await self.accept()
        
        # Send initial unread count
        unread_count = await self.get_unread_count()
        await self.send(text_data=json.dumps({
            'type': 'unread_count',
            'count': unread_count
        }))

    async def disconnect(self, close_code):
        if hasattr(self, 'group_name'):
            # Leave the notification group
            await self.channel_layer.group_discard(
                self.group_name,
                self.channel_name
            )

    async def receive(self, text_data):
        try:
            text_data_json = json.loads(text_data)
            message_type = text_data_json.get('type')
            
            if message_type == 'mark_read':
                notification_id = text_data_json.get('notification_id')
                if notification_id:
                    await self.mark_notification_read(notification_id)
            elif message_type == 'mark_all_read':
                await self.mark_all_notifications_read()
            elif message_type == 'get_notifications':
                await self.send_notifications()
                
        except json.JSONDecodeError:
            await self.send(text_data=json.dumps({
                'type': 'error',
                'message': 'Invalid JSON'
            }))

    # Receive message from room group
    async def notification_message(self, event):
        print(f"🔔 CONSUMER: Received notification_message event: {event}")
        # Send message to WebSocket
        await self.send(text_data=json.dumps(event['message']))
        print(f"🔔 CONSUMER: Sent message to WebSocket: {event['message']}")

    @database_sync_to_async
    def get_unread_count(self):
        return Notification.objects.filter(
            user=self.user, 
            is_read=False
        ).count()

    @database_sync_to_async
    def mark_notification_read(self, notification_id):
        try:
            notification = Notification.objects.get(
                id=notification_id, 
                user=self.user
            )
            notification.mark_as_read()
            return True
        except Notification.DoesNotExist:
            return False

    @database_sync_to_async
    def mark_all_notifications_read(self):
        notifications = Notification.objects.filter(
            user=self.user, 
            is_read=False
        )
        count = 0
        for notification in notifications:
            notification.mark_as_read()
            count += 1
        return count

    @database_sync_to_async
    def get_notifications(self):
        notifications = Notification.objects.filter(
            user=self.user
        ).order_by('-created_at')[:20]  # Get latest 20 notifications
        
        serializer = NotificationSerializer(notifications, many=True)
        return serializer.data

    async def send_notifications(self):
        notifications = await self.get_notifications()
        await self.send(text_data=json.dumps({
            'type': 'notifications_list',
            'notifications': notifications
        }))