from rest_framework import serializers
from django.contrib.auth import get_user_model
from .models import Chat, Message
from products.models import Product

User = get_user_model()

# Simple user serializer for chat
class ChatUserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'first_name', 'last_name']
        read_only_fields = ['id', 'username', 'email']


class MessageSerializer(serializers.ModelSerializer):
    sender = ChatUserSerializer(read_only=True)
    sender_id = serializers.IntegerField(write_only=True)
    
    class Meta:
        model = Message
        fields = [
            'id', 'chat', 'sender', 'sender_id', 'content', 
            'is_read', 'created_at'
        ]
        read_only_fields = ['id', 'created_at']
    
    def create(self, validated_data):
        sender_id = validated_data.pop('sender_id')
        sender = User.objects.get(id=sender_id)
        validated_data['sender'] = sender
        return super().create(validated_data)


class ProductSerializer(serializers.ModelSerializer):
    image = serializers.SerializerMethodField()
    
    class Meta:
        model = Product
        fields = ['id', 'name', 'price', 'description', 'image']
        read_only_fields = ['id']
    
    def get_image(self, obj):
        """Ambil URL gambar pertama untuk thumbnail."""
        try:
            qs = getattr(obj, "images", None)
            if not qs:
                return None
            first = qs.first()
            return first.image.url if first and getattr(first, "image", None) else None
        except Exception:
            return None


class ChatSerializer(serializers.ModelSerializer):
    buyer = ChatUserSerializer(read_only=True)
    seller = ChatUserSerializer(read_only=True)
    product = ProductSerializer(read_only=True)
    last_message = MessageSerializer(read_only=True)
    unread_count = serializers.SerializerMethodField()
    
    class Meta:
        model = Chat
        fields = [
            'id', 'buyer', 'seller', 'product', 'created_at', 
            'updated_at', 'is_active', 'last_message', 'unread_count'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']
    
    def get_unread_count(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            if request.user == obj.buyer:
                return obj.unread_count_for_buyer
            elif request.user == obj.seller:
                return obj.unread_count_for_seller
        return 0


class ChatCreateSerializer(serializers.ModelSerializer):
    buyer_id = serializers.IntegerField()
    seller_id = serializers.IntegerField()
    product_id = serializers.IntegerField(required=False, allow_null=True)
    
    class Meta:
        model = Chat
        fields = ['buyer_id', 'seller_id', 'product_id']
    
    def create(self, validated_data):
        buyer_id = validated_data.pop('buyer_id')
        seller_id = validated_data.pop('seller_id')
        product_id = validated_data.pop('product_id', None)
        
        buyer = User.objects.get(id=buyer_id)
        seller = User.objects.get(id=seller_id)
        
        validated_data['buyer'] = buyer
        validated_data['seller'] = seller
        
        if product_id:
            product = Product.objects.get(id=product_id)
            validated_data['product'] = product
        
        return super().create(validated_data)