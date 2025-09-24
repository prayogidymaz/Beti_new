# Comprehensive Logging Configuration for Security and API Monitoring
import os
from django.conf import settings

def get_logging_config():
    """
    Get comprehensive logging configuration for security and API monitoring
    """
    
    # Create logs directory if it doesn't exist
    log_dir = os.path.join(settings.BASE_DIR, 'logs')
    os.makedirs(log_dir, exist_ok=True)
    
    return {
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
            'json': {
                'format': '{"level": "{levelname}", "time": "{asctime}", "module": "{module}", "message": "{message}"}',
                'style': '{',
            },
            'security': {
                'format': 'SECURITY {levelname} {asctime} {module} - {message}',
                'style': '{',
            },
            'api': {
                'format': 'API {levelname} {asctime} {module} - {message}',
                'style': '{',
            },
        },
        'filters': {
            'require_debug_false': {
                '()': 'django.utils.log.RequireDebugFalse',
            },
            'require_debug_true': {
                '()': 'django.utils.log.RequireDebugTrue',
            },
        },
        'handlers': {
            'console': {
                'level': 'INFO',
                'filters': ['require_debug_true'],
                'class': 'logging.StreamHandler',
                'formatter': 'simple'
            },
            'file': {
                'level': 'INFO',
                'class': 'logging.handlers.RotatingFileHandler',
                'filename': os.path.join(log_dir, 'django.log'),
                'maxBytes': 1024*1024*15,  # 15MB
                'backupCount': 10,
                'formatter': 'verbose',
            },
            'security_file': {
                'level': 'WARNING',
                'class': 'logging.handlers.RotatingFileHandler',
                'filename': os.path.join(log_dir, 'security.log'),
                'maxBytes': 1024*1024*10,  # 10MB
                'backupCount': 20,
                'formatter': 'security',
            },
            'api_file': {
                'level': 'INFO',
                'class': 'logging.handlers.RotatingFileHandler',
                'filename': os.path.join(log_dir, 'api.log'),
                'maxBytes': 1024*1024*20,  # 20MB
                'backupCount': 15,
                'formatter': 'api',
            },
            'error_file': {
                'level': 'ERROR',
                'class': 'logging.handlers.RotatingFileHandler',
                'filename': os.path.join(log_dir, 'errors.log'),
                'maxBytes': 1024*1024*10,  # 10MB
                'backupCount': 10,
                'formatter': 'verbose',
            },
            'audit_file': {
                'level': 'INFO',
                'class': 'logging.handlers.RotatingFileHandler',
                'filename': os.path.join(log_dir, 'audit.log'),
                'maxBytes': 1024*1024*25,  # 25MB
                'backupCount': 30,
                'formatter': 'json',
            },
            'performance_file': {
                'level': 'INFO',
                'class': 'logging.handlers.RotatingFileHandler',
                'filename': os.path.join(log_dir, 'performance.log'),
                'maxBytes': 1024*1024*15,  # 15MB
                'backupCount': 10,
                'formatter': 'verbose',
            },
            'mail_admins': {
                'level': 'ERROR',
                'filters': ['require_debug_false'],
                'class': 'django.utils.log.AdminEmailHandler',
                'formatter': 'verbose',
            },
        },
        'loggers': {
            'django': {
                'handlers': ['console', 'file'],
                'level': 'INFO',
                'propagate': True,
            },
            'django.request': {
                'handlers': ['error_file', 'mail_admins'],
                'level': 'ERROR',
                'propagate': False,
            },
            'django.security': {
                'handlers': ['security_file', 'console'],
                'level': 'WARNING',
                'propagate': False,
            },
            'security_audit': {
                'handlers': ['security_file', 'audit_file', 'console'],
                'level': 'INFO',
                'propagate': False,
            },
            'api_versioning': {
                'handlers': ['api_file', 'console'],
                'level': 'INFO',
                'propagate': False,
            },
            'api_security': {
                'handlers': ['security_file', 'api_file', 'console'],
                'level': 'INFO',
                'propagate': False,
            },
            'performance': {
                'handlers': ['performance_file', 'console'],
                'level': 'INFO',
                'propagate': False,
            },
            'users': {
                'handlers': ['api_file', 'audit_file', 'console'],
                'level': 'INFO',
                'propagate': True,
            },
            'products': {
                'handlers': ['api_file', 'console'],
                'level': 'INFO',
                'propagate': True,
            },
            'stores': {
                'handlers': ['api_file', 'console'],
                'level': 'INFO',
                'propagate': True,
            },
            'orders': {
                'handlers': ['api_file', 'audit_file', 'console'],
                'level': 'INFO',
                'propagate': True,
            },
            'payments': {
                'handlers': ['api_file', 'audit_file', 'security_file', 'console'],
                'level': 'INFO',
                'propagate': True,
            },
            'jastip': {
                'handlers': ['api_file', 'console'],
                'level': 'INFO',
                'propagate': True,
            },
            'chat': {
                'handlers': ['api_file', 'console'],
                'level': 'INFO',
                'propagate': True,
            },
            'search': {
                'handlers': ['api_file', 'performance_file', 'console'],
                'level': 'INFO',
                'propagate': True,
            },
            'socialauth': {
                'handlers': ['api_file', 'security_file', 'console'],
                'level': 'INFO',
                'propagate': True,
            },
        },
        'root': {
            'level': 'INFO',
            'handlers': ['console', 'file'],
        },
    }


# Security Event Types for Structured Logging
class SecurityEventTypes:
    """
    Standardized security event types for consistent logging
    """
    
    # Authentication Events
    LOGIN_SUCCESS = 'login_success'
    LOGIN_FAILURE = 'login_failure'
    LOGOUT = 'logout'
    PASSWORD_CHANGE = 'password_change'
    PASSWORD_RESET = 'password_reset'
    ACCOUNT_LOCKED = 'account_locked'
    
    # Authorization Events
    ACCESS_GRANTED = 'access_granted'
    ACCESS_DENIED = 'access_denied'
    PERMISSION_ESCALATION = 'permission_escalation'
    
    # Security Threats
    SQL_INJECTION_ATTEMPT = 'sql_injection_attempt'
    XSS_ATTEMPT = 'xss_attempt'
    CSRF_ATTACK = 'csrf_attack'
    BRUTE_FORCE_ATTACK = 'brute_force_attack'
    RATE_LIMIT_EXCEEDED = 'rate_limit_exceeded'
    SUSPICIOUS_ACTIVITY = 'suspicious_activity'
    
    # Data Events
    DATA_ACCESS = 'data_access'
    DATA_MODIFICATION = 'data_modification'
    DATA_DELETION = 'data_deletion'
    DATA_EXPORT = 'data_export'
    
    # System Events
    SYSTEM_ERROR = 'system_error'
    CONFIGURATION_CHANGE = 'configuration_change'
    SERVICE_START = 'service_start'
    SERVICE_STOP = 'service_stop'
    
    # File Events
    FILE_UPLOAD = 'file_upload'
    FILE_DOWNLOAD = 'file_download'
    FILE_DELETION = 'file_deletion'
    MALICIOUS_FILE_DETECTED = 'malicious_file_detected'


class SecurityLogger:
    """
    Utility class for structured security logging
    """
    
    def __init__(self):
        self.logger = logging.getLogger('security_audit')
    
    def log_security_event(self, event_type, user=None, ip_address=None, 
                          user_agent=None, details=None, severity='info'):
        """
        Log a structured security event
        """
        import json
        from django.utils import timezone
        
        event_data = {
            'timestamp': timezone.now().isoformat(),
            'event_type': event_type,
            'user': str(user) if user else 'Anonymous',
            'ip_address': ip_address,
            'user_agent': user_agent,
            'details': details or {},
            'severity': severity
        }
        
        log_message = f"Security Event: {json.dumps(event_data)}"
        
        if severity == 'critical':
            self.logger.critical(log_message)
        elif severity == 'error':
            self.logger.error(log_message)
        elif severity == 'warning':
            self.logger.warning(log_message)
        else:
            self.logger.info(log_message)
    
    def log_authentication_event(self, event_type, user, ip_address, 
                                user_agent=None, success=True, details=None):
        """
        Log authentication-related events
        """
        severity = 'info' if success else 'warning'
        self.log_security_event(
            event_type=event_type,
            user=user,
            ip_address=ip_address,
            user_agent=user_agent,
            details=details,
            severity=severity
        )
    
    def log_threat_detection(self, threat_type, ip_address, user_agent=None, 
                           details=None, severity='warning'):
        """
        Log security threat detection
        """
        self.log_security_event(
            event_type=threat_type,
            ip_address=ip_address,
            user_agent=user_agent,
            details=details,
            severity=severity
        )
    
    def log_data_access(self, user, resource, action, ip_address, 
                       user_agent=None, details=None):
        """
        Log data access events
        """
        event_details = {
            'resource': resource,
            'action': action,
            **(details or {})
        }
        
        self.log_security_event(
            event_type=SecurityEventTypes.DATA_ACCESS,
            user=user,
            ip_address=ip_address,
            user_agent=user_agent,
            details=event_details,
            severity='info'
        )


# Performance Logger
class PerformanceLogger:
    """
    Utility class for performance monitoring and logging
    """
    
    def __init__(self):
        self.logger = logging.getLogger('performance')
    
    def log_slow_query(self, query, duration, user=None, endpoint=None):
        """
        Log slow database queries
        """
        import json
        from django.utils import timezone
        
        performance_data = {
            'timestamp': timezone.now().isoformat(),
            'type': 'slow_query',
            'query': str(query)[:500],  # Limit query length
            'duration_ms': duration,
            'user': str(user) if user else 'Anonymous',
            'endpoint': endpoint
        }
        
        self.logger.warning(f"Slow Query: {json.dumps(performance_data)}")
    
    def log_api_performance(self, endpoint, method, duration, status_code, 
                          user=None, ip_address=None):
        """
        Log API endpoint performance
        """
        import json
        from django.utils import timezone
        
        performance_data = {
            'timestamp': timezone.now().isoformat(),
            'type': 'api_performance',
            'endpoint': endpoint,
            'method': method,
            'duration_ms': duration,
            'status_code': status_code,
            'user': str(user) if user else 'Anonymous',
            'ip_address': ip_address
        }
        
        # Log as warning if request is slow
        if duration > 1000:  # More than 1 second
            self.logger.warning(f"Slow API Request: {json.dumps(performance_data)}")
        else:
            self.logger.info(f"API Request: {json.dumps(performance_data)}")