from django.urls import path
from . import views

app_name = 'stores'

urlpatterns = [
    # Store CRUD operations
    path('', views.StoreListCreateView.as_view(), name='store-list-create'),
    path('my/', views.my_store, name='my-store'),
    path('create/', views.create_store, name='create-store'),
    path('update/', views.update_my_store, name='update-my-store'),
    path('detail/', views.StoreDetailView.as_view(), name='store-detail'),
    
    # Public store access
    path('<slug:slug>/', views.store_by_slug, name='store-by-slug'),
]