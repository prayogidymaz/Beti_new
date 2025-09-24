# Example Secure API Implementation
# This file demonstrates how to use all the security features we've implemented

from rest_framework import status, permissions
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from django.contrib.auth import authenticate
from django.contrib.auth.models import User
from django.utils.decorators import method_decorator
from django.views.decorators.cache import cache_page
from django.views.decorators.vary import vary_on_headers
from django_ratelimit.decorators import ratelimit

from .versioned_views import VersionedAPIView, VersionedListAPIView, VersionedCreateAPIView
from .api_security import get_client_ip
from .security_utils import InputSanitizer, FileValidator, SQLInjectionPrevention
from .logging_config import SecurityLogger, PerformanceLogger, SecurityEventTypes
import time
import logging

logger = logging.getLogger('api_security')
security_logger = SecurityLogger()
performance_logger = PerformanceLogger()


class SecureUserProfileView(VersionedAPIView):
    """
    Example of a secure user profile API endpoint
    """
    permission_classes = [permissions.IsAuthenticated]
    
    def get_serializer_class_v1(self):
        """Serializer for API version 1"""
        from users.serializers import UserSerializer
        return UserSerializer
    
    def get_serializer_class_v2(self):
        """Enhanced serializer for API version 2"""
        from users.security_serializers import SecureUserUpdateSerializer
        return SecureUserUpdateSerializer
    
    @method_decorator(cache_page(60 * 5))  # Cache for 5 minutes
    @method_decorator(vary_on_headers('Authorization', 'Accept-Version'))
    def get(self, request, *args, **kwargs):
        """
        Get user profile with security logging
        """
        start_time = time.time()
        
        try:
            # Log data access
            security_logger.log_data_access(
                user=request.user,
                resource='user_profile',
                action='read',
                ip_address=get_client_ip(request),
                user_agent=request.META.get('HTTP_USER_AGENT')
            )
            
            # Get serializer based on API version
            serializer_class = self.get_serializer_class()
            serializer = serializer_class(request.user)
            
            # Log performance
            duration = (time.time() - start_time) * 1000
            performance_logger.log_api_performance(
                endpoint=request.path,
                method=request.method,
                duration=duration,
                status_code=200,
                user=request.user,
                ip_address=get_client_ip(request)
            )
            
            return self.get_success_response(
                data=serializer.data,
                message="Profile retrieved successfully"
            )
            
        except Exception as e:
            logger.error(f"Error retrieving user profile: {str(e)}", exc_info=True)
            return self.get_error_response(
                message="Failed to retrieve profile",
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
    
    @method_decorator(ratelimit(key='user', rate='10/m', method='POST'))
    def put(self, request, *args, **kwargs):
        """
        Update user profile with input sanitization and validation
        """
        start_time = time.time()
        
        try:
            # Perform security audit
            self.perform_security_audit(request)
            
            # Apply rate limiting
            if not self.check_rate_limit(request):
                return self.get_error_response(
                    message="Rate limit exceeded",
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS
                )
            
            # Sanitize input data
            sanitizer = InputSanitizer()
            sanitized_data = {}
            
            for key, value in request.data.items():
                if key in ['first_name', 'last_name']:
                    sanitized_data[key] = sanitizer.sanitize_text(value)
                elif key == 'email':
                    if sanitizer.validate_email(value):
                        sanitized_data[key] = value
                    else:
                        return self.get_error_response(
                            message="Invalid email format",
                            errors={'email': ['Invalid email format']}
                        )
                else:
                    sanitized_data[key] = value
            
            # Get serializer and validate
            serializer_class = self.get_serializer_class()
            serializer = serializer_class(request.user, data=sanitized_data, partial=True)
            
            if serializer.is_valid():
                serializer.save()
                
                # Log data modification
                security_logger.log_security_event(
                    event_type=SecurityEventTypes.DATA_MODIFICATION,
                    user=request.user,
                    ip_address=get_client_ip(request),
                    user_agent=request.META.get('HTTP_USER_AGENT'),
                    details={
                        'resource': 'user_profile',
                        'fields_modified': list(sanitized_data.keys())
                    }
                )
                
                # Log performance
                duration = (time.time() - start_time) * 1000
                performance_logger.log_api_performance(
                    endpoint=request.path,
                    method=request.method,
                    duration=duration,
                    status_code=200,
                    user=request.user,
                    ip_address=get_client_ip(request)
                )
                
                return self.get_success_response(
                    data=serializer.data,
                    message="Profile updated successfully"
                )
            else:
                return self.get_error_response(
                    message="Validation failed",
                    errors=serializer.errors
                )
                
        except Exception as e:
            logger.error(f"Error updating user profile: {str(e)}", exc_info=True)
            return self.get_error_response(
                message="Failed to update profile",
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


class SecureFileUploadView(VersionedAPIView):
    """
    Example of secure file upload endpoint
    """
    permission_classes = [permissions.IsAuthenticated]
    
    @method_decorator(ratelimit(key='user', rate='5/m', method='POST'))
    def post(self, request, *args, **kwargs):
        """
        Secure file upload with validation
        """
        start_time = time.time()
        
        try:
            # Perform security audit
            self.perform_security_audit(request)
            
            # Check if file is provided
            if 'file' not in request.FILES:
                return self.get_error_response(
                    message="No file provided",
                    errors={'file': ['This field is required']}
                )
            
            uploaded_file = request.FILES['file']
            
            # Validate file
            file_validator = FileValidator()
            
            # Check file size (5MB limit)
            if not file_validator.validate_file_size(uploaded_file, max_size_mb=5):
                return self.get_error_response(
                    message="File too large",
                    errors={'file': ['File size must be less than 5MB']}
                )
            
            # Check file extension
            allowed_extensions = ['jpg', 'jpeg', 'png', 'gif', 'pdf', 'doc', 'docx']
            if not file_validator.validate_file_extension(uploaded_file, allowed_extensions):
                return self.get_error_response(
                    message="Invalid file type",
                    errors={'file': [f'Allowed types: {", ".join(allowed_extensions)}']}
                )
            
            # Validate MIME type
            allowed_mime_types = [
                'image/jpeg', 'image/png', 'image/gif',
                'application/pdf', 'application/msword',
                'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
            ]
            if not file_validator.validate_mime_type(uploaded_file, allowed_mime_types):
                return self.get_error_response(
                    message="Invalid file format",
                    errors={'file': ['File format not supported']}
                )
            
            # Sanitize filename
            safe_filename = file_validator.sanitize_filename(uploaded_file.name)
            
            # Log file upload
            security_logger.log_security_event(
                event_type=SecurityEventTypes.FILE_UPLOAD,
                user=request.user,
                ip_address=get_client_ip(request),
                user_agent=request.META.get('HTTP_USER_AGENT'),
                details={
                    'filename': safe_filename,
                    'file_size': uploaded_file.size,
                    'content_type': uploaded_file.content_type
                }
            )
            
            # Here you would save the file to your storage
            # For this example, we'll just return success
            
            # Log performance
            duration = (time.time() - start_time) * 1000
            performance_logger.log_api_performance(
                endpoint=request.path,
                method=request.method,
                duration=duration,
                status_code=201,
                user=request.user,
                ip_address=get_client_ip(request)
            )
            
            return self.get_success_response(
                data={
                    'filename': safe_filename,
                    'size': uploaded_file.size,
                    'content_type': uploaded_file.content_type
                },
                message="File uploaded successfully",
                status_code=status.HTTP_201_CREATED
            )
            
        except Exception as e:
            logger.error(f"Error uploading file: {str(e)}", exc_info=True)
            return self.get_error_response(
                message="Failed to upload file",
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


@api_view(['POST'])
@permission_classes([permissions.AllowAny])
@ratelimit(key='ip', rate='5/m', method='POST')
def secure_login(request):
    """
    Secure login endpoint with comprehensive logging
    """
    start_time = time.time()
    client_ip = get_client_ip(request)
    user_agent = request.META.get('HTTP_USER_AGENT', '')
    
    try:
        # Check for SQL injection attempts
        sql_prevention = SQLInjectionPrevention()
        request_data = str(request.data)
        
        if sql_prevention.detect_sql_injection(request_data):
            security_logger.log_threat_detection(
                threat_type=SecurityEventTypes.SQL_INJECTION_ATTEMPT,
                ip_address=client_ip,
                user_agent=user_agent,
                details={'request_data': request_data[:200]},
                severity='critical'
            )
            return Response(
                {'error': 'Invalid request'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Sanitize input
        sanitizer = InputSanitizer()
        username_or_email = sanitizer.sanitize_text(request.data.get('username', ''))
        password = request.data.get('password', '')
        
        if not username_or_email or not password:
            return Response(
                {'error': 'Username and password are required'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Attempt authentication
        user = authenticate(username=username_or_email, password=password)
        
        if user is not None:
            if user.is_active:
                # Successful login
                security_logger.log_authentication_event(
                    event_type=SecurityEventTypes.LOGIN_SUCCESS,
                    user=user,
                    ip_address=client_ip,
                    user_agent=user_agent,
                    success=True
                )
                
                # Generate tokens (simplified - you'd use your JWT implementation)
                response_data = {
                    'user_id': user.id,
                    'username': user.username,
                    'message': 'Login successful'
                }
                
                # Log performance
                duration = (time.time() - start_time) * 1000
                performance_logger.log_api_performance(
                    endpoint=request.path,
                    method=request.method,
                    duration=duration,
                    status_code=200,
                    user=user,
                    ip_address=client_ip
                )
                
                return Response(response_data, status=status.HTTP_200_OK)
            else:
                # Account disabled
                security_logger.log_authentication_event(
                    event_type=SecurityEventTypes.LOGIN_FAILURE,
                    user=user,
                    ip_address=client_ip,
                    user_agent=user_agent,
                    success=False,
                    details={'reason': 'account_disabled'}
                )
                return Response(
                    {'error': 'Account is disabled'},
                    status=status.HTTP_401_UNAUTHORIZED
                )
        else:
            # Failed login
            security_logger.log_authentication_event(
                event_type=SecurityEventTypes.LOGIN_FAILURE,
                user=username_or_email,
                ip_address=client_ip,
                user_agent=user_agent,
                success=False,
                details={'reason': 'invalid_credentials'}
            )
            
            # Check for brute force attempts
            cache_key = f"login_attempts:{client_ip}"
            from django.core.cache import cache
            attempts = cache.get(cache_key, 0) + 1
            cache.set(cache_key, attempts, 300)  # 5 minutes
            
            if attempts >= 5:
                security_logger.log_threat_detection(
                    threat_type=SecurityEventTypes.BRUTE_FORCE_ATTACK,
                    ip_address=client_ip,
                    user_agent=user_agent,
                    details={'attempts': attempts},
                    severity='warning'
                )
            
            return Response(
                {'error': 'Invalid credentials'},
                status=status.HTTP_401_UNAUTHORIZED
            )
            
    except Exception as e:
        logger.error(f"Error in login endpoint: {str(e)}", exc_info=True)
        return Response(
            {'error': 'Internal server error'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
@cache_page(60 * 15)  # Cache for 15 minutes
def secure_dashboard_data(request):
    """
    Example of secure dashboard endpoint with caching and monitoring
    """
    start_time = time.time()
    
    try:
        # Log data access
        security_logger.log_data_access(
            user=request.user,
            resource='dashboard_data',
            action='read',
            ip_address=get_client_ip(request),
            user_agent=request.META.get('HTTP_USER_AGENT')
        )
        
        # Simulate data retrieval
        dashboard_data = {
            'user_stats': {
                'total_orders': 25,
                'pending_orders': 3,
                'completed_orders': 22
            },
            'recent_activity': [
                {'action': 'Order placed', 'timestamp': '2024-01-15T10:30:00Z'},
                {'action': 'Profile updated', 'timestamp': '2024-01-14T15:45:00Z'}
            ],
            'notifications': [
                {'message': 'New order received', 'type': 'info'},
                {'message': 'Payment confirmed', 'type': 'success'}
            ]
        }
        
        # Log performance
        duration = (time.time() - start_time) * 1000
        performance_logger.log_api_performance(
            endpoint=request.path,
            method=request.method,
            duration=duration,
            status_code=200,
            user=request.user,
            ip_address=get_client_ip(request)
        )
        
        return Response({
            'data': dashboard_data,
            'message': 'Dashboard data retrieved successfully',
            'version': getattr(request, 'version', 'v1'),
            'timestamp': time.time()
        })
        
    except Exception as e:
        logger.error(f"Error retrieving dashboard data: {str(e)}", exc_info=True)
        return Response(
            {'error': 'Failed to retrieve dashboard data'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )