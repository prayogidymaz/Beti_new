# backend/beti_project/settings.py
import os
from datetime import timedelta
from pathlib import Path

# --- .env harus diload SEBELUM membaca os.environ ---
try:
    from dotenv import load_dotenv
    BASE_DIR = Path(__file__).resolve().parent.parent
    load_dotenv(BASE_DIR / ".env")  # membaca backend/.env
except Exception:
    BASE_DIR = Path(__file__).resolve().parent.parent

# Production Security Settings
SECRET_KEY = os.environ.get("SECRET_KEY")
if not SECRET_KEY:
    raise ValueError("SECRET_KEY environment variable is required")

DEBUG = os.environ.get("DEBUG", "False").lower() == "true"

# Allowed hosts from environment
ALLOWED_HOSTS = os.environ.get("ALLOWED_HOSTS", "localhost,127.0.0.1").split(",")

# ====== APPS ======
INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",

    # Third-party
    "rest_framework",
    "rest_framework_simplejwt",
    "corsheaders",
    # "django_ratelimit",  # Temporarily disabled
    "csp",
    "channels",  # WebSocket support
    
    # Django Allauth - temporarily restored
    "django.contrib.sites",
    "allauth",
    "allauth.account",
    "allauth.socialaccount",

    # Apps kamu
    "users",
    "products",
    "stores",
    "notifications",
    "jastip",
    "orders",
    "payments",
    "socialauth",   # endpoint Google OAuth kustom
    "chat",         # chat system
    "realtime",     # real-time notifications and tracking
]

# ====== REST FRAMEWORK ======
REST_FRAMEWORK = {
    # Temporarily disabled authentication for testing
    # "DEFAULT_AUTHENTICATION_CLASSES": [
    #     "rest_framework_simplejwt.authentication.JWTAuthentication",
    # ],
    "DEFAULT_PERMISSION_CLASSES": [
        "rest_framework.permissions.AllowAny",
    ],
    # "DEFAULT_VERSIONING_CLASS": "beti_project.versioning.CustomURLPathVersioning",
    # "DEFAULT_VERSION": "v1",
    # "ALLOWED_VERSIONS": ["v1", "v2"],
    # "VERSION_PARAM": "version",
    # "EXCEPTION_HANDLER": "beti_project.api_security.custom_exception_handler",
    # Temporarily disabled throttling for debugging
    # "DEFAULT_THROTTLE_CLASSES": [
    #     "rest_framework.throttling.AnonRateThrottle",
    #     "rest_framework.throttling.UserRateThrottle",
    # ],
    # "DEFAULT_THROTTLE_RATES": {
    #     "anon": os.environ.get("API_RATE_LIMIT_ANON", "100/hour"),
    #     "user": os.environ.get("API_RATE_LIMIT_USER", "1000/hour"),
    # },
    "DEFAULT_RENDERER_CLASSES": [
        "rest_framework.renderers.JSONRenderer",
    ],
    "DEFAULT_PAGINATION_CLASS": "rest_framework.pagination.PageNumberPagination",
    "PAGE_SIZE": int(os.environ.get("API_PAGE_SIZE", "20")),
}

# ====== SIMPLE JWT ======
SIMPLE_JWT = {
    "ACCESS_TOKEN_LIFETIME": timedelta(minutes=30),
    "REFRESH_TOKEN_LIFETIME": timedelta(days=7),
    "ROTATE_REFRESH_TOKENS": True,
    "BLACKLIST_AFTER_ROTATION": True,
    "UPDATE_LAST_LOGIN": False,
}

# Custom user model
AUTH_USER_MODEL = "users.User"

