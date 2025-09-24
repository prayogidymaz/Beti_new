from rest_framework import generics, status, permissions, serializers
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.shortcuts import get_object_or_404
from .models import Store
from .serializers import StoreSerializer, StoreCreateSerializer, StoreUpdateSerializer


class StoreListCreateView(generics.ListCreateAPIView):
    """List all stores or create a new store"""
    queryset = Store.objects.filter(is_active=True)
    permission_classes = [IsAuthenticated]
    
    def get_serializer_class(self):
        if self.request.method == 'POST':
            return StoreCreateSerializer
        return StoreSerializer
    
    def perform_create(self, serializer):
        # Check if user already has a store
        if Store.objects.filter(owner=self.request.user).exists():
            raise serializers.ValidationError("You already have a store.")
        serializer.save()


class StoreDetailView(generics.RetrieveUpdateDestroyAPIView):
    """Retrieve, update or delete a store"""
    queryset = Store.objects.all()
    permission_classes = [IsAuthenticated]
    
    def get_serializer_class(self):
        if self.request.method in ['PUT', 'PATCH']:
            return StoreUpdateSerializer
        return StoreSerializer
    
    def get_object(self):
        # Users can only access their own store
        return get_object_or_404(Store, owner=self.request.user)
    
    def perform_destroy(self, instance):
        # Soft delete - just mark as inactive
        instance.is_active = False
        instance.save()


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def my_store(request):
    """Get current user's store"""
    try:
        store = Store.objects.get(owner=request.user, is_active=True)
        serializer = StoreSerializer(store)
        return Response(serializer.data)
    except Store.DoesNotExist:
        return Response({'detail': 'You do not have a store yet.'}, status=status.HTTP_404_NOT_FOUND)


@api_view(['GET'])
def store_by_slug(request, slug):
    """Get store by slug (public endpoint)"""
    store = get_object_or_404(Store, slug=slug, is_active=True)
    serializer = StoreSerializer(store)
    return Response(serializer.data)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def create_store(request):
    """Create a new store for the current user"""
    # Check if user already has a store
    if Store.objects.filter(owner=request.user).exists():
        return Response({'detail': 'You already have a store.'}, status=status.HTTP_400_BAD_REQUEST)
    
    serializer = StoreCreateSerializer(data=request.data, context={'request': request})
    if serializer.is_valid():
        store = serializer.save()
        return Response(StoreSerializer(store).data, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['PUT', 'PATCH'])
@permission_classes([IsAuthenticated])
def update_my_store(request):
    """Update current user's store"""
    try:
        store = Store.objects.get(owner=request.user, is_active=True)
    except Store.DoesNotExist:
        return Response({'detail': 'You do not have a store.'}, status=status.HTTP_404_NOT_FOUND)
    
    serializer = StoreUpdateSerializer(store, data=request.data, partial=request.method == 'PATCH')
    if serializer.is_valid():
        serializer.save()
        return Response(StoreSerializer(store).data)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
