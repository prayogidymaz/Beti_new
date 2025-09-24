from django.conf import settings
from django.db import models
from django.utils import timezone
from decimal import Decimal

# ========== Master (Tahap 2) ==========
class ShippingMethod(models.Model):
    code = models.SlugField(max_length=50, unique=True)
    name = models.CharField(max_length=100)
    price = models.PositiveIntegerField(default=12000)  # Default shipping price
    active = models.BooleanField(default=True)
    def __str__(self): return self.name

class PaymentMethod(models.Model):
    code = models.SlugField(max_length=50, unique=True)
    name = models.CharField(max_length=100)
    active = models.BooleanField(default=True)
    def __str__(self): return self.name

class Coupon(models.Model):
    code = models.CharField(max_length=50, unique=True)
    amount = models.PositiveIntegerField(default=0)
    active = models.BooleanField(default=True)
    def __str__(self): return self.code


# ========== Order & Item ==========
class Order(models.Model):
    class Status(models.TextChoices):
        CART = "CART", "Cart"
        UNPAID = "UNPAID", "Unpaid"
        PAID = "PAID", "Paid"
        PROCESSING = "PROCESSING", "Processing"
        SHIPPED = "SHIPPED", "Shipped"
        DELIVERED = "DELIVERED", "Delivered"
        CANCELLED = "CANCELLED", "Cancelled"
        EXPIRED = "EXPIRED", "Expired"

    ORDER_TYPE_CHOICES = (("product", "Product"), ("jastip", "Jastip"))

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL,
        null=True, blank=True, related_name="orders"
    )
    order_type = models.CharField(max_length=20, choices=ORDER_TYPE_CHOICES, default="product")
    status = models.CharField(max_length=16, choices=Status.choices, default=Status.CART)

    total_price = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal("0.00"))
    total_quantity = models.PositiveIntegerField(default=0)

    payment_url = models.CharField(max_length=500, blank=True, default="")
    payment_ref = models.CharField(max_length=128, blank=True, default="")
    paid_at = models.DateTimeField(null=True, blank=True)

    # Tahap 2
    shipping_method = models.ForeignKey(ShippingMethod, null=True, blank=True, on_delete=models.SET_NULL)
    shipping_fee = models.PositiveIntegerField(default=0)
    coupon = models.ForeignKey(Coupon, null=True, blank=True, on_delete=models.SET_NULL)
    discount_amount = models.PositiveIntegerField(default=0)
    payment_method = models.ForeignKey(PaymentMethod, null=True, blank=True, on_delete=models.SET_NULL)
    payment_status = models.CharField(max_length=30, default='unpaid')

    # Tracking fields
    processing_at = models.DateTimeField(null=True, blank=True)
    shipped_at = models.DateTimeField(null=True, blank=True)
    delivered_at = models.DateTimeField(null=True, blank=True)
    tracking_number = models.CharField(max_length=100, blank=True, default="")
    shipping_notes = models.TextField(blank=True, default="")

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        indexes = [
            models.Index(fields=["user", "status"]),
        ]
        ordering = ["-created_at"]

    def recalc(self):
        items = list(self.items.all())
        total_items = sum((it.quantity for it in items), 0)
        subtotal = sum((it.line_total for it in items), Decimal("0"))

        total_final = subtotal - Decimal(self.discount_amount or 0) + Decimal(self.shipping_fee or 0)
        if total_final < 0:
            total_final = Decimal("0")

        self.total_quantity = total_items
        self.total_price = total_final
        self.save(update_fields=["total_price", "total_quantity", "updated_at"])

    def mark_paid(self, ref: str = ""):
        self.status = self.Status.PAID
        if ref:
            self.payment_ref = ref
        self.paid_at = timezone.now()
        self.payment_status = "paid"
        self.save(update_fields=["status", "payment_ref", "paid_at", "payment_status", "updated_at"])

    def mark_processing(self):
        self.status = self.Status.PROCESSING
        self.processing_at = timezone.now()
        self.save(update_fields=["status", "processing_at", "updated_at"])

    def mark_shipped(self, tracking_number: str = "", notes: str = ""):
        self.status = self.Status.SHIPPED
        self.shipped_at = timezone.now()
        if tracking_number:
            self.tracking_number = tracking_number
        if notes:
            self.shipping_notes = notes
        self.save(update_fields=["status", "shipped_at", "tracking_number", "shipping_notes", "updated_at"])

    def mark_delivered(self):
        self.status = self.Status.DELIVERED
        self.delivered_at = timezone.now()
        self.save(update_fields=["status", "delivered_at", "updated_at"])
        
        # Trigger review notification for buyer
        self.send_review_notification()
    
    def send_review_notification(self):
        """Send notification to buyer to write review after order is delivered"""
        from django.contrib.auth import get_user_model
        from notifications.models import Notification
        
        User = get_user_model()
        
        if self.user:
            # Create notification for buyer to write review
            try:
                Notification.objects.create(
                    user=self.user,
                    title="Berikan Ulasan Produk",
                    message=f"Pesanan #{self.id} telah sampai. Bagikan pengalaman belanja Anda dengan memberikan ulasan!",
                    notification_type="review_request",
                    data={
                        "order_id": self.id,
                        "action_url": f"/orders/{self.id}/review"
                    }
                )
            except Exception as e:
                # Log error but don't fail the delivery process
                import logging
                logger = logging.getLogger(__name__)
                logger.error(f"Failed to create review notification for order {self.id}: {e}")

    def __str__(self):
        return f"Order #{self.id} ({self.status})"


class OrderItem(models.Model):
    """
    Snapshot produk + FK product (opsional). Kita TIDAK membuat field snapshot `product_id`
    supaya tidak tabrakan dengan kolom FK otomatis `product_id`.
    """
    order = models.ForeignKey("orders.Order", on_delete=models.CASCADE, related_name="items")

    # Gunakan string reference agar aman dari circular import
    product = models.ForeignKey("products.Product", on_delete=models.SET_NULL,
                                null=True, blank=True, related_name="order_items")

    # snapshot product (beri default agar migrasi tidak minta "one-off default")
    product_name = models.CharField(max_length=255, default="")
    product_price = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal("0.00"))
    product_image = models.CharField(max_length=500, blank=True, default="")
    product_stock = models.IntegerField(null=True, blank=True)

    quantity = models.PositiveIntegerField(default=1)
    line_total = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal("0.00"))

    class Meta:
        ordering = ["id"]

    def save(self, *args, **kwargs):
        # hitung subtotal dari snapshot
        self.line_total = (self.product_price or Decimal("0")) * (self.quantity or 0)

        # isi snapshot dari FK kalau kosong
        if self.product and (not self.product_name or self.product_price == Decimal("0.00")):
            p = self.product
            if not self.product_name:
                self.product_name = getattr(p, "name", f"{p.pk}")
            if not self.product_price or self.product_price == Decimal("0.00"):
                self.product_price = getattr(p, "price", Decimal("0"))
            if not self.product_image:
                img = ""
                try:
                    imgs = getattr(p, "images", None)
                    if imgs:
                        first_img = imgs.first()
                        if first_img and getattr(first_img, "image", None):
                            img = first_img.image.url
                except Exception:
                    pass
                self.product_image = img
            if self.product_stock is None:
                stock = getattr(p, "stock", None)
                if isinstance(stock, int):
                    self.product_stock = stock

        super().save(*args, **kwargs)

    def __str__(self):
        return f"Item {self.product_name} x{self.quantity}"
