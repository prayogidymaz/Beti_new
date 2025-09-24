import os
import django

# Setup Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'beti_project.settings')
django.setup()

from django.contrib.auth import get_user_model
from django.contrib.auth.hashers import make_password

User = get_user_model()

try:
    # Get admin user
    admin_user = User.objects.get(username='admin')
    print(f"Found admin user: {admin_user.username}")
    print(f"Email: {admin_user.email}")
    print(f"Is active: {admin_user.is_active}")
    print(f"Is seller: {admin_user.is_seller}")
    
    # Reset password to 'admin123'
    admin_user.set_password('admin123')
    admin_user.save()
    
    print("Password reset to 'admin123' successfully!")
    
except User.DoesNotExist:
    print("Admin user not found")
except Exception as e:
    print(f"Error: {e}")