# ====== MIDDLEWARE (CORS harus paling atas sebelum CommonMiddleware) ======
MIDDLEWARE = [
    "corsheaders.middleware.CorsMiddleware",
    "django.middleware.security.SecurityMiddleware",
    # "beti_project.security_middleware.RequestIDMiddleware",  # Temporarily disabled for debugging
    # "beti_project.security_middleware.SecurityAuditMiddleware",  # Temporarily disabled for debugging
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "allauth.account.middleware.AccountMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
    # "csp.middleware.CSPMiddleware",  # Temporarily disabled for debugging
    # "beti_project.versioning.APIVersionMiddleware",  # Temporarily disabled for debugging
    # "beti_project.security_middleware.APISecurityHeadersMiddleware",  # Temporarily disabled for debugging
]

# ====== CORS / CSRF ======
CORS_ALLOW_CREDENTIALS = True
CORS_ALLOW_HEADERS = [
    "accept",
    "accept-language",
    "content-type",
    "authorization",
    "origin",
    "x-requested-with",
    "cache-control",
    "pragma",
]

CORS_ALLOW_METHODS = [
    "DELETE",
    "GET",
    "OPTIONS",
    "PATCH",
    "POST",
    "PUT",
]

# CORS Settings from environment
CORS_ALLOW_ALL_ORIGINS = True  # Temporarily enable for debugging
# if DEBUG:
#     CORS_ALLOW_ALL_ORIGINS = True
# else:
#     CORS_ALLOW_ALL_ORIGINS = False

# CORS_ALLOWED_ORIGINS = os.environ.get(
#     "CORS_ALLOWED_ORIGINS", 
#     "http://localhost:3000,http://127.0.0.1:3000,http://localhost:3001,http://127.0.0.1:3001"
# ).split(",")

CSRF_TRUSTED_ORIGINS = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:3001",
    "http://127.0.0.1:3001",
]

# ====== URL / TEMPLATES / WSGI ======
ROOT_URLCONF = "beti_project.urls"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]

WSGI_APPLICATION = "beti_project.wsgi.application"

# ====== DATABASE ======
DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.postgresql",
        "NAME": os.environ.get("POSTGRES_DB", "beti"),
        "USER": os.environ.get("POSTGRES_USER", "postgres"),
        "PASSWORD": os.environ.get("POSTGRES_PASSWORD", "admin123"),
        "HOST": os.environ.get("POSTGRES_HOST", "localhost"),
        "PORT": os.environ.get("POSTGRES_PORT", "5432"),
    }
}

# ====== PASSWORD VALIDATORS ======
AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator"},
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator"},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]

# ====== LOCALE / TIMEZONE ======
LANGUAGE_CODE = "id"
TIME_ZONE = "Asia/Pontianak"   # GMT+7
USE_I18N = True
USE_TZ = True

# Logging Configuration
from .logging_config import get_logging_config
LOGGING = get_logging_config()

# ====== STATIC & MEDIA ======
STATIC_URL = "static/"
STATIC_ROOT = BASE_DIR / "staticfiles"
MEDIA_URL = "/media/"
MEDIA_ROOT = BASE_DIR / "media"

DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

# ====== SECURITY SETTINGS ======
# Security Headers
SECURE_SSL_REDIRECT = os.environ.get("SECURE_SSL_REDIRECT", "False").lower() == "true"
SECURE_HSTS_SECONDS = int(os.environ.get("SECURE_HSTS_SECONDS", "31536000"))
SECURE_HSTS_INCLUDE_SUBDOMAINS = os.environ.get("SECURE_HSTS_INCLUDE_SUBDOMAINS", "True").lower() == "true"
SECURE_HSTS_PRELOAD = os.environ.get("SECURE_HSTS_PRELOAD", "True").lower() == "true"
SECURE_CONTENT_TYPE_NOSNIFF = os.environ.get("SECURE_CONTENT_TYPE_NOSNIFF", "True").lower() == "true"
SECURE_BROWSER_XSS_FILTER = os.environ.get("SECURE_BROWSER_XSS_FILTER", "True").lower() == "true"
X_FRAME_OPTIONS = os.environ.get("X_FRAME_OPTIONS", "DENY")

