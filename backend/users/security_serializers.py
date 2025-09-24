from rest_framework import serializers
from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from beti_project.security_utils import InputSanitizer

User = get_user_model()

class SecureUserRegistrationSerializer(serializers.ModelSerializer):
    """
    Secure user registration serializer with enhanced validation
    """
    password = serializers.CharField(write_only=True, min_length=8)
    password_confirm = serializers.CharField(write_only=True)
    
    class Meta:
        model = User
        fields = ['username', 'email', 'password', 'password_confirm', 'first_name', 'last_name']
        extra_kwargs = {
            'password': {'write_only': True},
            'email': {'required': True},
        }
    
    def validate_username(self, value):
        """Validate and sanitize username"""
        return InputSanitizer.validate_username(value)
    
    def validate_email(self, value):
        """Validate and sanitize email"""
        validated_email = InputSanitizer.validate_email(value)
        
        # Check if email already exists
        if User.objects.filter(email=validated_email).exists():
            raise serializers.ValidationError("A user with this email already exists.")
        
        return validated_email
    
    def validate_first_name(self, value):
        """Sanitize first name"""
        if value:
            return InputSanitizer.sanitize_text(value)
        return value
    
    def validate_last_name(self, value):
        """Sanitize last name"""
        if value:
            return InputSanitizer.sanitize_text(value)
        return value
    
    def validate_password(self, value):
        """Validate password strength"""
        # Use our custom password strength validation
        InputSanitizer.validate_password_strength(value)
        
        # Also use Django's built-in password validation
        try:
            validate_password(value)
        except DjangoValidationError as e:
            raise serializers.ValidationError(list(e.messages))
        
        return value
    
    def validate(self, attrs):
        """Validate password confirmation"""
        password = attrs.get('password')
        password_confirm = attrs.get('password_confirm')
        
        if password != password_confirm:
            raise serializers.ValidationError({
                'password_confirm': 'Password confirmation does not match.'
            })
        
        # Remove password_confirm from validated data
        attrs.pop('password_confirm', None)
        
        return attrs
    
    def create(self, validated_data):
        """Create user with hashed password"""
        password = validated_data.pop('password')
        user = User.objects.create_user(**validated_data)
        user.set_password(password)
        user.save()
        return user

class SecureUserUpdateSerializer(serializers.ModelSerializer):
    """
    Secure user update serializer
    """
    
    class Meta:
        model = User
        fields = ['first_name', 'last_name', 'email']
    
    def validate_email(self, value):
        """Validate and sanitize email"""
        validated_email = InputSanitizer.validate_email(value)
        
        # Check if email already exists (excluding current user)
        user_id = self.instance.id if self.instance else None
        if User.objects.filter(email=validated_email).exclude(id=user_id).exists():
            raise serializers.ValidationError("A user with this email already exists.")
        
        return validated_email
    
    def validate_first_name(self, value):
        """Sanitize first name"""
        if value:
            return InputSanitizer.sanitize_text(value)
        return value
    
    def validate_last_name(self, value):
        """Sanitize last name"""
        if value:
            return InputSanitizer.sanitize_text(value)
        return value

class SecurePasswordChangeSerializer(serializers.Serializer):
    """
    Secure password change serializer
    """
    old_password = serializers.CharField(required=True)
    new_password = serializers.CharField(required=True, min_length=8)
    new_password_confirm = serializers.CharField(required=True)
    
    def validate_old_password(self, value):
        """Validate old password"""
        user = self.context['request'].user
        if not user.check_password(value):
            raise serializers.ValidationError("Old password is incorrect.")
        return value
    
    def validate_new_password(self, value):
        """Validate new password strength"""
        # Use our custom password strength validation
        InputSanitizer.validate_password_strength(value)
        
        # Also use Django's built-in password validation
        try:
            validate_password(value, user=self.context['request'].user)
        except DjangoValidationError as e:
            raise serializers.ValidationError(list(e.messages))
        
        return value
    
    def validate(self, attrs):
        """Validate password confirmation and ensure new password is different"""
        old_password = attrs.get('old_password')
        new_password = attrs.get('new_password')
        new_password_confirm = attrs.get('new_password_confirm')
        
        if new_password != new_password_confirm:
            raise serializers.ValidationError({
                'new_password_confirm': 'New password confirmation does not match.'
            })
        
        if old_password == new_password:
            raise serializers.ValidationError({
                'new_password': 'New password must be different from the old password.'
            })
        
        return attrs
    
    def save(self):
        """Change user password"""
        user = self.context['request'].user
        user.set_password(self.validated_data['new_password'])
        user.save()
        return user