'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  ShoppingBagIcon,
  CreditCardIcon,
  UserIcon,
  ChartBarIcon,
  ClockIcon,
  CheckCircleIcon,
  TruckIcon,
  XCircleIcon,
  EyeIcon,
  PencilIcon,
  ArrowLeftIcon
} from '@heroicons/react/24/outline';

// Utility function for consistent price formatting
const formatPrice = (price: number) => {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(price);
};

// Mock data interfaces
interface UserProfile {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  phone?: string;
  avatar?: string;
  memberSince: string;
}

interface Order {
  id: string;
  created_at: string;
  status: string;
  total_price: number;
  total_quantity: number;
  items: OrderItem[];
}

interface OrderItem {
  id: number;
  product_name: string;
  product_image: string;
  quantity: number;
  price: number;
}

interface CartItem {
  id: number;
  product_name: string;
  price: number;
  quantity: number;
}

interface Cart {
  items: CartItem[];
  total: number;
}

interface Store {
  id: number;
  name: string;
  total_products: number;
  average_rating: number;
  is_verified: boolean;
}

interface SoldProductsData {
  count: number;
  total_revenue: number;
  total_quantity_sold: number;
}

export default function OrdersPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [recentOrders, setRecentOrders] = useState<Order[]>([]);
  const [totalOrders, setTotalOrders] = useState(0);
  const [cart, setCart] = useState<Cart | null>(null);
  const [store, setStore] = useState<Store | null>(null);
  const [soldProductsData, setSoldProductsData] = useState<SoldProductsData | null>(null);

  // Load data (currently empty - will be connected to API later)
  useEffect(() => {
    const loadData = async () => {
      try {
        // Simulate API loading
        await new Promise(resolve => setTimeout(resolve, 500));

        // Build orders from localStorage currentOrder (if any) so the table shows data
        let orders: Order[] = [];
        if (typeof window !== 'undefined') {
          const stored = localStorage.getItem('currentOrder');
          const paymentId = localStorage.getItem('lastPaymentId');
          if (stored) {
            const order = JSON.parse(stored);
            const flatItems = (order.items || []).map((it: any, idx: number) => ({
              id: idx + 1,
              product_name: it.name,
              product_image: it.image || '',
              quantity: it.quantity,
              price: Number(it.price) || 0,
            }));
            orders = [{
              id: (order.id || paymentId || Date.now()).toString(),
              created_at: order.createdAt || new Date().toISOString(),
              status: 'delivered',
              total_price: Number(order.total) || 0,
              total_quantity: flatItems.reduce((s, i) => s + (i.quantity || 0), 0),
              items: flatItems,
            }];
          }
        }

        setProfile(null);
        setRecentOrders(orders);
        setTotalOrders(orders.length);
        setCart(null);
        setStore(null);
        setSoldProductsData(null);

        setError(null);
      } catch (e: any) {
        setError('Gagal memuat pesanan');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  };

  const getOrderStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'processing':
        return 'bg-blue-100 text-blue-800';
      case 'shipped':
        return 'bg-purple-100 text-purple-800';
      case 'delivered':
        return 'bg-green-100 text-green-800';
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getOrderStatusText = (status: string) => {
    switch (status) {
      case 'pending':
        return 'Menunggu';
      case 'processing':
        return 'Diproses';
      case 'shipped':
        return 'Dikirim';
      case 'delivered':
        return 'Selesai';
      case 'cancelled':
        return 'Dibatalkan';
      default:
        return status;
    }
  };

  const getOrderStatusIcon = (status: string) => {
    switch (status) {
      case 'pending':
        return <ClockIcon className="w-4 h-4" />;
      case 'processing':
        return <ChartBarIcon className="w-4 h-4" />;
      case 'shipped':
        return <TruckIcon className="w-4 h-4" />;
      case 'delivered':
        return <CheckCircleIcon className="w-4 h-4" />;
      case 'cancelled':
        return <XCircleIcon className="w-4 h-4" />;
      default:
        return <ClockIcon className="w-4 h-4" />;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Memuat pesanan...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <XCircleIcon className="w-8 h-8 text-red-600" />
          </div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Terjadi Kesalahan</h2>
          <p className="text-gray-600 mb-4">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors"
          >
            Coba Lagi
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-6 py-4 sm:py-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Pesanan Saya</h1>
              <p className="text-gray-600 mt-1">
                {store ? (
                  <>Selamat datang kembali, <span className="font-medium text-blue-600">{store.name}</span>!</>
                ) : (
                  <>Selamat datang kembali, {profile?.username || 'User'}!</>
                )}
              </p>
              {store && (
                <p className="text-sm text-gray-500 mt-1">
                  {store.total_products} produk • Rating {store.average_rating.toFixed(1)}/5.0
                </p>
              )}
            </div>
            <div className="flex items-center space-x-4">
              <Link href="/profile">
                <button className="flex items-center px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors">
                  <PencilIcon className="w-4 h-4 mr-2" />
                  Edit Profil
                </button>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Stats Cards - Seller Dashboard Style */}
        <div className="bg-white rounded-lg shadow p-6 mb-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {/* Menunggu Pembayaran */}
            <div className="text-left border-r border-gray-200 pr-4">
              <div className="text-2xl font-bold text-yellow-600">
                {recentOrders.filter(order => order.status === 'pending').length}
              </div>
              <div className="text-sm text-black mt-1">
                Menunggu Pembayaran
              </div>
            </div>

            {/* Sudah Dibayar */}
            <div className="text-left border-r border-gray-200 pr-4">
              <div className="text-2xl font-bold text-blue-600">
                {recentOrders.filter(order => ['processing', 'shipped'].includes(order.status)).length}
              </div>
              <div className="text-sm text-black mt-1">
                Sudah Dibayar
              </div>
            </div>

            {/* Sudah Sampai */}
            <div className="text-left border-r border-gray-200 pr-4">
              <div className="text-2xl font-bold text-green-600">
                {recentOrders.filter(order => order.status === 'delivered').length}
              </div>
              <div className="text-sm text-black mt-1">
                Sudah Sampai
              </div>
            </div>

            {/* Total Pesanan */}
            <div className="text-left">
              <div className="text-2xl font-bold text-purple-600">
                {totalOrders}
              </div>
              <div className="text-sm text-black mt-1">
                Total Pesanan
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Orders Table styled like seller/products */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-xl shadow-sm">
              <div className="p-6 border-b border-gray-200">
                <h2 className="text-xl font-semibold text-gray-900">Daftar Pesanan</h2>
              </div>
              <div className="p-0 overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">No</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Gambar</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Nama Produk</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Harga</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {recentOrders.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-6 py-8 text-center text-gray-500">Belum ada pesanan</td>
                      </tr>
                    ) : (
                      recentOrders.flatMap((order, orderIdx) =>
                        order.items.map((item, idx) => {
                          const rowIndex = orderIdx + 1 + idx;
                          const statusText = order.status === 'delivered' ? 'Selesai' : (order.status === 'pending' ? 'Belum Bayar' : 'Sudah Bayar');
                          const statusClass = order.status === 'delivered' ? 'bg-green-100 text-green-800' : (order.status === 'pending' ? 'bg-yellow-100 text-yellow-800' : 'bg-blue-100 text-blue-800');
                          const paymentId = (typeof window !== 'undefined' && localStorage.getItem('lastPaymentId')) || order.id;
                          return (
                            <tr key={`${order.id}-${item.id}`}>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{rowIndex}</td>
                              <td className="px-6 py-4 whitespace-nowrap">
                                <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center overflow-hidden">
                                  {item.product_image ? (
                                    <img src={item.product_image} alt={item.product_name} className="w-10 h-10 object-cover" />
                                  ) : (
                                    <ShoppingBagIcon className="w-5 h-5 text-gray-400" />
                                  )}
                                </div>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{item.product_name}</td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{formatCurrency(item.price)}</td>
                              <td className="px-6 py-4 whitespace-nowrap">
                                <span className={`px-2 py-1 text-xs font-medium rounded-full ${statusClass}`}>{statusText}</span>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm">
                                <div className="flex gap-2">
                                  <Link href={`/orders/${order.id}`}>
                                    <button className="px-3 py-1 rounded-lg border text-gray-700 hover:bg-gray-50">Detail</button>
                                  </Link>
                                  <Link href={`/payment/invoice/${paymentId}`}>
                                    <button className="px-3 py-1 rounded-lg bg-blue-600 text-white hover:bg-blue-700">Invoice</button>
                                  </Link>
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )
                    )}
                  </tbody>
                </table>
              </div>
              <div className="px-6 py-4 text-sm text-gray-600">Menampilkan {recentOrders.length} pesanan</div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Quick Actions */}
            <div className="bg-white rounded-xl p-6 shadow-sm">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Aksi Cepat</h3>
              <div className="space-y-3">
                <Link href="/products">
                  <button className="w-full bg-blue-600 hover:bg-blue-700 text-white px-4 py-3 rounded-lg transition-colors text-left">
                    <div className="flex items-center justify-between">
                      <span>Belanja Sekarang</span>
                      <ShoppingBagIcon className="w-5 h-5" />
                    </div>
                  </button>
                </Link>
                <Link href="/orders">
                  <button className="w-full bg-gray-100 hover:bg-gray-200 text-gray-700 px-4 py-3 rounded-lg transition-colors text-left">
                    <div className="flex items-center justify-between">
                      <span>Riwayat Pesanan</span>
                      <span className="text-sm text-gray-500">{totalOrders} pesanan</span>
                    </div>
                  </button>
                </Link>
                <Link href="/cart">
                  <button className="w-full bg-gray-100 hover:bg-gray-200 text-gray-700 px-4 py-3 rounded-lg transition-colors text-left">
                    <div className="flex items-center justify-between">
                      <span>Keranjang</span>
                      <span className="text-sm text-gray-500">{cart?.items.length || 0} item</span>
                    </div>
                  </button>
                </Link>
              </div>
            </div>

            {/* Cart Summary */}
            {cart && cart.items.length > 0 && (
              <div className="bg-white rounded-xl p-6 shadow-sm">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Keranjang Belanja</h3>
                <div className="space-y-3">
                  {cart.items.slice(0, 2).map((item) => (
                    <div key={item.id} className="flex items-center space-x-3">
                      <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center">
                        <ShoppingBagIcon className="w-6 h-6 text-gray-400" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {item.product_name}
                        </p>
                        <p className="text-xs text-gray-600">
                          {item.quantity}x • {formatCurrency(item.price)}
                        </p>
                      </div>
                    </div>
                  ))}
                  {cart.items.length > 2 && (
                    <p className="text-sm text-gray-600">+{cart.items.length - 2} item lainnya</p>
                  )}
                  <div className="border-t pt-3 mt-3">
                    <div className="flex justify-between items-center">
                      <span className="font-medium text-gray-900">Total:</span>
                      <span className="font-bold text-gray-900">{formatCurrency(cart.total)}</span>
                    </div>
                  </div>
                  <Link href="/payment">
                    <button className="w-full bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors mt-3">
                      Checkout
                    </button>
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}