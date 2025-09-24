import midtransclient
from django.conf import settings
from django.utils import timezone
from decimal import Decimal
import uuid
import logging

logger = logging.getLogger(__name__)

class MidtransService:
    def __init__(self):
        # Initialize Midtrans Core API
        self.core_api = midtransclient.CoreApi(
            is_production=settings.MIDTRANS_IS_PRODUCTION,
            server_key=settings.MIDTRANS_SERVER_KEY,
            client_key=settings.MIDTRANS_CLIENT_KEY
        )
        
        # Initialize Midtrans Snap API
        self.snap = midtransclient.Snap(
            is_production=settings.MIDTRANS_IS_PRODUCTION,
            server_key=settings.MIDTRANS_SERVER_KEY,
            client_key=settings.MIDTRANS_CLIENT_KEY
        )
    
    def create_transaction(self, order, payment_method_code='credit_card'):
        """
        Create Midtrans transaction
        
        Args:
            order: Order instance
            payment_method_code: Payment method code
            
        Returns:
            dict: Transaction response from Midtrans
        """
        try:
            # Generate unique order ID
            order_id = f"BETI-{order.id}-{uuid.uuid4().hex[:8].upper()}"
            
            # Prepare customer details
            customer_details = {
                "first_name": order.user.first_name or "Customer",
                "last_name": order.user.last_name or "",
                "email": order.user.email,
                "phone": getattr(order.user, 'phone', '') or "+62812345678"
            }
            
            # Prepare item details
            item_details = []
            for item in order.items.all():
                item_details.append({
                    "id": str(item.product.id) if item.product else f"item-{item.id}",
                    "price": int(item.product_price),
                    "quantity": item.quantity,
                    "name": item.product_name[:50],  # Midtrans has character limit
                    "category": "product"
                })
            
            # Add shipping fee if exists
            if order.shipping_fee > 0:
                item_details.append({
                    "id": "shipping",
                    "price": order.shipping_fee,
                    "quantity": 1,
                    "name": "Biaya Pengiriman",
                    "category": "shipping"
                })
            
            # Add discount if exists
            if order.discount_amount > 0:
                item_details.append({
                    "id": "discount",
                    "price": -order.discount_amount,
                    "quantity": 1,
                    "name": "Diskon",
                    "category": "discount"
                })
            
            # Calculate gross amount
            gross_amount = int(order.total_price)
            
            # Prepare transaction details
            transaction_details = {
                "order_id": order_id,
                "gross_amount": gross_amount
            }
            
            # Prepare payment method specific settings
            enabled_payments = self._get_enabled_payments(payment_method_code)
            
            # Prepare transaction data
            transaction_data = {
                "transaction_details": transaction_details,
                "customer_details": customer_details,
                "item_details": item_details,
                "enabled_payments": enabled_payments,
                "callbacks": {
                    "finish": f"{settings.CORS_ALLOWED_ORIGINS[0]}/payment/finish?order_id={{order_id}}&status_code={{status_code}}&transaction_status={{transaction_status}}",
                    "error": f"{settings.CORS_ALLOWED_ORIGINS[0]}/payment/error?order_id={{order_id}}&status_code={{status_code}}&transaction_status={{transaction_status}}",
                    "pending": f"{settings.CORS_ALLOWED_ORIGINS[0]}/payment/pending?order_id={{order_id}}&status_code={{status_code}}&transaction_status={{transaction_status}}"
                }
            }
            
            # Create transaction
            response = self.snap.create_transaction(transaction_data)
            
            logger.info(f"Midtrans transaction created for order {order.id}: {order_id}")
            
            return {
                'success': True,
                'order_id': order_id,
                'token': response['token'],
                'redirect_url': response['redirect_url'],
                'response': response
            }
            
        except Exception as e:
            logger.error(f"Failed to create Midtrans transaction for order {order.id}: {str(e)}")
            return {
                'success': False,
                'error': str(e)
            }
    
    def _get_enabled_payments(self, payment_method_code):
        """
        Get enabled payment methods based on code
        """
        payment_methods = {
            # Credit Card methods
            'credit_card': ["credit_card"],
            'cc_mid': ["credit_card"],  # Midtrans Credit Card
            
            # Virtual Account methods
            'bank_transfer': ["bca_va", "bni_va", "bri_va", "permata_va", "other_va"],
            'virtual_account': ["bca_va", "bni_va", "bri_va", "permata_va"],
            'va_bca': ["bca_va"],
            'va_bni': ["bni_va"],
            'va_bri': ["bri_va"],
            
            # E-Wallet methods
            'e_wallet': ["gopay", "shopeepay"],
            'ew_ovo': ["gopay"],  # OVO uses GoPay gateway
            'ew_dana': ["shopeepay"],  # DANA uses ShopeePay gateway
            
            # Other methods
            'convenience_store': ["indomaret", "alfamart"],
            'qris': ["qris"]
        }
        
        return payment_methods.get(payment_method_code, ["credit_card", "bca_va", "bni_va", "gopay"])
    
    def get_transaction_status(self, order_id):
        """
        Get transaction status from Midtrans
        
        Args:
            order_id: Midtrans order ID
            
        Returns:
            dict: Transaction status response
        """
        try:
            response = self.core_api.transactions.status(order_id)
            return {
                'success': True,
                'data': response
            }
        except Exception as e:
            logger.error(f"Failed to get transaction status for {order_id}: {str(e)}")
            return {
                'success': False,
                'error': str(e)
            }
    
    def cancel_transaction(self, order_id):
        """
        Cancel transaction in Midtrans
        
        Args:
            order_id: Midtrans order ID
            
        Returns:
            dict: Cancel response
        """
        try:
            response = self.core_api.transactions.cancel(order_id)
            return {
                'success': True,
                'data': response
            }
        except Exception as e:
            logger.error(f"Failed to cancel transaction {order_id}: {str(e)}")
            return {
                'success': False,
                'error': str(e)
            }
    
    def verify_notification(self, notification_data):
        """
        Verify notification from Midtrans
        
        Args:
            notification_data: Notification data from Midtrans
            
        Returns:
            bool: True if notification is valid
        """
        try:
            # Get order_id from notification
            order_id = notification_data.get('order_id')
            if not order_id:
                return False
            
            # Get transaction status from Midtrans API
            status_response = self.get_transaction_status(order_id)
            
            if not status_response['success']:
                return False
            
            # Compare notification data with API response
            api_data = status_response['data']
            
            # Verify key fields
            verification_fields = ['order_id', 'transaction_status', 'gross_amount']
            for field in verification_fields:
                if str(notification_data.get(field)) != str(api_data.get(field)):
                    logger.warning(f"Notification verification failed for field {field}")
                    return False
            
            return True
            
        except Exception as e:
            logger.error(f"Failed to verify notification: {str(e)}")
            return False