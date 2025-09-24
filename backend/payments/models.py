from django.db import models
from django.utils import timezone
from orders.models import Order
import json

class Payment(models.Model):
    PAYMENT_STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('settlement', 'Settlement'),
        ('capture', 'Capture'),
        ('deny', 'Deny'),
        ('cancel', 'Cancel'),
        ('expire', 'Expire'),
        ('failure', 'Failure'),
        ('refund', 'Refund'),
        ('partial_refund', 'Partial Refund'),
        ('authorize', 'Authorize'),
    ]
    
    PAYMENT_TYPE_CHOICES = [
        ('credit_card', 'Credit Card'),
        ('bank_transfer', 'Bank Transfer'),
        ('echannel', 'E-Channel'),
        ('gopay', 'GoPay'),
        ('shopeepay', 'ShopeePay'),
        ('qris', 'QRIS'),
        ('cstore', 'Convenience Store'),
        ('akulaku', 'Akulaku'),
        ('bca_klikpay', 'BCA KlikPay'),
        ('bca_klikbca', 'BCA KlikBCA'),
        ('bri_epay', 'BRI E-Pay'),
        ('cimb_clicks', 'CIMB Clicks'),
        ('danamon_online', 'Danamon Online Banking'),
        ('indomaret', 'Indomaret'),
        ('alfamart', 'Alfamart'),
    ]
    
    order = models.OneToOneField(Order, on_delete=models.CASCADE, related_name='payment')
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    
    # Midtrans specific fields
    transaction_id = models.CharField(max_length=255, unique=True, null=True, blank=True)
    midtrans_order_id = models.CharField(max_length=255, unique=True, null=True, blank=True)
    payment_type = models.CharField(max_length=50, choices=PAYMENT_TYPE_CHOICES, null=True, blank=True)
    transaction_status = models.CharField(max_length=50, choices=PAYMENT_STATUS_CHOICES, default='pending')
    transaction_time = models.DateTimeField(null=True, blank=True)
    settlement_time = models.DateTimeField(null=True, blank=True)
    
    # Payment gateway response
    gateway_response = models.JSONField(default=dict, blank=True)
    
    # URLs
    redirect_url = models.URLField(max_length=500, null=True, blank=True)
    
    # Timestamps
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['transaction_id']),
            models.Index(fields=['midtrans_order_id']),
            models.Index(fields=['transaction_status']),
        ]

    def __str__(self):
        return f"Payment for Order #{self.order.id} - {self.transaction_status}"

    @property
    def is_paid(self):
        return self.transaction_status in ['settlement', 'capture']
    
    @property
    def is_pending(self):
        return self.transaction_status == 'pending'
    
    @property
    def is_failed(self):
        return self.transaction_status in ['deny', 'cancel', 'expire', 'failure']
    
    def update_from_notification(self, notification_data):
        """Update payment status from Midtrans notification"""
        self.transaction_status = notification_data.get('transaction_status', self.transaction_status)
        self.payment_type = notification_data.get('payment_type', self.payment_type)
        self.transaction_time = notification_data.get('transaction_time')
        self.settlement_time = notification_data.get('settlement_time')
        self.gateway_response = notification_data
        
        if self.is_paid and not self.order.paid_at:
            self.order.mark_paid(ref=self.transaction_id)
        
        self.save()
        return self
