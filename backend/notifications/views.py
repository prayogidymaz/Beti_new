from rest_framework import generics, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.response import Response
from django.shortcuts import get_object_or_404
from .models import Notification
from .serializers import NotificationSerializer, NotificationUpdateSerializer


class NotificationListView(generics.ListAPIView):
    """List all notifications for the authenticated user"""
    serializer_class = NotificationSerializer
    permission_classes = [AllowAny]  # Changed for development without auth
    
    def get_queryset(self):
        return Notification.objects.filter(user=self.request.user)


class NotificationDetailView(generics.RetrieveUpdateDestroyAPIView):
    """Retrieve, update, or delete a specific notification"""
    serializer_class = NotificationSerializer
    permission_classes = [AllowAny]  # Changed for development without auth
    
    def get_queryset(self):
        return Notification.objects.filter(user=self.request.user)
    
    def get_serializer_class(self):
        if self.request.method == 'PATCH':
            return NotificationUpdateSerializer
        return NotificationSerializer


@api_view(['POST'])
@permission_classes([AllowAny])  # Changed for development without auth
def mark_notification_as_read(request, notification_id):
    """Mark a specific notification as read"""
    notification = get_object_or_404(
        Notification, 
        id=notification_id, 
        user=request.user
    )
    
    notification.mark_as_read()
    serializer = NotificationSerializer(notification)
    return Response(serializer.data)


@api_view(['POST'])
@permission_classes([AllowAny])  # Changed for development without auth
def mark_all_notifications_as_read(request):
    """Mark all notifications as read for the authenticated user"""
    notifications = Notification.objects.filter(
        user=request.user, 
        is_read=False
    )
    
    count = 0
    for notification in notifications:
        notification.mark_as_read()
        count += 1
    
    return Response({
        'message': f'{count} notifications marked as read',
        'count': count
    })


@api_view(['GET'])
@permission_classes([AllowAny])  # Changed for development without auth
def notification_count(request):
    """Get unread notification count for the authenticated user"""
    unread_count = Notification.objects.filter(
        user=request.user, 
        is_read=False
    ).count()
    
    return Response({
        'unread_count': unread_count
    })
