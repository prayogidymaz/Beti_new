from rest_framework import generics, permissions, status
from rest_framework.response import Response
from .models import ShippingMethod, PaymentMethod, Coupon
from .serializers import ShippingMethodSerializer, PaymentMethodSerializer, CouponSerializer

class ShippingMethodList(generics.ListAPIView):
    queryset = ShippingMethod.objects.filter(active=True).order_by('name')
    serializer_class = ShippingMethodSerializer
    permission_classes = [permissions.AllowAny]

class PaymentMethodList(generics.ListAPIView):
    queryset = PaymentMethod.objects.filter(active=True).order_by('name')
    serializer_class = PaymentMethodSerializer
    permission_classes = [permissions.AllowAny]

class CouponValidateView(generics.GenericAPIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        code = str(request.data.get('code', '')).strip()
        if not code:
            return Response({"valid": False, "detail": "Kode kosong"}, status=status.HTTP_400_BAD_REQUEST)
        cpn = Coupon.objects.filter(code__iexact=code, active=True).first()
        if not cpn:
            return Response({"valid": False}, status=status.HTTP_200_OK)
        data = CouponSerializer(cpn).data
        return Response({"valid": True, "amount": data['amount'], "code": data['code']}, status=status.HTTP_200_OK)
