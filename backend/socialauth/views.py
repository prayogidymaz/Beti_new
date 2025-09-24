from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.permissions import AllowAny
from rest_framework_simplejwt.tokens import RefreshToken
from django.contrib.auth import get_user_model
from google.auth.transport import requests
from google.oauth2 import id_token
from django.conf import settings
from django.views.decorators.csrf import csrf_exempt
from django.utils.decorators import method_decorator
import logging
import requests as http_requests
import json

User = get_user_model()
logger = logging.getLogger(__name__)

@method_decorator(csrf_exempt, name='dispatch')
class GoogleLoginView(APIView):
    permission_classes = [AllowAny]
    def post(self, request):
        try:
            token = request.data.get('id_token')
            logger.info(f"Google login attempt - token received: {bool(token)}")
            logger.info(f"Google Client ID configured: {bool(settings.GOOGLE_OAUTH_CLIENT_ID)}")
            
            if not token:
                logger.warning("Google login failed: No ID token provided")
                return Response(
                    {'error': 'ID token is required'}, 
                    status=status.HTTP_400_BAD_REQUEST
                )

            # Verify the token
            logger.info("Attempting to verify Google token...")
            idinfo = id_token.verify_oauth2_token(
                token, requests.Request(), settings.GOOGLE_OAUTH_CLIENT_ID
            )
            logger.info(f"Token verification successful - email: {idinfo.get('email')}")

            if idinfo['iss'] not in ['accounts.google.com', 'https://accounts.google.com']:
                return Response(
                    {'error': 'Invalid token issuer'}, 
                    status=status.HTTP_400_BAD_REQUEST
                )

            email = idinfo.get('email')
            name = idinfo.get('name', '')
            picture = idinfo.get('picture', '')

            if not email:
                return Response(
                    {'error': 'Email not provided by Google'}, 
                    status=status.HTTP_400_BAD_REQUEST
                )

            # Get or create user
            user, created = User.objects.get_or_create(
                email=email,
                defaults={
                    'username': email,
                    'first_name': name.split(' ')[0] if name else '',
                    'last_name': ' '.join(name.split(' ')[1:]) if len(name.split(' ')) > 1 else '',
                    'social_avatar_url': picture,
                }
            )

            if not created and picture:
                user.social_avatar_url = picture
                user.save()

            # Generate JWT tokens
            refresh = RefreshToken.for_user(user)
            access_token = refresh.access_token

            return Response({
                'access_token': str(access_token),
                'refresh_token': str(refresh),
                'expires_in': 3600,  # 1 hour
                'user': {
                    'id': user.id,
                    'email': user.email,
                    'username': user.username,
                    'first_name': user.first_name,
                    'last_name': user.last_name,
                    'social_avatar_url': user.social_avatar_url,
                    'is_customer': user.is_customer,
                    'is_seller': user.is_seller,
                }
            }, status=status.HTTP_200_OK)

        except ValueError as e:
            logger.error(f"Google token verification failed (ValueError): {e}")
            logger.error(f"Token that failed: {token[:50] if token else 'None'}...")
            return Response(
                {'error': 'Invalid token'}, 
                status=status.HTTP_401_UNAUTHORIZED
            )
        except Exception as e:
            logger.error(f"Google login error (Exception): {e}")
            logger.error(f"Exception type: {type(e).__name__}")
            return Response(
                {'error': 'Authentication failed'}, 
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


@method_decorator(csrf_exempt, name='dispatch')
class GoogleCallbackView(APIView):
    """
    Handle OAuth authorization code exchange for Google OAuth flow
    POST /api/auth/google/callback/
    Body: { "code": "auth_code", "redirect_uri": "callback_url" }
    """
    permission_classes = [AllowAny]
    
    def post(self, request):
        try:
            code = request.data.get('code')
            redirect_uri = request.data.get('redirect_uri')
            
            logger.info(f"Google OAuth callback - code received: {bool(code)}")
            logger.info(f"Redirect URI: {redirect_uri}")
            
            if not code:
                logger.warning("Google OAuth callback failed: No authorization code provided")
                return Response(
                    {'error': 'Authorization code is required'}, 
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            if not redirect_uri:
                logger.warning("Google OAuth callback failed: No redirect URI provided")
                return Response(
                    {'error': 'Redirect URI is required'}, 
                    status=status.HTTP_400_BAD_REQUEST
                )

            # Exchange authorization code for access token
            token_url = 'https://oauth2.googleapis.com/token'
            token_data = {
                'client_id': settings.GOOGLE_OAUTH_CLIENT_ID,
                'client_secret': settings.GOOGLE_OAUTH_CLIENT_SECRET,
                'code': code,
                'grant_type': 'authorization_code',
                'redirect_uri': redirect_uri,
            }
            
            logger.info("Exchanging authorization code for access token...")
            token_response = http_requests.post(token_url, data=token_data)
            
            if not token_response.ok:
                logger.error(f"Token exchange failed: {token_response.status_code} - {token_response.text}")
                return Response(
                    {'error': 'Failed to exchange authorization code'}, 
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            token_json = token_response.json()
            access_token = token_json.get('access_token')
            id_token_str = token_json.get('id_token')
            
            if not access_token or not id_token_str:
                logger.error("Token exchange successful but missing tokens in response")
                return Response(
                    {'error': 'Invalid token response from Google'}, 
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            # Verify the ID token
            logger.info("Verifying ID token...")
            idinfo = id_token.verify_oauth2_token(
                id_token_str, requests.Request(), settings.GOOGLE_OAUTH_CLIENT_ID
            )
            logger.info(f"ID token verification successful - email: {idinfo.get('email')}")

            if idinfo['iss'] not in ['accounts.google.com', 'https://accounts.google.com']:
                return Response(
                    {'error': 'Invalid token issuer'}, 
                    status=status.HTTP_400_BAD_REQUEST
                )

            email = idinfo.get('email')
            name = idinfo.get('name', '')
            picture = idinfo.get('picture', '')

            if not email:
                return Response(
                    {'error': 'Email not provided by Google'}, 
                    status=status.HTTP_400_BAD_REQUEST
                )

            # Get or create user
            user, created = User.objects.get_or_create(
                email=email,
                defaults={
                    'username': email,
                    'first_name': name.split(' ')[0] if name else '',
                    'last_name': ' '.join(name.split(' ')[1:]) if len(name.split(' ')) > 1 else '',
                    'social_avatar_url': picture,
                }
            )

            if not created and picture:
                user.social_avatar_url = picture
                user.save()

            # Generate JWT tokens
            refresh = RefreshToken.for_user(user)
            access_token_jwt = refresh.access_token

            logger.info(f"OAuth login successful for user: {user.email}")

            return Response({
                'access_token': str(access_token_jwt),
                'refresh_token': str(refresh),
                'expires_in': 3600,  # 1 hour
                'user': {
                    'id': user.id,
                    'email': user.email,
                    'username': user.username,
                    'first_name': user.first_name,
                    'last_name': user.last_name,
                    'social_avatar_url': user.social_avatar_url,
                    'is_customer': user.is_customer,
                    'is_seller': user.is_seller,
                }
            }, status=status.HTTP_200_OK)

        except ValueError as e:
            logger.error(f"Google OAuth callback failed (ValueError): {e}")
            return Response(
                {'error': 'Invalid token'}, 
                status=status.HTTP_401_UNAUTHORIZED
            )
        except Exception as e:
            logger.error(f"Google OAuth callback error (Exception): {e}")
            logger.error(f"Exception type: {type(e).__name__}")
            return Response(
                {'error': 'OAuth authentication failed'}, 
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )