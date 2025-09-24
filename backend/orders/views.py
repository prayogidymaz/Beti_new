from typing import Optional
from decimal import Decimal

from django.conf import settings
from django.db import transaction, connection
from django.shortcuts import get_object_or_404
from django.utils.decorators import method_decorator
from django.views.decorators.cache import cache_control, never_cache
from django.utils.crypto import get_random_string
from django.utils import timezone

from rest_framework.views import APIView
from rest_framework import status, viewsets
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.decorators import api_view, permission_classes

from .models import (
    Order, OrderItem,
    ShippingMethod, PaymentMethod, Coupon
)
from .serializers import (
    OrderSerializer, OrderItemSerializer, CartSerializer,
    ShippingMethodSerializer, PaymentMethodSerializer, CouponSerializer
)
from products.models import Product


# --- select_for_update yang aman lintas DB (Postgres OK, SQLite di-skip) ---
def safe_sfu(qs):
    try:
        if getattr(connection.features, "has_select_for_update", False):
            return qs.select_for_update()
    except Exception:
        pass
    return qs


def _get_or_create_active_cart(user) -> Order:
    """
    Cart aktif = Order milik user, order_type='product', status=CART.
    Dipanggil DI DALAM blok transaction.atomic() pada operasi tulis.
    """
    cart_qs = Order.objects.filter(user=user, order_type='product', status=Order.Status.CART)
    cart = safe_sfu(cart_qs.order_by('-id')).first()
    if not cart:
        cart = Order.objects.create(user=user, order_type='product', status=Order.Status.CART)
    return cart


def _no_cache_headers(resp: Response) -> Response:
    resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
    resp['Pragma'] = 'no-cache'
    return resp


def _derive_status(order: Order) -> str:
    return order.status or "UNPAID"


# ===== Cart RESTful =====

@method_decorator(cache_control(no_cache=True, no_store=True, must_revalidate=True), name='dispatch')
@method_decorator(never_cache, name='dispatch')
class CartView(APIView):
    permission_classes = [AllowAny]  # Changed for development without auth

    def get(self, request):
        # Handle anonymous users
        if not request.user.is_authenticated:
            return _no_cache_headers(
                Response({"message": "Keranjang kosong", "items": []}, status=status.HTTP_200_OK)
            )
            
        cart = (
            Order.objects
            .filter(user=request.user, order_type='product', status=Order.Status.CART)
            .prefetch_related('items')
            .order_by('-id')
            .first()
        )
        if not cart:
            return _no_cache_headers(
                Response({"message": "Keranjang kosong", "items": []}, status=status.HTTP_200_OK)
            )

        data = CartSerializer(cart, context={'request': request}).data
        return _no_cache_headers(Response(data, status=status.HTTP_200_OK))


@method_decorator(cache_control(no_cache=True, no_store=True, must_revalidate=True), name='dispatch')
@method_decorator(never_cache, name='dispatch')
class CartItemsView(APIView):
    permission_classes = [AllowAny]  # Changed for development without auth

    @transaction.atomic
    def post(self, request):
        """
        POST /orders/cart/items/
        Body: { "product_id": int, "quantity": int>=1 }
        Perilaku: jika item sudah ada → quantity += input; jika belum → buat.
        Return: Cart terbaru (OrderSerializer).
        """
        # Handle anonymous users
        if not request.user.is_authenticated:
            return _no_cache_headers(
                Response({"detail": "Silakan login terlebih dahulu untuk menambahkan produk ke keranjang"}, 
                        status=status.HTTP_401_UNAUTHORIZED)
            )
            
        product_id = request.data.get("product_id")
        try:
            qty = int(request.data.get("quantity", 1))
        except (TypeError, ValueError):
            qty = 1

        if not product_id:
            return _no_cache_headers(Response({"detail": "product_id wajib ada"}, status=status.HTTP_400_BAD_REQUEST))
        if qty < 1:
            return _no_cache_headers(Response({"detail": "quantity minimal 1"}, status=status.HTTP_400_BAD_REQUEST))

        try:
            product = Product.objects.get(id=product_id)
        except Product.DoesNotExist:
            return _no_cache_headers(Response({"detail": "Produk tidak ditemukan"}, status=status.HTTP_404_NOT_FOUND))

        cart = _get_or_create_active_cart(request.user)

        # cari item existing berdasarkan snapshot product_id
        item = OrderItem.objects.filter(order=cart, product_id=product.id).first()
        if item:
            item.quantity = (item.quantity or 0) + qty
            item.save(update_fields=["quantity"])
        else:
            # buat item baru + snapshot
            price = getattr(product, "price", Decimal("0"))
            name = getattr(product, "name", f"Product {product.id}")
            img = ""
            try:
                imgs = getattr(product, "images", None)
                if imgs:
                    first_img = imgs.first()
                    if first_img and getattr(first_img, "image", None):
                        img = first_img.image.url
            except Exception:
                pass
            stock = getattr(product, "stock", None)

            OrderItem.objects.create(
                order=cart,
                product=product,              # FK opsional
                product_id=product.id,        # snapshot id
                product_name=name,
                product_price=price,
                product_image=img,
                product_stock=stock if isinstance(stock, int) else None,
                quantity=qty,
            )

        # Recalculate total cart dan kembalikan cart terbaru
        cart.refresh_from_db()
        cart.recalc()
        data = CartSerializer(cart, context={'request': request}).data
        return _no_cache_headers(Response(data, status=status.HTTP_201_CREATED))


@method_decorator(cache_control(no_cache=True, no_store=True, must_revalidate=True), name='dispatch')
@method_decorator(never_cache, name='dispatch')
class CartItemDetailView(APIView):
    permission_classes = [AllowAny]  # Changed for development without auth

    def _get_user_cart(self, request) -> Optional[Order]:
        if not request.user.is_authenticated:
            return None
        return safe_sfu(
            Order.objects.filter(user=request.user, order_type='product', status=Order.Status.CART).order_by('-id')
        ).first()

    @transaction.atomic
    def put(self, request, item_id: int):
        """
        Idempotent: set quantity persis.
        Body: { "quantity": int>=0 }; jika 0 → hapus item.
        Return: SELALU cart terbaru (200).
        """
        try:
            qty = int(request.data.get("quantity", 0))
        except (TypeError, ValueError):
            qty = 0

        cart = _get_or_create_active_cart(request.user)
        item = get_object_or_404(OrderItem.objects, id=item_id, order=cart)

        if qty <= 0:
            item.delete()
            cart.refresh_from_db()
            cart.recalc()
            data = CartSerializer(cart, context={'request': request}).data
            return _no_cache_headers(Response(data, status=status.HTTP_200_OK))

        # batasi qty dgn stok kalau tersedia
        stock = item.product_stock
        if isinstance(stock, int) and stock >= 0:
            qty = min(qty, stock)

        item.quantity = qty
        item.save(update_fields=["quantity"])

        cart.refresh_from_db()
        cart.recalc()
        data = CartSerializer(cart, context={'request': request}).data
        return _no_cache_headers(Response(data, status=status.HTTP_200_OK))

    @transaction.atomic
    def patch(self, request, item_id: int):
        """Sama seperti PUT: set quantity persis (idempotent)."""
        return self.put(request, item_id)

    @transaction.atomic
    def delete(self, request, item_id: int):
        """
        Hapus item dan kembalikan cart terbaru (200).
        """
        cart = self._get_user_cart(request)
        if not cart:
            return _no_cache_headers(Response({"message": "Keranjang kosong", "items": []}, status=status.HTTP_200_OK))

        OrderItem.objects.filter(id=item_id, order=cart).delete()

        cart.refresh_from_db()
        cart.recalc()
        data = CartSerializer(cart, context={'request': request}).data
        return _no_cache_headers(Response(data, status=status.HTTP_200_OK))


