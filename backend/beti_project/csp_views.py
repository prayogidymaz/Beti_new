# CSP Violation Report Views
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods
from django.utils.decorators import method_decorator
from django.views import View
import json
import logging
from datetime import datetime

# Setup logger for CSP violations
csp_logger = logging.getLogger('csp_violations')

@method_decorator(csrf_exempt, name='dispatch')
@method_decorator(require_http_methods(["POST"]), name='dispatch')
class CSPViolationReportView(View):
    """
    Handle CSP violation reports from the frontend
    """
    
    def post(self, request):
        try:
            # Parse the violation report
            violation_data = json.loads(request.body)
            
            # Extract client information
            client_ip = self.get_client_ip(request)
            user_agent = request.META.get('HTTP_USER_AGENT', 'Unknown')
            referer = request.META.get('HTTP_REFERER', 'Unknown')
            
            # Log the violation
            violation_info = {
                'timestamp': datetime.now().isoformat(),
                'client_ip': client_ip,
                'user_agent': user_agent,
                'referer': referer,
                'violation_data': violation_data
            }
            
            # Log to file
            csp_logger.warning(f"CSP Violation Report: {json.dumps(violation_info)}")
            
            # Check for suspicious patterns
            self.analyze_violation(violation_data, client_ip)
            
            return JsonResponse({
                'status': 'success',
                'message': 'Violation report received'
            })
            
        except json.JSONDecodeError:
            return JsonResponse({
                'status': 'error',
                'message': 'Invalid JSON data'
            }, status=400)
            
        except Exception as e:
            csp_logger.error(f"Error processing CSP violation report: {str(e)}")
            return JsonResponse({
                'status': 'error',
                'message': 'Internal server error'
            }, status=500)
    
    def get_client_ip(self, request):
        """
        Get the real client IP address
        """
        x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
        if x_forwarded_for:
            ip = x_forwarded_for.split(',')[0]
        else:
            ip = request.META.get('REMOTE_ADDR')
        return ip
    
    def analyze_violation(self, violation_data, client_ip):
        """
        Analyze CSP violation for potential security threats
        """
        try:
            # Check for common attack patterns
            blocked_uri = violation_data.get('blocked-uri', '')
            violated_directive = violation_data.get('violated-directive', '')
            
            # Suspicious patterns
            suspicious_patterns = [
                'javascript:',
                'data:',
                'eval',
                'inline',
                'unsafe-eval',
                'unsafe-inline'
            ]
            
            is_suspicious = any(pattern in blocked_uri.lower() or 
                              pattern in violated_directive.lower() 
                              for pattern in suspicious_patterns)
            
            if is_suspicious:
                security_logger = logging.getLogger('security')
                security_logger.warning(
                    f"Suspicious CSP violation detected from IP {client_ip}: "
                    f"blocked_uri={blocked_uri}, directive={violated_directive}"
                )
                
                # Could implement additional security measures here:
                # - Rate limiting for this IP
                # - Alert administrators
                # - Block IP temporarily
                
        except Exception as e:
            csp_logger.error(f"Error analyzing CSP violation: {str(e)}")


@csrf_exempt
@require_http_methods(["POST"])
def csp_violation_report(request):
    """
    Function-based view for CSP violation reports
    Alternative to the class-based view above
    """
    view = CSPViolationReportView()
    return view.post(request)