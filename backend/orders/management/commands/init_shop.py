# backend/orders/management/commands/init_shop.py
from django.core.management.base import BaseCommand
from orders.models import ShippingMethod, PaymentMethod, Coupon

SHIPPING = [
    ("jne", "JNE", 15000),
    ("jnt", "J&T", 12000),
    ("sicepat", "SiCepat", 13000),
    ("pos", "POS Indonesia", 10000),
    ("lion", "Lion Parcel", 14000),
    ("ninja", "Ninja Express", 11000),
]

PAYMENTS = [
    ("va_bca", "Virtual Account BCA"),
    ("va_bni", "Virtual Account BNI"),
    ("va_bri", "Virtual Account BRI"),
    ("cc_mid", "Kartu Kredit (Midtrans Stub)"),
    ("ew_ovo", "E-Wallet OVO"),
    ("ew_dana", "E-Wallet DANA"),
]

COUPONS = [
    ("HEMAT5", 5000),
    ("ONGKIR10", 10000),
]

class Command(BaseCommand):
    help = "Seed shipping/payment methods and sample coupons."

    def handle(self, *args, **opts):
        for code, name, price in SHIPPING:
            obj, created = ShippingMethod.objects.get_or_create(
                code=code, 
                defaults={"name": name, "price": price, "active": True}
            )
            if not created:
                # Update existing records with new price
                obj.price = price
                obj.save()
        self.stdout.write(self.style.SUCCESS(f"Seeded {len(SHIPPING)} shipping methods."))

        for code, name in PAYMENTS:
            PaymentMethod.objects.get_or_create(code=code, defaults={"name": name, "active": True})
        self.stdout.write(self.style.SUCCESS(f"Seeded {len(PAYMENTS)} payment methods."))

        for code, amount in COUPONS:
            Coupon.objects.get_or_create(code=code, defaults={"amount": amount, "active": True})
        self.stdout.write(self.style.SUCCESS(f"Seeded {len(COUPONS)} coupons."))