# Session Security
SESSION_COOKIE_SECURE = os.environ.get("SESSION_COOKIE_SECURE", "False").lower() == "true"
CSRF_COOKIE_SECURE = os.environ.get("CSRF_COOKIE_SECURE", "False").lower() == "true"
SESSION_COOKIE_HTTPONLY = os.environ.get("SESSION_COOKIE_HTTPONLY", "True").lower() == "true"
CSRF_COOKIE_HTTPONLY = os.environ.get("CSRF_COOKIE_HTTPONLY", "True").lower() == "true"
SESSION_COOKIE_SAMESITE = os.environ.get("SESSION_COOKIE_SAMESITE", "Lax")
CSRF_COOKIE_SAMESITE = os.environ.get("CSRF_COOKIE_SAMESITE", "Lax")

# File Upload Security
FILE_UPLOAD_MAX_MEMORY_SIZE = int(os.environ.get("FILE_UPLOAD_MAX_MEMORY_SIZE", "5242880"))  # 5MB
DATA_UPLOAD_MAX_MEMORY_SIZE = int(os.environ.get("DATA_UPLOAD_MAX_MEMORY_SIZE", "5242880"))  # 5MB
FILE_UPLOAD_PERMISSIONS = int(os.environ.get("FILE_UPLOAD_PERMISSIONS", "0o644"), 8)

