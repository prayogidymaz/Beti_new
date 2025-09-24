from rest_framework import generics, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from django.db.models import Q
from django.shortcuts import get_object_or_404
from .models import Chat, Message
from .serializers import ChatSerializer, ChatCreateSerializer, MessageSerializer
from products.models import Product


class ChatListView(generics.ListAPIView):
    """
    List all chats for the authenticated user
    """
    serializer_class = ChatSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        user = self.request.user
        role = self.request.query_params.get('role', None)
        
        if role == 'buyer':
            return Chat.objects.filter(
                buyer=user,
                is_active=True
            ).distinct()
        elif role == 'seller':
            return Chat.objects.filter(
                seller=user,
                is_active=True
            ).distinct()
        else:
            # Default: return all chats for the user
            return Chat.objects.filter(
                Q(buyer=user) | Q(seller=user),
                is_active=True
            ).distinct()


class ChatDetailView(generics.RetrieveAPIView):
    """
    Get specific chat details
    """
    serializer_class = ChatSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        user = self.request.user
        return Chat.objects.filter(
            Q(buyer=user) | Q(seller=user),
            is_active=True
        )


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def create_or_get_chat(request):
    """
    Create a new chat or get existing chat between buyer and seller for a product
    """
    print(f"Chat creation request from user {request.user.id}: {request.data}")
    
    seller_id = request.data.get('seller_id')
    product_id = request.data.get('product_id')
    
    if not seller_id:
        print("Error: seller_id is required")
        return Response(
            {'error': 'seller_id is required'}, 
            status=status.HTTP_400_BAD_REQUEST
        )
    
    buyer = request.user
    print(f"Buyer ID: {buyer.id}, Seller ID: {seller_id}")
    
    # Check if buyer is trying to chat with themselves
    if buyer.id == int(seller_id):
        print("Error: User trying to chat with themselves")
        return Response(
            {'error': 'Cannot create chat with yourself'}, 
            status=status.HTTP_400_BAD_REQUEST
        )
    
    # Try to find existing chat
    chat_filter = Q(buyer=buyer, seller_id=seller_id)
    if product_id:
        chat_filter &= Q(product_id=product_id)
    else:
        chat_filter &= Q(product__isnull=True)
    
    existing_chat = Chat.objects.filter(chat_filter).first()
    
    if existing_chat:
        print(f"Found existing chat: {existing_chat.id}")
        serializer = ChatSerializer(existing_chat, context={'request': request})
        return Response(serializer.data)
    
    # Create new chat
    data = {
        'buyer_id': buyer.id,
        'seller_id': seller_id,
        'product_id': product_id
    }
    
    print(f"Creating new chat with data: {data}")
    serializer = ChatCreateSerializer(data=data)
    if serializer.is_valid():
        chat = serializer.save()
        print(f"Chat created successfully: {chat.id}")
        response_serializer = ChatSerializer(chat, context={'request': request})
        return Response(response_serializer.data, status=status.HTTP_201_CREATED)
    
    print(f"Serializer validation errors: {serializer.errors}")
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class MessageListView(generics.ListAPIView):
    """
    List all messages in a chat
    """
    serializer_class = MessageSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        chat_id = self.kwargs['chat_id']
        user = self.request.user
        
        # Verify user is part of this chat
        chat = get_object_or_404(
            Chat, 
            id=chat_id, 
            is_active=True
        )
        
        if user not in [chat.buyer, chat.seller]:
            return Message.objects.none()
        
        # Mark messages as read for the current user
        Message.objects.filter(
            chat=chat,
            is_read=False
        ).exclude(sender=user).update(is_read=True)
        
        return Message.objects.filter(chat=chat).order_by('created_at')


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def send_message(request, chat_id):
    """
    Send a message in a chat
    """
    user = request.user
    
    # Verify user is part of this chat
    chat = get_object_or_404(
        Chat, 
        id=chat_id, 
        is_active=True
    )
    
    if user not in [chat.buyer, chat.seller]:
        return Response(
            {'error': 'You are not part of this chat'}, 
            status=status.HTTP_403_FORBIDDEN
        )
    
    data = request.data.copy()
    data['chat'] = chat_id
    data['sender_id'] = user.id
    
    serializer = MessageSerializer(data=data)
    if serializer.is_valid():
        message = serializer.save()
        return Response(
            MessageSerializer(message).data, 
            status=status.HTTP_201_CREATED
        )
    
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def mark_messages_read(request, chat_id):
    """
    Mark all messages in a chat as read for the current user
    """
    user = request.user
    
    # Verify user is part of this chat
    chat = get_object_or_404(
        Chat, 
        id=chat_id, 
        is_active=True
    )
    
    if user not in [chat.buyer, chat.seller]:
        return Response(
            {'error': 'You are not part of this chat'}, 
            status=status.HTTP_403_FORBIDDEN
        )
    
    # Mark messages as read (exclude messages sent by current user)
    updated_count = Message.objects.filter(
        chat=chat,
        is_read=False
    ).exclude(sender=user).update(is_read=True)
    
    return Response({
        'message': f'{updated_count} messages marked as read'
    })
