from rest_framework import generics, viewsets, permissions, status, serializers
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.serializers import ModelSerializer
from django.contrib.auth import get_user_model
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer, TokenRefreshSerializer

# Pakai serializer fleksibel (menerima username/email/login)
from .serializers import FlexTokenObtainPairSerializer

User = get_user_model()


# ===== JWT Login =====
class FlexTokenObtainPairView(TokenObtainPairView):
    """
    Endpoint login JWT yang menerima 'username' ATAU 'email' ATAU 'login'.
    """
    serializer_class = FlexTokenObtainPairSerializer
    
    def post(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        
        try:
            serializer.is_valid(raise_exception=True)
        except Exception:
            return Response(
                {'detail': 'Invalid credentials'}, 
                status=status.HTTP_401_UNAUTHORIZED
            )
        
        # Get the user from the validated data
        user = serializer.user
        
        # Return tokens along with user data
        return Response({
            'access_token': str(serializer.validated_data['access']),
            'refresh_token': str(serializer.validated_data['refresh']),
            'expires_in': 3600,  # 1 hour
            'user': {
                'id': user.id,
                'email': user.email,
                'username': user.username,
                'first_name': user.first_name,
                'last_name': user.last_name,
                'social_avatar_url': getattr(user, 'social_avatar_url', None),
                'is_customer': getattr(user, 'is_customer', True),
                'is_seller': getattr(user, 'is_seller', False),
            }
        }, status=status.HTTP_200_OK)


class FlexTokenRefreshView(TokenRefreshView):
    """
    Custom refresh token view that returns consistent access_token/refresh_token keys
    """
    serializer_class = TokenRefreshSerializer
    
    def post(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        
        try:
            serializer.is_valid(raise_exception=True)
        except Exception:
            return Response(
                {'detail': 'Invalid refresh token'}, 
                status=status.HTTP_401_UNAUTHORIZED
            )
        
        # Return tokens with consistent keys
        return Response({
            'access_token': str(serializer.validated_data['access']),
            'refresh_token': str(serializer.validated_data.get('refresh', request.data.get('refresh'))),
            'expires_in': 3600,  # 1 hour
        }, status=status.HTTP_200_OK)


# Back-compat: jika urls.py lama masih referensi MyTokenObtainPairView,
# biar tetap jalan tanpa ImportError.
class MyTokenObtainPairView(FlexTokenObtainPairView):
    pass


# ===== Serializers ringan untuk register/profile =====
class RegisterSerializer(ModelSerializer):
    class Meta:
        model = User
        fields = ["id", "username", "email", "password"]
        extra_kwargs = {"password": {"write_only": True}}

    def create(self, validated_data):
        return User.objects.create_user(**validated_data)


class ProfileSerializer(ModelSerializer):
    store = serializers.SerializerMethodField()
    
    class Meta:
        model = User
        fields = ["id", "username", "email", "store"]
    
    def get_store(self, obj):
        """Return store information if user has a store"""
        if hasattr(obj, 'store') and obj.store:
            return {
                'id': obj.store.id,
                'name': obj.store.name,
                'slug': obj.store.slug,
                'is_active': obj.store.is_active,
                'is_verified': obj.store.is_verified
            }
        return None


# ===== Views =====
class RegisterView(generics.CreateAPIView):
    """
    POST /api/users/register/
    Body: {username, email, password}
    """
    queryset = User.objects.all()
    permission_classes = [permissions.AllowAny]
    serializer_class = RegisterSerializer


class UserViewSet(viewsets.ModelViewSet):
    """
    /api/users/users/ (tergantung router) — atur permission sesuai kebutuhan.
    Disarankan batasi ke admin saja:
        permission_classes = [permissions.IsAdminUser]
    """
    queryset = User.objects.all()
    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]  # ganti ke IsAdminUser kalau ini untuk admin panel


class ProfileView(APIView):
    """
    GET  /api/users/profile/   -> data profil user login
    PUT  /api/users/profile/   -> update sebagian (username/email)
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        serializer = ProfileSerializer(request.user)
        return Response(serializer.data)

    def put(self, request):
        serializer = ProfileSerializer(request.user, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
