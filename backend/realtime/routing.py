# backend/realtime/routing.py
from django.urls import re_path
from . import consumers

websocket_urlpatterns = [
    # Comprehensive realtime sync (main endpoint for all pages)
    re_path(r'ws/realtime/$', consumers.RealtimeSyncConsumer.as_asgi()),
    
    # Seller notifications
    re_path(r'ws/seller/(?P<seller_id>\d+)/notifications/$', consumers.SellerNotificationConsumer.as_asgi()),
    
    # Order tracking (specific order)
    re_path(r'ws/order/(?P<order_id>\d+)/tracking/$', consumers.OrderTrackingConsumer.as_asgi()),
    
    # Buyer orders (all orders for a buyer)
    re_path(r'ws/buyer/(?P<buyer_id>\d+)/orders/$', consumers.BuyerOrderConsumer.as_asgi()),
    
    # Product stock updates
    re_path(r'ws/product/(?P<product_id>\d+)/stock/$', consumers.ProductStockConsumer.as_asgi()),
]