# ====== CHECKOUT (POST) ======

class OrderCheckoutView(APIView):
    """
    POST /orders/checkout/
    Body minimal:
      {
        "order_type": "product" | "jastip",
        "items": [{"product_id": 1, "quantity": 2}, ...]   # opsional; jika kosong, pakai cart aktif
      }

    Tambahan Tahap 2 (opsional):
      - "shipping_method": "jne" | "jnt" | ...
      - "shipping_fee": 12000
      - "discount_code": "HEMAT5"
      - "payment_method": "va_bca" | "ew_ovo" | ...
    """
    permission_classes = [AllowAny]  # Changed for development without auth

    @transaction.atomic
    def post(self, request):
        order_type = (request.data.get("order_type") or "product").lower()
        items = request.data.get("items") or []

        # Handle anonymous users - create order without user
        if not request.user.is_authenticated:
            # For anonymous users, create a new order directly without cart functionality
            cart = Order.objects.create(
                user=None,
                order_type=order_type,
                status=Order.Status.UNPAID
            )
        else:
            cart = _get_or_create_active_cart(request.user)

        # Sinkronkan item dari client (jika dikirim)
        if isinstance(items, list) and items:
            for it in items:
                pid = it.get("product_id")
                try:
                    qty = int(it.get("quantity", 1))
                except (TypeError, ValueError):
                    qty = 1
                if not pid or qty < 1:
                    continue
                try:
                    product = Product.objects.get(id=pid)
                except Product.DoesNotExist:
                    continue

                # cari item existing di cart berdasarkan snapshot product_id
                oi = OrderItem.objects.filter(order=cart, product_id=product.id).first()
                if oi:
                    oi.quantity = qty
                    oi.save(update_fields=["quantity"])
                else:
                    price = getattr(product, "price", Decimal("0"))
                    name = getattr(product, "name", f"Product {product.id}")
                    img = ""
                    try:
                        imgs = getattr(product, "images", None)
                        if imgs:
                            first_img = imgs.first()
                            if first_img and getattr(first_img, "image", None):
                                img = first_img.image.url
                    except Exception:
                        pass
                    stock = getattr(product, "stock", None)
                    OrderItem.objects.create(
                        order=cart,
                        product=product,
                        product_name=name,
                        product_price=price,
                        product_image=img,
                        product_stock=stock if isinstance(stock, int) else None,
                        quantity=qty,
                    )

        # set order_type + status UNPAID (masuk fase pembayaran)
        cart.order_type = order_type
        cart.status = Order.Status.UNPAID

        # ====== Simpan pilihan dari FE (Tahap 2) ======
        # shipping
        ship_code = request.data.get("shipping_method")
        if ship_code:
            ship = ShippingMethod.objects.filter(code=ship_code, active=True).first()
            if ship:
                cart.shipping_method = ship
        try:
            fee = int(request.data.get("shipping_fee", 0))
            if fee >= 0:
                cart.shipping_fee = fee
        except (TypeError, ValueError):
            pass

        # coupon (abaikan amount dari client; pakai DB)
        coupon_code = request.data.get("discount_code")
        if coupon_code:
            cpn = Coupon.objects.filter(code__iexact=coupon_code, active=True).first()
            if cpn:
                cart.coupon = cpn
                cart.discount_amount = cpn.amount

        # payment method
        pay_code = request.data.get("payment_method")
        if pay_code:
            pay = PaymentMethod.objects.filter(code=pay_code, active=True).first()
            if pay:
                cart.payment_method = pay
                cart.payment_status = 'pending'

        cart.save()

        # hitung total akhir
        cart.recalc()

        # generate payment_url untuk FE
        base_fe = getattr(settings, "FRONTEND_URL", "").rstrip("/") or "http://localhost:3000"
        payment_url = f"{base_fe}/order-success?order_id={cart.id}"
        if not cart.payment_url:
            cart.payment_url = payment_url
            cart.save(update_fields=["payment_url"])

        data = OrderSerializer(cart, context={"request": request}).data
        return _no_cache_headers(Response(
            {"message": "Order dibuat", "order": data, "payment_url": payment_url},
            status=status.HTTP_201_CREATED
        ))


