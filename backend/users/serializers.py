# users/serializers.py
from rest_framework import serializers
from django.contrib.auth import get_user_model
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from beti_project.security_utils import InputSanitizer

User = get_user_model()

class FlexTokenObtainPairSerializer(TokenObtainPairSerializer):
    """
    Menerima 'username' ATAU 'email' ATAU 'login' → otomatis dipetakan ke USERNAME_FIELD model.
    Cocok untuk model user yang pakai USERNAME_FIELD = 'username' atau 'email'.
    """
    def validate(self, attrs):
        from django.contrib.auth import authenticate
        
        expected = self.username_field  # 'username' atau 'email' sesuai model
        incoming = (
            self.initial_data.get(expected)
            or self.initial_data.get("username")
            or self.initial_data.get("email")
            or self.initial_data.get("login")
        )
        
        if incoming is not None:
            password = self.initial_data.get('password')
            
            # Sanitize input to prevent injection attacks
            incoming = InputSanitizer.sanitize_text(incoming)
            
            # Jika input adalah email, cari user berdasarkan email
            if '@' in incoming:
                try:
                    # Validate email format
                    validated_email = InputSanitizer.validate_email(incoming)
                    user = User.objects.get(email=validated_email)
                    attrs[expected] = user.username
                except (User.DoesNotExist, serializers.ValidationError):
                    attrs[expected] = incoming
            else:
                try:
                    # Validate username format
                    validated_username = InputSanitizer.validate_username(incoming)
                    attrs[expected] = validated_username
                except serializers.ValidationError:
                    attrs[expected] = incoming
                
        return super().validate(attrs)

    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        # optional extra claims ringan
        try:
            token["uid"] = user.pk
            token["uname"] = getattr(user, getattr(User, "USERNAME_FIELD", "username"), None)
        except Exception:
            pass
        return token

# Alias untuk kompatibilitas kode lama yang mungkin masih import MyTokenObtainPairSerializer
MyTokenObtainPairSerializer = FlexTokenObtainPairSerializer
