from rest_framework import serializers
from .models import Store
from users.models import User
from beti_project.security_utils import InputSanitizer, FileValidator


class StoreSerializer(serializers.ModelSerializer):
    owner_username = serializers.CharField(source='owner.username', read_only=True)
    total_products = serializers.ReadOnlyField()
    average_rating = serializers.ReadOnlyField()
    
    class Meta:
        model = Store
        fields = [
            'id', 'name', 'slug', 'description', 'logo', 'banner',
            'address', 'phone', 'email', 'website', 'instagram', 'facebook',
            'is_active', 'is_verified', 'owner', 'owner_username',
            'total_products', 'average_rating', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'slug', 'owner', 'owner_username', 'is_verified', 'total_products', 'average_rating', 'created_at', 'updated_at']
    
    def create(self, validated_data):
        # Set owner to current user
        validated_data['owner'] = self.context['request'].user
        return super().create(validated_data)
    
    def validate_name(self, value):
        # Sanitize store name
        sanitized_name = InputSanitizer.sanitize_text(value)
        
        # Check if store name is unique for this user
        user = self.context['request'].user
        if Store.objects.filter(name=sanitized_name, owner=user).exists():
            raise serializers.ValidationError("You already have a store with this name.")
        return sanitized_name
    
    def validate_description(self, value):
        """Sanitize store description"""
        if value:
            return InputSanitizer.sanitize_html(value)
        return value
    
    def validate_address(self, value):
        """Sanitize store address"""
        if value:
            return InputSanitizer.sanitize_text(value)
        return value
    
    def validate_phone(self, value):
        """Validate and sanitize phone number"""
        if value:
            return InputSanitizer.validate_phone(value)
        return value


class StoreCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Store
        fields = ['name', 'description', 'address', 'phone', 'email', 'website', 'instagram', 'facebook']
    
    def create(self, validated_data):
        # Set owner to current user and mark as seller
        user = self.context['request'].user
        validated_data['owner'] = user
        
        # Create store
        store = super().create(validated_data)
        
        # Mark user as seller
        user.is_seller = True
        user.save()
        
        return store
    
    def validate_name(self, value):
        # Sanitize store name
        sanitized_name = InputSanitizer.sanitize_text(value)
        
        # Check if store name is unique globally
        if Store.objects.filter(name=sanitized_name).exists():
            raise serializers.ValidationError("A store with this name already exists.")
        return sanitized_name
    
    def validate_description(self, value):
        """Sanitize store description"""
        if value:
            return InputSanitizer.sanitize_html(value)
        return value
    
    def validate_address(self, value):
        """Sanitize store address"""
        if value:
            return InputSanitizer.sanitize_text(value)
        return value
    
    def validate_phone(self, value):
        """Validate and sanitize phone number"""
        if value:
            return InputSanitizer.validate_phone(value)
        return value


class StoreUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Store
        fields = ['name', 'description', 'logo', 'banner', 'address', 'phone', 'email', 'website', 'instagram', 'facebook']
    
    def validate_name(self, value):
        # Sanitize store name
        sanitized_name = InputSanitizer.sanitize_text(value)
        
        # Check if store name is unique (excluding current store)
        if Store.objects.filter(name=sanitized_name).exclude(id=self.instance.id).exists():
            raise serializers.ValidationError("A store with this name already exists.")
        return sanitized_name
    
    def validate_description(self, value):
        """Sanitize store description"""
        if value:
            return InputSanitizer.sanitize_html(value)
        return value
    
    def validate_address(self, value):
        """Sanitize store address"""
        if value:
            return InputSanitizer.sanitize_text(value)
        return value
    
    def validate_phone(self, value):
        """Validate and sanitize phone number"""
        if value:
            return InputSanitizer.validate_phone(value)
        return value