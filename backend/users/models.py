from django.contrib.auth.models import AbstractUser
from django.db import models

class User(AbstractUser):
    is_customer = models.BooleanField(default=True)
    is_seller = models.BooleanField(default=False)
    is_admin = models.BooleanField(default=False)
    
    # Social Authentication fields - Facebook removed
    social_avatar_url = models.URLField(blank=True, null=True)

    def __str__(self):
        return self.username
    
    @property
    def has_store(self):
        """Check if user has a store"""
        return hasattr(self, 'store') and self.store is not None
