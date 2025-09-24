from channels.routing import ProtocolTypeRouter, URLRouter
from channels.security.websocket import AllowedHostsOriginValidator
from django.core.asgi import get_asgi_application
from .jwt_middleware import JwtAuthMiddlewareStack
import realtime.routing
import notifications.routing

application = ProtocolTypeRouter({
    "http": get_asgi_application(),
    "websocket": JwtAuthMiddlewareStack(
        URLRouter(
            realtime.routing.websocket_urlpatterns +
            notifications.routing.websocket_urlpatterns
        )
    ),
})