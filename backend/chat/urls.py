from django.urls import path
from . import views

app_name = 'chat'

urlpatterns = [
    # Chat endpoints
    path('chats/', views.ChatListView.as_view(), name='chat-list'),
    path('chats/<int:pk>/', views.ChatDetailView.as_view(), name='chat-detail'),
    path('chats/create/', views.create_or_get_chat, name='chat-create'),
    
    # Message endpoints
    path('chats/<int:chat_id>/messages/', views.MessageListView.as_view(), name='message-list'),
    path('chats/<int:chat_id>/messages/send/', views.send_message, name='message-send'),
    path('chats/<int:chat_id>/messages/mark-read/', views.mark_messages_read, name='message-mark-read'),
]