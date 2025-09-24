# Security Middleware for API Monitoring and Protection
import json
import time
import logging
from django.utils.deprecation import MiddlewareMixin
from django.http import JsonResponse
from django.core.cache import cache
from django.conf import settings
from django.utils import timezone
from .api_security import get_client_ip
from .security_utils import SQLInjectionPrevention
import re
from urllib.parse import unquote

logger = logging.getLogger('security_audit')

class SecurityAuditMiddleware(MiddlewareMixin):
    """
    Middleware for comprehensive security auditing and monitoring
    """
    
    def __init__(self, get_response):
        self.get_response = get_response
        self.sql_prevention = SQLInjectionPrevention()
        
        # Suspicious patterns to detect
        self.suspicious_patterns = [
            r'<script[^>]*>.*?</script>',  # XSS attempts
            r'javascript:',  # JavaScript protocol
            r'on\w+\s*=',  # Event handlers
            r'eval\s*\(',  # eval() calls
            r'document\.cookie',  # Cookie access
            r'window\.location',  # Location manipulation
            r'\.\./',  # Directory traversal
            r'\\\.\.\\',  # Windows directory traversal
            r'/etc/passwd',  # Unix system files
            r'cmd\.exe',  # Windows commands
            r'powershell',  # PowerShell commands
        ]
        
        super().__init__(get_response)
    
    def process_request(self, request):
        """
        Process incoming request for security threats
        """
        # Record request start time
        request._security_start_time = time.time()
        
        # Get client information
        client_ip = get_client_ip(request)
        user_agent = request.META.get('HTTP_USER_AGENT', '')
        
        # Skip security analysis for OAuth endpoints to prevent false positives
        oauth_endpoints = ['/api/auth/google/', '/api/auth/facebook/', '/api/auth/apple/']
        if request.path in oauth_endpoints:
            logger.info(f"Skipping security analysis for OAuth endpoint: {request.path}")
            request._security_context = {
                'client_ip': client_ip,
                'user_agent': user_agent,
                'threats': [],
                'start_time': request._security_start_time
            }
            return None
        
        # Check for rate limiting violations
        if self._check_rate_limit_violation(client_ip, request):
            logger.warning(
                f"Rate limit violation detected from {client_ip} for {request.path}"
            )
            return JsonResponse(
                {'error': 'Rate limit exceeded', 'retry_after': 60},
                status=429
            )
        
        # Analyze request for suspicious patterns
        security_threats = self._analyze_request_security(request)
        if security_threats:
            self._log_security_threat(request, security_threats, client_ip)
            
            # Block highly suspicious requests
            if any(threat['severity'] == 'high' for threat in security_threats):
                logger.critical(
                    f"High severity security threat blocked from {client_ip}: {security_threats}"
                )
                return JsonResponse(
                    {'error': 'Request blocked for security reasons'},
                    status=403
                )
        
        # Store security context for response processing
        request._security_context = {
            'client_ip': client_ip,
            'user_agent': user_agent,
            'threats': security_threats,
            'start_time': request._security_start_time
        }
        
        return None
    
    def process_response(self, request, response):
        """
        Process response and log security audit information
        """
        if hasattr(request, '_security_context'):
            # Calculate request duration
            duration = time.time() - request._security_start_time
            
            # Log audit information
            self._log_audit_trail(request, response, duration)
            
            # Add security headers
            self._add_security_headers(response)
        
        return response
    
    def _check_rate_limit_violation(self, client_ip, request):
        """
        Check if client has exceeded rate limits
        """
        # Skip rate limiting for certain paths
        skip_paths = ['/admin/', '/static/', '/media/']
        if any(request.path.startswith(path) for path in skip_paths):
            return False
        
        # Get rate limit settings
        rate_limit_requests = getattr(settings, 'RATE_LIMIT_REQUESTS', 100)
        rate_limit_window = getattr(settings, 'RATE_LIMIT_WINDOW', 3600)  # 1 hour
        
        # Create cache key
        cache_key = f"rate_limit:{client_ip}"
        
        # Get current request count
        current_requests = cache.get(cache_key, 0)
        
        if current_requests >= rate_limit_requests:
            return True
        
        # Increment request count
        cache.set(cache_key, current_requests + 1, rate_limit_window)
        return False
    
    def _analyze_request_security(self, request):
        """
        Analyze request for security threats
        """
        threats = []
        
        # Analyze URL parameters
        query_string = request.META.get('QUERY_STRING', '')
        if query_string:
            decoded_query = unquote(query_string)
            url_threats = self._check_suspicious_patterns(decoded_query, 'URL parameters')
            threats.extend(url_threats)
        
        # Analyze POST data
        if request.method == 'POST' and hasattr(request, 'body'):
            try:
                if request.content_type == 'application/json':
                    body_data = json.loads(request.body.decode('utf-8'))
                    body_str = json.dumps(body_data)
                else:
                    body_str = request.body.decode('utf-8', errors='ignore')
                
                body_threats = self._check_suspicious_patterns(body_str, 'POST data')
                threats.extend(body_threats)
            except (json.JSONDecodeError, UnicodeDecodeError):
                # Log potential binary or malformed data
                threats.append({
                    'type': 'malformed_data',
                    'severity': 'medium',
                    'location': 'POST body',
                    'description': 'Malformed or binary data in request body'
                })
        
        # Check for SQL injection
        all_data = f"{query_string} {getattr(request, 'body', b'').decode('utf-8', errors='ignore')}"
        if self.sql_prevention.detect_sql_injection(all_data):
            threats.append({
                'type': 'sql_injection',
                'severity': 'high',
                'location': 'request_data',
                'description': 'Potential SQL injection attempt detected'
            })
        
        # Analyze headers
        suspicious_headers = ['X-Forwarded-For', 'X-Real-IP', 'User-Agent', 'Referer']
        for header in suspicious_headers:
            header_value = request.META.get(f'HTTP_{header.upper().replace("-", "_")}', '')
            if header_value:
                header_threats = self._check_suspicious_patterns(header_value, f'{header} header')
                threats.extend(header_threats)
        
        return threats
    
    def _check_suspicious_patterns(self, data, location):
        """
        Check data against suspicious patterns
        """
        threats = []
        
        for pattern in self.suspicious_patterns:
            matches = re.findall(pattern, data, re.IGNORECASE | re.DOTALL)
            if matches:
                severity = 'high' if any(p in pattern for p in ['script', 'eval', 'cmd']) else 'medium'
                threats.append({
                    'type': 'suspicious_pattern',
                    'severity': severity,
                    'location': location,
                    'pattern': pattern,
                    'matches': matches[:3],  # Limit to first 3 matches
                    'description': f'Suspicious pattern detected in {location}'
                })
        
        return threats
    
    def _log_security_threat(self, request, threats, client_ip):
        """
        Log security threats
        """
        user = getattr(request, 'user', None)
        user_info = str(user) if user and user.is_authenticated else 'Anonymous'
        
        threat_summary = {
            'client_ip': client_ip,
            'user': user_info,
            'path': request.path,
            'method': request.method,
            'user_agent': request.META.get('HTTP_USER_AGENT', ''),
            'threats': threats,
            'timestamp': timezone.now().isoformat()
        }
        
        logger.warning(
            f"Security threats detected: {json.dumps(threat_summary, indent=2)}"
        )
    
    def _log_audit_trail(self, request, response, duration):
        """
        Log comprehensive audit trail
        """
        context = request._security_context
        user = getattr(request, 'user', None)
        user_info = str(user) if user and user.is_authenticated else 'Anonymous'
        
        audit_data = {
            'timestamp': timezone.now().isoformat(),
            'client_ip': context['client_ip'],
            'user': user_info,
            'method': request.method,
            'path': request.path,
            'query_params': dict(request.GET),
            'status_code': response.status_code,
            'duration_ms': round(duration * 1000, 2),
            'user_agent': context['user_agent'],
            'content_type': request.content_type,
            'response_size': len(response.content) if hasattr(response, 'content') else 0,
            'threats_detected': len(context['threats']),
            'api_version': getattr(request, 'version', 'v1')
        }
        
        # Log different levels based on status code
        if response.status_code >= 500:
            logger.error(f"API Error: {json.dumps(audit_data)}")
        elif response.status_code >= 400:
            logger.warning(f"API Client Error: {json.dumps(audit_data)}")
        elif context['threats']:
            logger.warning(f"API Request with Threats: {json.dumps(audit_data)}")
        else:
            logger.info(f"API Request: {json.dumps(audit_data)}")
    
    def _add_security_headers(self, response):
        """
        Add security headers to response
        """
        # Add security headers if not already present
        security_headers = {
            'X-Content-Type-Options': 'nosniff',
            'X-Frame-Options': 'DENY',
            'X-XSS-Protection': '1; mode=block',
            'Referrer-Policy': 'strict-origin-when-cross-origin',
            'Permissions-Policy': 'geolocation=(), microphone=(), camera=()'
        }
        
        for header, value in security_headers.items():
            if header not in response:
                response[header] = value


