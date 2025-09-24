import bleach
import re
from django.core.exceptions import ValidationError
from django.utils.html import escape
from django.conf import settings
import mimetypes
import magic
import os

class InputSanitizer:
    """
    Utility class for sanitizing user input
    """
    
    # Allowed HTML tags and attributes for rich text content
    ALLOWED_TAGS = [
        'p', 'br', 'strong', 'em', 'u', 'ol', 'ul', 'li',
        'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'blockquote'
    ]
    
    ALLOWED_ATTRIBUTES = {
        '*': ['class'],
        'a': ['href', 'title'],
        'img': ['src', 'alt', 'width', 'height'],
    }
    
    @classmethod
    def sanitize_html(cls, content, allowed_tags=None, allowed_attributes=None):
        """
        Sanitize HTML content to prevent XSS attacks
        """
        if not content:
            return content
        
        tags = allowed_tags or cls.ALLOWED_TAGS
        attributes = allowed_attributes or cls.ALLOWED_ATTRIBUTES
        
        # Clean the HTML
        cleaned = bleach.clean(
            content,
            tags=tags,
            attributes=attributes,
            strip=True
        )
        
        return cleaned
    
    @classmethod
    def sanitize_text(cls, text):
        """
        Sanitize plain text input
        """
        if not text:
            return text
        
        # Remove any HTML tags
        cleaned = bleach.clean(text, tags=[], strip=True)
        
        # Escape any remaining special characters
        cleaned = escape(cleaned)
        
        return cleaned
    
    @classmethod
    def validate_email(cls, email):
        """
        Validate email format
        """
        email_pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
        if not re.match(email_pattern, email):
            raise ValidationError('Invalid email format')
        return email.lower().strip()
    
    @classmethod
    def validate_phone(cls, phone):
        """
        Validate phone number format
        """
        # Remove all non-digit characters
        cleaned_phone = re.sub(r'\D', '', phone)
        
        # Check if it's a valid length (8-15 digits)
        if len(cleaned_phone) < 8 or len(cleaned_phone) > 15:
            raise ValidationError('Phone number must be between 8-15 digits')
        
        return cleaned_phone
    
    @classmethod
    def validate_username(cls, username):
        """
        Validate username format
        """
        # Only allow alphanumeric characters, underscores, and hyphens
        if not re.match(r'^[a-zA-Z0-9_-]+$', username):
            raise ValidationError('Username can only contain letters, numbers, underscores, and hyphens')
        
        # Check length
        if len(username) < 3 or len(username) > 30:
            raise ValidationError('Username must be between 3-30 characters')
        
        return username.lower().strip()
    
    @classmethod
    def validate_password_strength(cls, password):
        """
        Validate password strength
        """
        errors = []
        
        if len(password) < 8:
            errors.append('Password must be at least 8 characters long')
        
        if not re.search(r'[A-Z]', password):
            errors.append('Password must contain at least one uppercase letter')
        
        if not re.search(r'[a-z]', password):
            errors.append('Password must contain at least one lowercase letter')
        
        if not re.search(r'\d', password):
            errors.append('Password must contain at least one number')
        
        if not re.search(r'[!@#$%^&*(),.?":{}|<>]', password):
            errors.append('Password must contain at least one special character')
        
        if errors:
            raise ValidationError(errors)
        
        return password