# ====== STATUS POLLING ======

class OrderStatusView(APIView):
    """
    GET /orders/<order_id>/status/ → { "id": <int>, "status": "UNPAID"|"PAID"|... }
    """
    permission_classes = [AllowAny]  # Changed for development without auth

    def get(self, request, order_id: int):
        # Handle anonymous users - don't filter by user for anonymous requests
        if request.user.is_authenticated:
            order = get_object_or_404(Order, id=order_id, user=request.user)
        else:
            order = get_object_or_404(Order, id=order_id, user=None)
        return Response({"id": order.id, "status": _derive_status(order)}, status=200)


# ===== ViewSet tambahan (read-only) agar router di urls.py tetap ada =====

class OrderViewSet(viewsets.ReadOnlyModelViewSet):
    """
    History pesanan user (termasuk UNPAID). Cart aktif tetap diakses via /orders/cart/.
    """
    serializer_class = OrderSerializer
    permission_classes = [AllowAny]  # Changed for development without auth

    def get_queryset(self):
        # Handle unauthenticated users
        if not self.request.user or not self.request.user.is_authenticated:
            return Order.objects.none()
        
        return (
            Order.objects
            .filter(user=self.request.user)
            .order_by('-created_at')
            .prefetch_related('items')
        )


class OrderItemViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = OrderItemSerializer
    permission_classes = [AllowAny]  # Changed for development without auth

    def get_queryset(self):
        return (
            OrderItem.objects
            .filter(order__user=self.request.user)
            .select_related('order')
        )


class SellerOrderViewSet(viewsets.ReadOnlyModelViewSet):
    """
    ViewSet khusus untuk seller melihat pesanan yang berisi produk mereka
    Endpoint: /api/seller/orders/
    """
    serializer_class = OrderSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        # Hanya tampilkan pesanan yang berisi produk milik seller yang sedang login
        return (
            Order.objects
            .filter(items__product__seller=self.request.user)
            .distinct()
            .order_by('-created_at')
            .prefetch_related('items')
        )


class SellerOrderItemViewSet(viewsets.ReadOnlyModelViewSet):
    """
    ViewSet khusus untuk seller melihat item pesanan dari produk mereka
    Endpoint: /api/seller/order-items/
    """
    serializer_class = OrderItemSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        # Hanya tampilkan item pesanan dari produk milik seller yang sedang login
        return (
            OrderItem.objects
            .filter(product__seller=self.request.user)
            .select_related('order', 'product')
            .order_by('-order__created_at')
        )


# ===== Order Tracking Update =====

class OrderTrackingUpdateView(APIView):
    """
    PATCH /orders/<order_id>/tracking/
    Body: {
        "status": "PROCESSING"|"SHIPPED"|"DELIVERED",
        "tracking_number": "...",  # untuk SHIPPED
        "notes": "..."  # untuk SHIPPED
    }
    """
    permission_classes = [AllowAny]  # Changed for development without auth

    @transaction.atomic
    def patch(self, request, order_id: int):
        # TODO: Add admin/seller permission check
        order = get_object_or_404(Order, id=order_id)
        
        new_status = request.data.get("status", "").upper()
        tracking_number = request.data.get("tracking_number", "")
        notes = request.data.get("notes", "")
        
        if new_status == "PROCESSING":
            order.mark_processing()
        elif new_status == "SHIPPED":
            order.mark_shipped(tracking_number=tracking_number, notes=notes)
        elif new_status == "DELIVERED":
            order.mark_delivered()
        else:
            return Response({"detail": "Status tidak valid"}, status=status.HTTP_400_BAD_REQUEST)
        
        data = OrderSerializer(order, context={'request': request}).data
        return Response(data, status=status.HTTP_200_OK)


