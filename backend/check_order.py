from orders.models import Order
from django.contrib.auth.models import User

order = Order.objects.get(id=51)
print(f'Order {order.id}: status={order.status}')
print(f'User: {order.user}')
print(f'Items:')
for item in order.items.all():
    seller = item.product.seller if item.product else "No product"
    print(f'  - {item.product_name} (seller: {seller})')