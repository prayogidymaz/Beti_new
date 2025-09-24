import time
import logging
from collections import defaultdict
from django.http import JsonResponse
from django.utils.deprecation import MiddlewareMixin
from django.core.cache import cache
from django.conf import settings
import os

logger = logging.getLogger(__name__)

class SecurityHeadersMiddleware(MiddlewareMixin):
    """
    Middleware to add security headers to all responses
    """
    def process_response(self, request, response):
        # Add security headers
        response['X-Content-Type-Options'] = 'nosniff'
        response['X-Frame-Options'] = getattr(settings, 'X_FRAME_OPTIONS', 'DENY')
        response['X-XSS-Protection'] = '1; mode=block'
        response['Referrer-Policy'] = 'strict-origin-when-cross-origin'
        
        # Add CSP header if not in debug mode
        if not settings.DEBUG:
            csp_policy = (
                "default-src 'self'; "
                "script-src 'self' 'unsafe-inline' https://apis.google.com; "
                "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; "
                "font-src 'self' https://fonts.gstatic.com; "
                "img-src 'self' data: https:; "
                "connect-src 'self';"
            )
            response['Content-Security-Policy'] = csp_policy
        
        return response

class RateLimitMiddleware(MiddlewareMixin):
    """
    Simple rate limiting middleware
    """
    def __init__(self, get_response):
        self.get_response = get_response
        self.rate_limit = int(os.environ.get('RATE_LIMIT_REQUESTS', '100'))
        self.rate_limit_window = int(os.environ.get('RATE_LIMIT_WINDOW', '3600'))  # 1 hour
        super().__init__(get_response)
    
    def process_request(self, request):
        # Skip rate limiting in debug mode
        if settings.DEBUG:
            return None
        
        # Get client IP
        client_ip = self.get_client_ip(request)
        
        # Create cache key
        cache_key = f'rate_limit_{client_ip}'
        
        # Get current request count
        current_requests = cache.get(cache_key, 0)
        
        if current_requests >= self.rate_limit:
            logger.warning(f'Rate limit exceeded for IP: {client_ip}')
            return JsonResponse({
                'error': 'Rate limit exceeded. Please try again later.',
                'detail': f'Maximum {self.rate_limit} requests per hour allowed.'
            }, status=429)
        
        # Increment request count
        cache.set(cache_key, current_requests + 1, self.rate_limit_window)
        
        return None
    
    def get_client_ip(self, request):
        """Get the client's IP address"""
        x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
        if x_forwarded_for:
            ip = x_forwarded_for.split(',')[0]
        else:
            ip = request.META.get('REMOTE_ADDR')
        return ip

class RequestLoggingMiddleware(MiddlewareMixin):
    """
    Middleware to log all requests for security monitoring
    """
    def process_request(self, request):
        # Log request details
        client_ip = self.get_client_ip(request)
        user_agent = request.META.get('HTTP_USER_AGENT', 'Unknown')
        
        logger.info(f'Request: {request.method} {request.path} from {client_ip} - {user_agent}')
        
        # Log suspicious patterns
        suspicious_patterns = [
            'admin', 'wp-admin', 'phpmyadmin', '.env', 'config',
            'backup', 'sql', 'database', 'passwd', 'shadow'
        ]
        
        path_lower = request.path.lower()
        for pattern in suspicious_patterns:
            if pattern in path_lower:
                logger.warning(f'Suspicious request detected: {request.method} {request.path} from {client_ip}')
                break
        
        return None
    
    def process_response(self, request, response):
        # Log response status for failed requests
        if response.status_code >= 400:
            client_ip = self.get_client_ip(request)
            logger.warning(f'Failed request: {request.method} {request.path} - Status: {response.status_code} from {client_ip}')
        
        return response
    
    def get_client_ip(self, request):
        """Get the client's IP address"""
        x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
        if x_forwarded_for:
            ip = x_forwarded_for.split(',')[0]
        else:
            ip = request.META.get('REMOTE_ADDR')
        return ip

class FileUploadSecurityMiddleware(MiddlewareMixin):
    """
    Middleware to validate file uploads for security
    """
    ALLOWED_EXTENSIONS = {
        'jpg', 'jpeg', 'png', 'gif', 'webp',  # Images
        'pdf', 'doc', 'docx', 'txt',  # Documents
    }
    
    DANGEROUS_EXTENSIONS = {
        'exe', 'bat', 'cmd', 'com', 'pif', 'scr', 'vbs', 'js',
        'jar', 'php', 'py', 'pl', 'sh', 'asp', 'aspx', 'jsp'
    }
    
    def process_request(self, request):
        if request.method == 'POST' and request.FILES:
            for file_field, uploaded_file in request.FILES.items():
                if not self.is_safe_file(uploaded_file):
                    logger.warning(f'Dangerous file upload attempt: {uploaded_file.name} from {self.get_client_ip(request)}')
                    return JsonResponse({
                        'error': 'File type not allowed',
                        'detail': f'File {uploaded_file.name} has a dangerous or unsupported extension.'
                    }, status=400)
        
        return None
    
    def is_safe_file(self, uploaded_file):
        """Check if uploaded file is safe"""
        if not uploaded_file.name:
            return False
        
        # Get file extension
        extension = uploaded_file.name.split('.')[-1].lower() if '.' in uploaded_file.name else ''
        
        # Check for dangerous extensions
        if extension in self.DANGEROUS_EXTENSIONS:
            return False
        
        # Check if extension is allowed
        if extension not in self.ALLOWED_EXTENSIONS:
            return False
        
        # Check file size (additional security)
        max_size = getattr(settings, 'FILE_UPLOAD_MAX_MEMORY_SIZE', 5242880)  # 5MB default
        if uploaded_file.size > max_size:
            return False
        
        return True
    
    def get_client_ip(self, request):
        """Get the client's IP address"""
        x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
        if x_forwarded_for:
            ip = x_forwarded_for.split(',')[0]
        else:
            ip = request.META.get('REMOTE_ADDR')
        return ip