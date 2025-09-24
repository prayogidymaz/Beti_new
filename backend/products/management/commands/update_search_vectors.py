from django.core.management.base import BaseCommand
from django.contrib.postgres.search import SearchVector
from products.models import Product

class Command(BaseCommand):
    help = 'Update search vectors for all products'

    def handle(self, *args, **options):
        self.stdout.write('Updating search vectors for all products...')
        
        # Update search vectors for all products using raw SQL
        from django.db import connection
        
        with connection.cursor() as cursor:
            cursor.execute("""
                UPDATE products_product 
                SET search_vector = 
                    setweight(to_tsvector('english', COALESCE(name, '')), 'A') ||
                    setweight(to_tsvector('english', COALESCE(NULLIF(brand, ''), 'unknown')), 'B') ||
                    setweight(to_tsvector('english', COALESCE(NULLIF(custom_brand, ''), 'custom')), 'B') ||
                    setweight(to_tsvector('english', COALESCE(description, '')), 'C') ||
                    setweight(to_tsvector('english', 
                        CASE 
                            WHEN LOWER(name) LIKE '%gaming%' OR LOWER(description) LIKE '%gaming%' THEN 'gaming game pc computer'
                            WHEN LOWER(name) LIKE '%laptop%' OR LOWER(description) LIKE '%laptop%' THEN 'laptop notebook computer'
                            WHEN LOWER(name) LIKE '%phone%' OR LOWER(description) LIKE '%phone%' THEN 'phone smartphone handphone hp'
                            WHEN LOWER(name) LIKE '%pc%' OR LOWER(description) LIKE '%pc%' THEN 'pc computer desktop'
                            ELSE ''
                        END
                    ), 'D')
            """)
            
        self.stdout.write('Search vectors updated using raw SQL.')
        
        count = Product.objects.count()
        self.stdout.write(
            self.style.SUCCESS(
                f'Successfully updated search vectors for {count} products'
            )
        )