from django.db import models
from django.conf import settings
from products.models import Product


class Chat(models.Model):
    """
    Model untuk percakapan antara buyer dan seller
    """
    buyer = models.ForeignKey(
        settings.AUTH_USER_MODEL, 
        on_delete=models.CASCADE, 
        related_name='buyer_chats'
    )
    seller = models.ForeignKey(
        settings.AUTH_USER_MODEL, 
        on_delete=models.CASCADE, 
        related_name='seller_chats'
    )
    product = models.ForeignKey(
        Product, 
        on_delete=models.CASCADE, 
        related_name='chats',
        null=True, 
        blank=True
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    is_active = models.BooleanField(default=True)
    
    class Meta:
        unique_together = ['buyer', 'seller', 'product']
        ordering = ['-updated_at']
    
    def __str__(self):
        product_name = self.product.name if self.product else "General Chat"
        return f"Chat: {self.buyer.username} - {self.seller.username} ({product_name})"
    
    @property
    def last_message(self):
        return self.messages.first()
    
    @property
    def unread_count_for_buyer(self):
        return self.messages.filter(sender=self.seller, is_read=False).count()
    
    @property
    def unread_count_for_seller(self):
        return self.messages.filter(sender=self.buyer, is_read=False).count()


class Message(models.Model):
    """
    Model untuk pesan dalam percakapan
    """
    chat = models.ForeignKey(
        Chat, 
        on_delete=models.CASCADE, 
        related_name='messages'
    )
    sender = models.ForeignKey(
        settings.AUTH_USER_MODEL, 
        on_delete=models.CASCADE, 
        related_name='sent_messages'
    )
    content = models.TextField()
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        ordering = ['-created_at']
    
    def __str__(self):
        return f"Message from {self.sender.username}: {self.content[:50]}..."
    
    def save(self, *args, **kwargs):
        super().save(*args, **kwargs)
        # Update chat's updated_at when new message is sent
        self.chat.save()
