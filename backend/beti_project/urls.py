from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import path, include
from rest_framework_simplejwt.views import TokenObtainPairView
from users.views import FlexTokenRefreshView
from .csp_views import CSPViolationReportView

urlpatterns = [
    path("admin/", admin.site.urls),

    # Prefix API sekali; subpath diserahkan ke masing-masing app
    path("api/users/", include("users.urls")),
    path("api/products/", include("products.urls")),
    path("api/stores/", include("stores.urls")),
    path("api/orders/", include("orders.urls")),
    path("api/jastip/", include("jastip.urls")),
    path("api/payments/", include("payments.urls")),
    path("api/chat/", include("chat.urls")),
    path("api/notifications/", include("notifications.urls")),
    path("api/search/", include("products.search_urls")),
    path("api/", include("socialauth.urls")),

    # JWT Token (tetap di sini supaya login frontend tetap bisa)
    path("api/token/", TokenObtainPairView.as_view(), name="token_obtain_pair"),
    path("api/token/refresh/", FlexTokenRefreshView.as_view(), name="token_refresh"),
    
    # Security endpoints
    path("api/csp-violation-report/", CSPViolationReportView.as_view(), name="csp_violation_report"),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
