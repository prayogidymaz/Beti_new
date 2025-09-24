# users/urls.py
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import UserViewSet, RegisterView, ProfileView, FlexTokenObtainPairView
from rest_framework_simplejwt.views import TokenRefreshView

router = DefaultRouter()
router.register(r'users', UserViewSet, basename='users')

urlpatterns = [
    path('', include(router.urls)),
    path('register/', RegisterView.as_view(), name='users-register'),
    path('profile/', ProfileView.as_view(), name='users-profile'),

    # JWT tokens moved to main urls.py to avoid duplication
    # Use /api/token/ and /api/token/refresh/ instead
]
