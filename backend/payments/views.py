from rest_framework import viewsets, status
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny
from django.shortcuts import get_object_or_404
from django.views.decorators.csrf import csrf_exempt
from django.utils.decorators import method_decorator
from django.http import JsonResponse
from django.db import transaction
from django.utils import timezone
from django.utils.crypto import get_random_string
import json
import logging

from .models import Payment
from .serializers import PaymentSerializer, PaymentCreateSerializer
from .midtrans_service import MidtransService
from orders.models import Order
from orders.serializers import OrderSerializer

logger = logging.getLogger(__name__)

class PaymentViewSet(viewsets.ModelViewSet):
    queryset = Payment.objects.all()
    serializer_class = PaymentSerializer
    permission_classes = [AllowAny]  # Changed for development without auth
    
    def get_queryset(self):
        # For development - return all payments
        # In production, filter by user: Payment.objects.filter(order__user=self.request.user)
        return Payment.objects.all()
    
    @action(detail=False, methods=['post'], url_path='create-transaction')
    def create_transaction(self, request):
        """
        Create Midtrans transaction for an order
        """
        try:
            order_id = request.data.get('order_id')
            payment_method = request.data.get('payment_method', 'credit_card')
            
            if not order_id:
                return Response(
                    {'error': 'order_id is required'}, 
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            # Get order (for development - no user filter)
            # In production, add user filter: Order.objects.get(id=order_id, user=request.user)
            order = get_object_or_404(Order, id=order_id)
            
            # Check if order is in correct status
            if order.status != Order.Status.UNPAID:
                return Response(
                    {'error': 'Order is not in unpaid status'}, 
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            # Check if payment already exists
            existing_payment = Payment.objects.filter(order=order).first()
            if existing_payment and existing_payment.is_pending:
                # Use existing payment
                payment = existing_payment
            else:
                # Create new payment
                payment = Payment.objects.create(
                    order=order,
                    amount=order.total_price
                )
            
            # Skip Midtrans integration - use direct payment processing
            # Generate mock transaction data for successful payment
            import uuid
            mock_order_id = f"BETI-{order.id}-{uuid.uuid4().hex[:8].upper()}"
            mock_token = f"direct-payment-{uuid.uuid4().hex[:16]}"
            
            logger.info(f"Processing direct payment for order {order.id}: {mock_order_id}")
            
            # Update payment with direct payment data and mark as paid
            payment.midtrans_order_id = mock_order_id
            payment.transaction_status = 'settlement'
            payment.gateway_response = {
                'token': mock_token,
                'direct_payment': True,
                'transaction_status': 'settlement',
                'payment_type': 'direct_payment',
                'payment_method': payment_method
            }
            payment.save()
            
            # Update order status to paid
            order.status = Order.Status.PAID
            order.payment_ref = mock_order_id
            order.save()
            
            return Response({
                'success': True,
                'payment_id': payment.id,
                'message': 'Pembayaran berhasil! Order telah dibayar.',
                'order_id': mock_order_id,
                'direct_payment': True,
                'order_status': 'paid',
                'redirect_url': f'/payment/confirmation/{payment.id}'
            })
            
        except Exception as e:
            logger.error(f"Error creating payment transaction: {str(e)}")
            return Response(
                {'error': 'Failed to create payment transaction'}, 
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
    
    @action(detail=True, methods=['get'], url_path='invoice')
    def invoice(self, request, pk=None):
        """
        Generate invoice/receipt for a payment
        """
        payment = self.get_object()
        
        if not payment.is_paid:
            return Response(
                {'error': 'Payment is not completed yet'}, 
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Generate invoice data
        invoice_data = {
            'payment_id': payment.id,
            'invoice_number': f"INV-{payment.midtrans_order_id or payment.id}",
            'payment_date': payment.settlement_time or payment.created_at,
            'payment_method': payment.gateway_response.get('payment_method', 'Unknown') if payment.gateway_response else 'Unknown',
            'transaction_id': payment.transaction_id or payment.midtrans_order_id,
            'amount': payment.amount,
            'status': payment.transaction_status,
            'order_details': PaymentSerializer(payment).data.get('order_details'),
            'company_info': {
                'name': 'BETI - Electronics Store',
                'address': 'Jakarta, Indonesia',
                'phone': '+62-21-1234567',
                'email': 'info@beti.com'
            }
        }
        
        return Response(invoice_data)
    
    @action(detail=True, methods=['get'], url_path='status')
    def check_status(self, request, pk=None):
        """
        Check payment status from Midtrans
        """
        try:
            payment = self.get_object()
            
            if not payment.midtrans_order_id:
                return Response(
                    {'error': 'Payment has no Midtrans order ID'}, 
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            midtrans_service = MidtransService()
            status_result = midtrans_service.get_transaction_status(payment.midtrans_order_id)
            
            if not status_result['success']:
                return Response(
                    {'error': status_result['error']}, 
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            # Update payment status
            payment.update_from_notification(status_result['data'])
            
            serializer = self.get_serializer(payment)
            return Response(serializer.data)
            
        except Exception as e:
            logger.error(f"Error checking payment status: {str(e)}")
            return Response(
                {'error': 'Failed to check payment status'}, 
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


@csrf_exempt
@api_view(['POST'])
@permission_classes([AllowAny])
def midtrans_notification(request):
    """
    Handle Midtrans payment notification (webhook)
    """
    try:
        # Parse notification data
        notification_data = json.loads(request.body)
        
        logger.info(f"Received Midtrans notification: {notification_data}")
        
        # Verify notification
        midtrans_service = MidtransService()
        if not midtrans_service.verify_notification(notification_data):
            logger.warning("Invalid Midtrans notification received")
            return JsonResponse({'status': 'error', 'message': 'Invalid notification'}, status=400)
        
        # Get order_id from notification
        order_id = notification_data.get('order_id')
        if not order_id:
            return JsonResponse({'status': 'error', 'message': 'Missing order_id'}, status=400)
        
        # Find payment by midtrans_order_id
        try:
            payment = Payment.objects.get(midtrans_order_id=order_id)
        except Payment.DoesNotExist:
            logger.error(f"Payment not found for order_id: {order_id}")
            return JsonResponse({'status': 'error', 'message': 'Payment not found'}, status=404)
        
        # Update payment status
        payment.update_from_notification(notification_data)
        
        logger.info(f"Payment {payment.id} updated with status: {payment.transaction_status}")
        
        return JsonResponse({'status': 'success'})
        
    except json.JSONDecodeError:
        logger.error("Invalid JSON in Midtrans notification")
        return JsonResponse({'status': 'error', 'message': 'Invalid JSON'}, status=400)
    except Exception as e:
        logger.error(f"Error processing Midtrans notification: {str(e)}")
        return JsonResponse({'status': 'error', 'message': 'Internal server error'}, status=500)


@api_view(['POST'])
@permission_classes([AllowAny])  # Changed for development without auth
def cancel_payment(request):
    """
    Cancel payment transaction
    """
    try:
        payment_id = request.data.get('payment_id')
        
        if not payment_id:
            return Response(
                {'error': 'payment_id is required'}, 
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Get payment
        payment = get_object_or_404(Payment, id=payment_id, order__user=request.user)
        
        if not payment.is_pending:
            return Response(
                {'error': 'Payment cannot be cancelled'}, 
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Cancel in Midtrans
        if payment.midtrans_order_id:
            midtrans_service = MidtransService()
            cancel_result = midtrans_service.cancel_transaction(payment.midtrans_order_id)
            
            if cancel_result['success']:
                payment.transaction_status = 'cancel'
                payment.gateway_response = cancel_result['data']
                payment.save()
        
        return Response({'message': 'Payment cancelled successfully'})
        
    except Exception as e:
        logger.error(f"Error cancelling payment: {str(e)}")
        return Response(
            {'error': 'Failed to cancel payment'}, 
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@api_view(["POST"])
@permission_classes([AllowAny])
def create_manual_payment(request):
    """
    Endpoint manual untuk create payment transaction.
    Alur: FE kirim order_id -> order ditandai PAID -> invoice dummy terbit.
    Nanti gampang diganti untuk call API Midtrans/Xendit.
    """
    order_id = request.data.get("order_id")
    if not order_id:
        return Response({"detail": "order_id diperlukan"}, status=400)

    order = get_object_or_404(Order, id=order_id)

    # Helper function to derive status
    def _derive_status(order):
        return {
            'UNPAID': 'pending',
            'PAID': 'paid',
            'SHIPPED': 'shipped',
            'DELIVERED': 'delivered',
            'CANCELLED': 'cancelled'
        }.get(order.status, 'unknown')

    # kalau sudah bayar, balikin langsung
    if order.status == Order.Status.PAID:
        # Get existing payment for this order
        existing_payment = Payment.objects.filter(order=order).first()
        payment_id = existing_payment.id if existing_payment else None
        
        return Response({
            "success": True,
            "message": "Order sudah dibayar",
            "order_id": order.id,
            "payment_id": payment_id,
            "status": _derive_status(order),
            "direct_payment": True
        }, status=200)

    ref = request.data.get("ref") or f"manual-{get_random_string(8)}"

    with transaction.atomic():
        # Create or get payment record
        payment, created = Payment.objects.get_or_create(
            order=order,
            defaults={
                'amount': order.total_price,
                'transaction_status': 'settlement',
                'midtrans_order_id': f"MANUAL-{order.id}-{get_random_string(8)}",
                'gateway_response': {
                    'manual_payment': True,
                    'payment_ref': ref,
                    'transaction_status': 'settlement'
                }
            }
        )
        
        # Mark order as paid
        order.mark_paid(ref=ref)

        invoice = {
            "invoice_number": f"INV-{order.id}-{timezone.now().strftime('%Y%m%d%H%M%S')}",
            "order_id": order.id,
            "amount": float(order.total_price),
            "status": "issued",
            "paid_at": order.paid_at.isoformat() if order.paid_at else None,
            "payment_ref": order.payment_ref,
        }

    return Response({
        "success": True,
        "message": "Pembayaran manual sukses, invoice terbit",
        "payment_id": payment.id,
        "order_id": order.id,
        "direct_payment": True,
        "invoice": invoice,
        "order": OrderSerializer(order, context={'request': request}).data
    }, status=200)

