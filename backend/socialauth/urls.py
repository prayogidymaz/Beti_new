from django.urls import path
from .views import GoogleLoginView, GoogleCallbackView

urlpatterns = [
    # POST /api/auth/google/  { id_token: string }
    path("auth/google/", GoogleLoginView.as_view(), name="auth-google"),
    # POST /api/auth/google/callback/  { code: string, redirect_uri: string }
    path("auth/google/callback/", GoogleCallbackView.as_view(), name="auth-google-callback"),
    # Facebook/Meta login removed per user request
]
