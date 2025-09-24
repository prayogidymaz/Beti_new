from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import PaymentViewSet, midtrans_notification, cancel_payment, create_manual_payment

router = DefaultRouter()
router.register(r'', PaymentViewSet, basename='payment')

urlpatterns = [
    path('', include(router.urls)),
    path('manual/create-transaction/', create_manual_payment, name='payments-create-transaction'),
    path('midtrans/notification/', midtrans_notification, name='midtrans_notification'),
    path('cancel/', cancel_payment, name='cancel_payment'),
]