class APISecurityHeadersMiddleware(MiddlewareMixin):
    """
    Middleware to add comprehensive security headers to API responses
    """
    
    def process_response(self, request, response):
        """
        Add security headers to all API responses
        """
        # Only apply to API endpoints
        if request.path.startswith('/api/'):
            # CORS headers (if not handled by django-cors-headers)
            if not response.get('Access-Control-Allow-Origin'):
                allowed_origins = getattr(settings, 'CORS_ALLOWED_ORIGINS', [])
                if allowed_origins:
                    origin = request.META.get('HTTP_ORIGIN')
                    if origin in allowed_origins:
                        response['Access-Control-Allow-Origin'] = origin
            
            # API-specific security headers
            response['X-API-Version'] = getattr(request, 'version', 'v1')
            response['X-Rate-Limit-Remaining'] = self._get_rate_limit_remaining(request)
            response['X-Request-ID'] = getattr(request, 'request_id', 'unknown')
            
            # Cache control for API responses
            if request.method == 'GET':
                response['Cache-Control'] = 'private, max-age=300'  # 5 minutes
            else:
                response['Cache-Control'] = 'no-cache, no-store, must-revalidate'
            
            # Content Security Policy for API responses
            response['Content-Security-Policy'] = "default-src 'none'; frame-ancestors 'none';"
        
        return response
    
    def _get_rate_limit_remaining(self, request):
        """
        Get remaining rate limit for the client
        """
        client_ip = get_client_ip(request)
        cache_key = f"rate_limit:{client_ip}"
        
        rate_limit_requests = getattr(settings, 'RATE_LIMIT_REQUESTS', 100)
        current_requests = cache.get(cache_key, 0)
        
        return max(0, rate_limit_requests - current_requests)


class RequestIDMiddleware(MiddlewareMixin):
    """
    Middleware to add unique request ID for tracking
    """
    
    def process_request(self, request):
        """
        Add unique request ID to each request
        """
        import uuid
        request.request_id = str(uuid.uuid4())
        return None
    
    def process_response(self, request, response):
        """
        Add request ID to response headers
        """
        if hasattr(request, 'request_id'):
            response['X-Request-ID'] = request.request_id
        return response