# ===== Payment webhook sederhana =====

class OrderDeliveredView(APIView):
    """
    API untuk menandai order sebagai delivered (untuk seller/admin)
    """
    permission_classes = [AllowAny]  # Changed for development without auth

    @transaction.atomic
    def patch(self, request, order_id: int):
        try:
            order = get_object_or_404(Order, id=order_id)
            
            # Check if user is seller of products in this order or admin
            user_is_seller = False
            if request.user.is_staff or request.user.is_superuser:
                user_is_seller = True
            else:
                # Check if user is seller of any product in this order
                for item in order.items.all():
                    if item.product and item.product.seller == request.user:
                        user_is_seller = True
                        break
            
            if not user_is_seller:
                return Response(
                    {"error": "You don't have permission to mark this order as delivered"},
                    status=status.HTTP_403_FORBIDDEN
                )
            
            if order.status != Order.Status.SHIPPED:
                return Response(
                    {"error": "Order must be shipped before marking as delivered"},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            order.mark_delivered()
            
            return Response(
                {"message": "Order marked as delivered successfully", "order_id": order.id},
                status=status.HTTP_200_OK
            )
            
        except Exception as e:
            return Response(
                {"error": str(e)},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


class OrdersNeedingReviewView(APIView):
    """
    API untuk mendapatkan order yang perlu direview oleh buyer
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        try:
            # Get delivered orders that don't have reviews yet
            from products.models import ProductReview
            
            delivered_orders = Order.objects.filter(
                user=request.user,
                status=Order.Status.DELIVERED,
                order_type='product'
            ).prefetch_related('items__product')
            
            orders_needing_review = []
            
            for order in delivered_orders:
                order_items_needing_review = []
                
                for item in order.items.all():
                    if item.product:
                        # Check if review already exists for this product and order
                        existing_review = ProductReview.objects.filter(
                            user=request.user,
                            product=item.product,
                            order=order
                        ).exists()
                        
                        if not existing_review:
                            order_items_needing_review.append({
                                'item_id': item.id,
                                'product_id': item.product.id,
                                'product_name': item.product_name,
                                'product_image': item.product_image,
                                'quantity': item.quantity
                            })
                
                if order_items_needing_review:
                    orders_needing_review.append({
                        'id': order.id,
                        'order_number': str(order.id),
                        'total_amount': float(order.total_price),
                        'status': order.status,
                        'created_at': order.created_at.isoformat(),
                        'items': [{
                            'id': item['item_id'],
                            'product_id': item['product_id'],
                            'product_name': item['product_name'],
                            'product_image': item['product_image'] or '',
                            'quantity': item['quantity'],
                            'price': 0  # We don't have individual item price in this context
                        } for item in order_items_needing_review]
                    })
            
            return Response(
                {"results": orders_needing_review},
                status=status.HTTP_200_OK
            )
            
        except Exception as e:
            return Response(
                {"error": str(e)},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


@api_view(["POST"])
@permission_classes([AllowAny])  # atur ke IsAuthenticated/permission khusus kalau perlu
def payment_webhook(request):
    """
    Body: { "order_id": <int>, "status": "PAID"|"CANCELLED"|"EXPIRED", "ref": "..." }
    """
    order_id = request.data.get("order_id")
    status_str = (request.data.get("status") or "").upper()
    ref = request.data.get("ref") or ""

    if not order_id:
        return Response({"detail": "order_id diperlukan"}, status=400)

    order = get_object_or_404(Order, id=order_id)

    if status_str == "PAID":
        order.mark_paid(ref=ref)
    elif status_str in ("CANCELLED", "EXPIRED"):
        order.status = status_str
        order.payment_status = "failed" if status_str == "EXPIRED" else "unpaid"
        order.save(update_fields=["status", "payment_status"])
    else:
        return Response({"detail": "status tidak dikenali"}, status=400)

    return Response({"id": order.id, "status": _derive_status(order)}, status=200)
