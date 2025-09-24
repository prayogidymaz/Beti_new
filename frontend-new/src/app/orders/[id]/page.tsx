'use client';

import { useParams, useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import Invoice from '@/components/Invoice';

interface OrderItem {
  id: number;
  product_name: string;
  quantity: number;
  price: number;
  subtotal: number;
  image?: string;
}

interface Order {
  id: number;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  shipping_address: string;
  status: string;
  total_amount: number;
  total_price: number;
  total_quantity: number;
  items: OrderItem[];
  order_date: string;
  created_at: string;
  payment_status: 'pending' | 'paid' | 'failed';
  payment_method?: string;
  shipping_method?: string;
  payment_id?: string;
  trackingNumber?: string;
}

export default function OrderInvoicePage() {
  const params = useParams();
  const router = useRouter();
  const orderId = params?.id as string;
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchOrder = async () => {
      try {
        setLoading(true);
        
        // Try to get token from localStorage
        const token = localStorage.getItem('token');
        if (!token) {
          setError('Token tidak ditemukan. Silakan login kembali.');
          return;
        }

        const response = await fetch(`http://localhost:8000/api/orders/${orderId}/`, {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        });

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const orderData = await response.json();
        
        // Transform the data to match our interface
        const transformedOrder: Order = {
          id: orderData.id,
          customer_name: orderData.buyer?.username || orderData.customer_name || 'Customer',
          customer_email: orderData.buyer?.email || orderData.customer_email || 'customer@example.com',
          customer_phone: orderData.buyer?.phone || orderData.customer_phone || '-',
          shipping_address: orderData.shipping_address || 'Alamat tidak tersedia',
          status: orderData.status,
          total_amount: orderData.total_amount || orderData.total_price || 0,
          total_price: orderData.total_price || orderData.total_amount || 0,
          total_quantity: orderData.total_quantity || 0,
          items: (orderData.items || []).map((item: any, index: number) => ({
            id: item.id || index,
            product_name: item.product?.name || item.product_name || 'Produk',
            quantity: item.quantity || 1,
            price: item.product?.price || item.price || 0,
            subtotal: item.subtotal || ((item.quantity || 1) * (item.product?.price || item.price || 0)),
            image: item.product?.image || item.image
          })),
          order_date: orderData.order_date || orderData.created_at,
          created_at: orderData.created_at,
          payment_status: orderData.payment_status || 'pending',
          payment_method: orderData.payment_method,
          shipping_method: orderData.shipping_method,
          payment_id: orderData.payment_id,
          trackingNumber: orderData.tracking_number || orderData.trackingNumber
        };

        setOrder(transformedOrder);
      } catch (err: any) {
        console.error('Error fetching order:', err);
        setError(err.message || 'Gagal memuat data pesanan');
      } finally {
        setLoading(false);
      }
    };

    if (orderId) {
      fetchOrder();
    }
  }, [orderId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Memuat invoice...</p>
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-500 mb-4">{error || 'Pesanan tidak ditemukan'}</p>
          <button
            onClick={() => router.back()}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Kembali
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto py-8 px-4">
      <Invoice order={order} onClose={() => router.back()} />
    </div>
  );
}