# CSP (Content Security Policy) settings - New format
CONTENT_SECURITY_POLICY = {
    'DIRECTIVES': {
        'base-uri': ("'self'",),
        'block-all-mixed-content': not DEBUG,
        'connect-src': ("'self'", 'http://localhost:3001', 'http://127.0.0.1:3001', 'https://accounts.google.com'),
        'default-src': ("'self'",),
        'font-src': ("'self'", 'https://fonts.gstatic.com'),
        'form-action': ("'self'",),
        'frame-ancestors': ("'none'",),
        'frame-src': ('https://accounts.google.com',),
        'img-src': ("'self'", 'data:', 'https:', 'blob:'),
        'object-src': ("'none'",),
        'script-src': ("'self'", "'unsafe-inline'", 'https://apis.google.com', 'https://accounts.google.com'),
        'style-src': ("'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'),
        'upgrade-insecure-requests': not DEBUG,
    }
}

# ====== LOGGING CONFIGURATION ======
LOGGING = {
    'version': 1,
    'disable_existing_loggers': False,
    'formatters': {
        'verbose': {
            'format': '{levelname} {asctime} {module} {process:d} {thread:d} {message}',
            'style': '{',
        },
        'simple': {
            'format': '{levelname} {message}',
            'style': '{',
        },
    },
    'handlers': {
        'file': {
            'level': 'INFO',
            'class': 'logging.FileHandler',
            'filename': os.environ.get('LOG_FILE_PATH', 'logs/django.log'),
            'formatter': 'verbose',
        },
        'console': {
            'level': 'DEBUG',
            'class': 'logging.StreamHandler',
            'formatter': 'simple',
        },
    },
    'root': {
        'handlers': ['console', 'file'],
        'level': os.environ.get('LOG_LEVEL', 'INFO'),
    },
    'loggers': {
        'django': {
            'handlers': ['console', 'file'],
            'level': 'INFO',
            'propagate': False,
        },
        'django.request': {
            'handlers': ['console', 'file'],
            'level': 'INFO',
            'propagate': False,
        },
        'django.server': {
            'handlers': ['console', 'file'],
            'level': 'INFO',
            'propagate': False,
        },
        'django.security': {
            'handlers': ['console', 'file'],
            'level': 'WARNING',
            'propagate': False,
        },
    },
}

# ====== EMAIL CONFIGURATION ======
EMAIL_BACKEND = os.environ.get('EMAIL_BACKEND', 'django.core.mail.backends.console.EmailBackend')
EMAIL_HOST = os.environ.get('EMAIL_HOST', '')
EMAIL_PORT = int(os.environ.get('EMAIL_PORT', '587'))
EMAIL_USE_TLS = os.environ.get('EMAIL_USE_TLS', 'True').lower() == 'true'
EMAIL_HOST_USER = os.environ.get('EMAIL_HOST_USER', '')
EMAIL_HOST_PASSWORD = os.environ.get('EMAIL_HOST_PASSWORD', '')
DEFAULT_FROM_EMAIL = os.environ.get('DEFAULT_FROM_EMAIL', 'noreply@yourdomain.com')

# ====== API VERSIONING CONFIGURATION ======
DEPRECATED_API_VERSIONS = []
API_VERSION_HEADER = 'X-API-Version'

# ====== SECURITY AUDIT CONFIGURATION ======
SECURITY_AUDIT_LOG_LEVEL = 'WARNING'
SECURITY_AUDIT_LOG_FILE = os.path.join(BASE_DIR, 'logs', 'security_audit.log')

# ====== API SECURITY CONFIGURATION ======
API_SECURITY_ENABLED = False  # Temporarily disabled for debugging
API_REQUEST_LOGGING_ENABLED = False  # Temporarily disabled for debugging
API_RATE_LIMITING_ENABLED = False

# ====== OAUTH ENV (dibaca dari backend/.env) ======
GOOGLE_OAUTH_CLIENT_ID = os.environ.get("GOOGLE_OAUTH_CLIENT_ID", "")
GOOGLE_OAUTH_CLIENT_SECRET = os.environ.get("GOOGLE_OAUTH_CLIENT_SECRET", "")

# ====== MIDTRANS CONFIGURATION ======
MIDTRANS_SERVER_KEY = os.environ.get("MIDTRANS_SERVER_KEY", "")
MIDTRANS_CLIENT_KEY = os.environ.get("MIDTRANS_CLIENT_KEY", "")
MIDTRANS_IS_PRODUCTION = os.environ.get("MIDTRANS_IS_PRODUCTION", "False").lower() == "true"
MIDTRANS_IS_SANITIZED = os.environ.get("MIDTRANS_IS_SANITIZED", "True").lower() == "true"
MIDTRANS_IS_3DS = os.environ.get("MIDTRANS_IS_3DS", "True").lower() == "true"

# ====== DJANGO ALLAUTH CONFIGURATION - MINIMAL ======
SITE_ID = 1

# Minimal allauth settings
ACCOUNT_EMAIL_VERIFICATION = 'none'
SOCIALACCOUNT_AUTO_SIGNUP = False

# Cache configuration (for rate limiting)
CACHES = {
    'default': {
        'BACKEND': 'django.core.cache.backends.filebased.FileBasedCache',
        'LOCATION': BASE_DIR / 'cache',
    }
}

# Social providers configuration - REMOVED
# Facebook/Meta configuration removed per user request

# ====== CHANNELS & WEBSOCKET CONFIGURATION ======
ASGI_APPLICATION = 'beti_project.asgi.application'

# Channel layers configuration
# Using InMemoryChannelLayer for development (no Redis required)
CHANNEL_LAYERS = {
    'default': {
        'BACKEND': 'channels.layers.InMemoryChannelLayer',
    },
}

# Redis configuration for production
# CHANNEL_LAYERS = {
#     'default': {
#         'BACKEND': 'channels_redis.core.RedisChannelLayer',
#         'CONFIG': {
#             "hosts": [('127.0.0.1', 6379)],
#         },
#     },
# }

# WebSocket configuration
WS_ALLOWED_ORIGINS = [
    'http://localhost:3000',
    'http://127.0.0.1:3000',
    'ws://localhost:3000',
    'ws://127.0.0.1:3000',
]

# Real-time features configuration
REALTIME_NOTIFICATIONS_ENABLED = True
REALTIME_ORDER_TRACKING_ENABLED = True
REALTIME_STOCK_UPDATES_ENABLED = True