class FileValidator:
    """
    Utility class for validating file uploads
    """
    
    # Allowed file types and their MIME types
    ALLOWED_IMAGE_TYPES = {
        'jpg': 'image/jpeg',
        'jpeg': 'image/jpeg',
        'png': 'image/png',
        'gif': 'image/gif',
        'webp': 'image/webp'
    }
    
    ALLOWED_DOCUMENT_TYPES = {
        'pdf': 'application/pdf',
        'doc': 'application/msword',
        'docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'txt': 'text/plain'
    }
    
    DANGEROUS_EXTENSIONS = {
        'exe', 'bat', 'cmd', 'com', 'pif', 'scr', 'vbs', 'js',
        'jar', 'php', 'py', 'pl', 'sh', 'asp', 'aspx', 'jsp',
        'html', 'htm', 'xml', 'svg'
    }
    
    @classmethod
    def validate_file(cls, uploaded_file, allowed_types='image'):
        """
        Validate uploaded file
        """
        if not uploaded_file or not uploaded_file.name:
            raise ValidationError('No file provided')
        
        # Get file extension
        file_extension = cls.get_file_extension(uploaded_file.name)
        
        # Check for dangerous extensions
        if file_extension in cls.DANGEROUS_EXTENSIONS:
            raise ValidationError(f'File type .{file_extension} is not allowed for security reasons')
        
        # Check allowed types
        if allowed_types == 'image':
            allowed_extensions = cls.ALLOWED_IMAGE_TYPES
        elif allowed_types == 'document':
            allowed_extensions = cls.ALLOWED_DOCUMENT_TYPES
        else:
            allowed_extensions = {**cls.ALLOWED_IMAGE_TYPES, **cls.ALLOWED_DOCUMENT_TYPES}
        
        if file_extension not in allowed_extensions:
            raise ValidationError(f'File type .{file_extension} is not allowed')
        
        # Validate file size
        max_size = getattr(settings, 'FILE_UPLOAD_MAX_MEMORY_SIZE', 5242880)  # 5MB default
        if uploaded_file.size > max_size:
            max_size_mb = max_size / (1024 * 1024)
            raise ValidationError(f'File size exceeds maximum allowed size of {max_size_mb:.1f}MB')
        
        # Validate MIME type (if python-magic is available)
        try:
            cls.validate_mime_type(uploaded_file, allowed_extensions[file_extension])
        except ImportError:
            # python-magic not available, skip MIME type validation
            pass
        
        return True
    
    @classmethod
    def get_file_extension(cls, filename):
        """
        Get file extension from filename
        """
        return filename.split('.')[-1].lower() if '.' in filename else ''
    
    @classmethod
    def validate_mime_type(cls, uploaded_file, expected_mime_type):
        """
        Validate file MIME type using python-magic
        """
        try:
            # Read first 1024 bytes to determine MIME type
            file_content = uploaded_file.read(1024)
            uploaded_file.seek(0)  # Reset file pointer
            
            # Get MIME type
            mime_type = magic.from_buffer(file_content, mime=True)
            
            if mime_type != expected_mime_type:
                raise ValidationError(f'File content does not match expected type. Expected: {expected_mime_type}, Got: {mime_type}')
        
        except Exception as e:
            # If magic fails, fall back to basic validation
            pass
    
    @classmethod
    def sanitize_filename(cls, filename):
        """
        Sanitize filename to prevent directory traversal attacks
        """
        if not filename:
            return 'unnamed_file'
        
        # Remove directory separators and other dangerous characters
        filename = re.sub(r'[/\\:*?"<>|]', '_', filename)
        
        # Remove leading/trailing dots and spaces
        filename = filename.strip('. ')
        
        # Limit filename length
        if len(filename) > 100:
            name, ext = os.path.splitext(filename)
            filename = name[:95] + ext
        
        return filename or 'unnamed_file'

class SQLInjectionPrevention:
    """
    Utility class for preventing SQL injection attacks
    """
    
    # Common SQL injection patterns
    SQL_INJECTION_PATTERNS = [
        r"('|(\-\-)|(;)|(\||\|)|(\*|\*))",
        r"((\%27)|(\')|(\-\-)|(\%23)|(#))",
        r"(((\%3D)|(=))[^\n]*((\%27)|(\')|(\-\-)|(\%3B)|(;)))",
        r"\w*(\%27)|(\')\s*(\%6F|o|\%4F)(\%72|r|\%52)\s*",
        r"((\%27)|(\'))\s*((\%4F)|(o)|(\%6F))((\%72)|(r)|(\%52))",
    ]
    
    @classmethod
    def detect_sql_injection(cls, input_string):
        """
        Detect potential SQL injection attempts
        """
        if not input_string:
            return False
        
        input_lower = input_string.lower()
        
        # Check for common SQL injection patterns
        for pattern in cls.SQL_INJECTION_PATTERNS:
            if re.search(pattern, input_lower, re.IGNORECASE):
                return True
        
        # Check for common SQL keywords in suspicious contexts
        sql_keywords = ['union', 'select', 'insert', 'update', 'delete', 'drop', 'create', 'alter']
        for keyword in sql_keywords:
            if keyword in input_lower and ('--' in input_lower or ';' in input_lower):
                return True
        
        return False
    
    @classmethod
    def sanitize_sql_input(cls, input_string):
        """
        Sanitize input to prevent SQL injection
        """
        if cls.detect_sql_injection(input_string):
            raise ValidationError('Input contains potentially dangerous content')
        
        return input_string