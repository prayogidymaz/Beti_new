from django.core.management.base import BaseCommand
from django.utils.text import slugify
from products.models import ProductCategory, Brand


class Command(BaseCommand):
    help = 'Populate product categories and brands'

    def handle(self, *args, **options):
        self.stdout.write('Starting to populate categories and brands...')
        
        # Hapus kategori yang tidak diperlukan
        categories_to_delete = ['Baju Cewek', 'Electronics', 'Elektronik', 'Game Console', 'Komputer', 'Fashion Pria', 'Fashion Wanita']
        for cat_name in categories_to_delete:
            try:
                cat = ProductCategory.objects.get(name=cat_name)
                # Hapus brand terkait terlebih dahulu
                cat.brands.all().delete()
                cat.delete()
                self.stdout.write(f'Deleted category: {cat_name}')
            except ProductCategory.DoesNotExist:
                pass
        
        # Data kategori dan brand sesuai Tokopedia
        categories_brands = {
            'Handphone & Tablet': [
                'Apple', 'Samsung', 'Xiaomi', 'Oppo', 'Vivo', 'Realme', 
                'Huawei', 'OnePlus', 'Google', 'Sony', 'Nokia', 'Infinix',
                'Advan', 'Evercoss', 'Polytron', 'Smartfren'
            ],
            'Laptop & Komputer': [
                'Apple', 'Asus', 'Acer', 'Lenovo', 'HP', 'Dell', 'MSI', 
                'Razer', 'Microsoft', 'Alienware', 'Thinkpad',
                'Advan', 'Axioo', 'Zyrex'
            ],
            'Fashion': [
                'Uniqlo', 'H&M', 'Zara', 'Nike', 'Adidas', 'Puma', 
                'Converse', 'Vans', 'Supreme', 'Off-White', 'Chanel', 'Dior', 'Gucci',
                'Erigo', 'Greenlight', 'Cardinal', 'Watchout', 'This Is April', 
                'Berrybenka', 'Cottonink', 'Ria Miranda', 'Dian Pelangi'
            ],
            'Kecantikan': [
                'Wardah', 'Maybelline', 'L\'Oreal', 'Revlon', 'MAC', 
                'Clinique', 'Estee Lauder', 'Lancome', 'Dior',
                'Emina', 'Make Over', 'Pixy', 'Sariayu', 'Mustika Ratu',
                'Viva', 'Caring Colours', 'Fanbo', 'BLP Beauty'
            ],
            'Kesehatan': [
                'Kimia Farma', 'Kalbe', 'Dexa Medica', 'Sanbe', 'Combiphar',
                'Bayer', 'Johnson & Johnson', 'Pfizer'
            ],
            'Perawatan Tubuh': [
                'Nivea', 'Vaseline', 'Dove', 'Olay', 'Pond\'s', 
                'Garnier', 'The Body Shop', 'Lush',
                'Citra', 'Marina', 'Biore', 'Kahf', 'Azarine',
                'Somethinc', 'Skintific', 'Avoskin'
            ],
            'Makanan & Minuman': [
                'Nestle', 'Unilever', 'Coca-Cola', 'Pepsi', 'Danone', 
                'Kraft', 'Kellogg\'s', 'Oreo', 'Indofood', 'Wings Food',
                'ABC', 'Bango', 'Royco', 'Masako', 'Indomie', 'Sedaap',
                'Teh Botol Sosro', 'Aqua', 'Le Minerale', 'Pocari Sweat'
            ],
            'Rumah Tangga': [
                'IKEA', 'Tupperware', 'Lock&Lock', 'Oxone', 'Philips', 
                'Sharp', 'Panasonic', 'LG', 'Electrolux',
                'Cosmos', 'Miyako', 'Maspion', 'Quantum', 'Kris',
                'Yong Ma', 'Magic Com', 'Denpoo'
            ],
            'Olahraga & Outdoor': [
                'Nike', 'Adidas', 'Puma', 'Under Armour', 'New Balance', 
                'Asics', 'Reebok', 'Converse', 'Decathlon',
                'Specs', 'Ortuseight', 'League', 'Calci', 'Mills',
                'Ardiles', 'Homyped', 'Eagle'
            ],
            'Perlengkapan Otomotif': [
                # Brand akan diisi manual oleh seller
            ],
            'Hobi & Koleksi': [
                'Lego', 'Bandai', 'Tamiya', 'Funko', 'Hot Wheels',
                'Hasbro', 'Mattel', 'Good Smile Company'
            ],
            'Buku & Alat Tulis': [
                'Gramedia', 'Faber-Castell', 'Pilot', 'Stabilo', 'Joyko',
                'Standard', 'Paperline', 'Campus',
                'Kiky', 'Faster', 'Snowman', 'Bantex', 'Deli',
                'Erich Krause', 'Artline'
            ],
            'Ibu & Bayi': [
                'Pampers', 'Huggies', 'Merries', 'Pigeon', 'Chicco',
                'Avent', 'Dr. Brown\'s', 'Tommee Tippee',
                'Sweety', 'Mamy Poko', 'Pokana', 'Mamypoko',
                'Cussons Baby', 'Zwitsal', 'Sleek Baby'
            ],
            'Game & Console': [
                'Nintendo', 'Sony', 'Microsoft', 'Steam', 'Epic Games',
                'Razer', 'Logitech', 'SteelSeries', 'HyperX', 'Corsair',
                'ASUS ROG', 'MSI Gaming', 'Alienware', 'Valve',
                'Rexus', 'Fantech', 'Digital Alliance', 'Armaggeddon',
                'NYK', 'Robot', 'Imperion'
            ],
            'Elektronik': [
                'Samsung', 'LG', 'Sony', 'Panasonic', 'Sharp', 'Toshiba',
                'Philips', 'Electrolux', 'Daikin', 'Mitsubishi', 'Haier',
                'Polytron', 'Aqua', 'Sanken', 'Cosmos', 'Miyako',
                'Oxone', 'Kris', 'Yong Ma', 'Magic Com', 'Denpoo',
                'Maspion', 'Quantum', 'Regency', 'Modena', 'Ariston'
            ]
        }
        
        created_categories = 0
        created_brands = 0
        
        for category_name, brands in categories_brands.items():
            # Buat atau ambil kategori
            category, created = ProductCategory.objects.get_or_create(
                name=category_name,
                defaults={
                    'slug': slugify(category_name),
                    'description': f'Kategori untuk {category_name.lower()}',
                    'is_active': True
                }
            )
            
            if created:
                created_categories += 1
                self.stdout.write(f'Created category: {category_name}')
            
            # Buat brand untuk kategori ini
            for brand_name in brands:
                brand, created = Brand.objects.get_or_create(
                    name=brand_name,
                    category=category,
                    defaults={
                        'slug': slugify(f'{brand_name}-{category_name}'),
                        'description': f'Brand {brand_name} untuk kategori {category_name}',
                        'is_active': True
                    }
                )
                
                if created:
                    created_brands += 1
                    self.stdout.write(f'  Created brand: {brand_name}')
        
        self.stdout.write(
            self.style.SUCCESS(
                f'Successfully created {created_categories} categories and {created_brands} brands'
            )
        )