from django.urls import path
from .views import search_suggestions, popular_searches, get_search_filters

urlpatterns = [
    path('suggestions/', search_suggestions, name='search_suggestions'),
    path('popular/', popular_searches, name='popular_searches'),
    # path('analytics/', track_search_analytics, name='track_search_analytics'),  # Function not found
    path('filters/', get_search_filters, name='get_search_filters'),
]