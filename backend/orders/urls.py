from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    CartView, CartItemsView, CartItemDetailView,
    OrderViewSet, OrderItemViewSet, OrderCheckoutView,
    OrderStatusView, OrderTrackingUpdateView, payment_webhook,
    SellerOrderViewSet, SellerOrderItemViewSet,
    OrderDeliveredView, OrdersNeedingReviewView,
)
from .views_master import ShippingMethodList, PaymentMethodList, CouponValidateView

router = DefaultRouter()
router.register(r'', OrderViewSet, basename='orders')
router.register(r'items', OrderItemViewSet, basename='orderitems')
router.register(r'seller/orders', SellerOrderViewSet, basename='seller-orders')
router.register(r'seller/order-items', SellerOrderItemViewSet, basename='seller-orderitems')

urlpatterns = [
    # Keranjang
    path('cart/', CartView.as_view(), name='orders-cart'),
    path('cart/items/', CartItemsView.as_view(), name='orders-cart-items'),
    path('cart/items/<int:item_id>/', CartItemDetailView.as_view(), name='orders-cart-item'),

    # Checkout + status
    path('checkout/', OrderCheckoutView.as_view(), name='orders-checkout'),
    path('<int:order_id>/status/', OrderStatusView.as_view(), name='orders-status'),
    path('<int:order_id>/tracking/', OrderTrackingUpdateView.as_view(), name='orders-tracking'),
    path('<int:order_id>/delivered/', OrderDeliveredView.as_view(), name='orders-delivered'),
    path('needing-review/', OrdersNeedingReviewView.as_view(), name='orders-needing-review'),
    path('payments/webhook/', payment_webhook, name='payment-webhook'),

    # Masters (Tahap 2)
    path('masters/shipping-methods/', ShippingMethodList.as_view(), name='orders-shipping-methods'),
    path('masters/payment-methods/', PaymentMethodList.as_view(), name='orders-payment-methods'),
    path('coupons/validate/', CouponValidateView.as_view(), name='orders-coupons-validate'),

    # read-only router
    path('', include(router.urls)),
]
