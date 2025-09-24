'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { 
  ShoppingCart, 
  Search, 
  Filter, 
  Eye, 
  RefreshCw,
  AlertCircle,
  Package,
  Truck,
  CheckCircle,
  Clock,
  XCircle
} from 'lucide-react';

interface OrderItem {
  id: number;
  product_name: string;
  quantity: number;
  price: number;
}

interface Order {
  id: number;
  buyer: {
    username: string;
    email: string;
  };
  items: OrderItem[];
  total_amount: number;
  status: 'UNPAID' | 'PAID' | 'PROCESSING' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';
  created_at: string;
  updated_at: string;
}

export default function SellerPesananPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');

  // No dummy data - will be loaded from API

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('id-ID', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      UNPAID: { 
        label: 'Belum Dibayar', 
        className: 'bg-red-100 text-red-800',
        icon: XCircle
      },
      PAID: { 
        label: 'Menunggu Konfirmasi', 
        className: 'bg-yellow-100 text-yellow-800',
        icon: Clock
      },
      PROCESSING: { 
        label: 'Sedang Diproses', 
        className: 'bg-blue-100 text-blue-800',
        icon: Package
      },
      SHIPPED: { 
        label: 'Dikirim', 
        className: 'bg-purple-100 text-purple-800',
        icon: Truck
      },
      DELIVERED: { 
        label: 'Selesai', 
        className: 'bg-green-100 text-green-800',
        icon: CheckCircle
      },
      CANCELLED: { 
        label: 'Dibatalkan', 
        className: 'bg-red-100 text-red-800',
        icon: XCircle
      }
    };
    
    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.PAID;
    const Icon = config.icon;
    
    return (
      <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${config.className}`}>
        <Icon className="w-3 h-3 mr-1" />
        {config.label}
      </span>
    );
  };

  const refreshData = useCallback(async () => {
    setIsLoading(true);
    setApiError(null);
    
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        setApiError('Token tidak ditemukan. Silakan login kembali.');
        setIsLoading(false);
        return;
      }

      const response = await fetch('http://localhost:8000/api/orders/seller/orders/', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      setOrders(data.results || data || []);
    } catch (error) {
      console.error('Error fetching orders:', error);
      setApiError('Gagal memuat data pesanan. Silakan coba lagi.');
      setOrders([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  const updateOrderStatus = async (orderId: number, newStatus: string, trackingNumber?: string, notes?: string) => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        setApiError('Token tidak ditemukan. Silakan login kembali.');
        return;
      }

      const body: any = { status: newStatus.toUpperCase() };
      if (trackingNumber) body.tracking_number = trackingNumber;
      if (notes) body.notes = notes;

      const response = await fetch(`http://localhost:8000/api/orders/${orderId}/tracking/`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      // Refresh data after successful update
      await refreshData();
    } catch (error) {
      console.error('Error updating order status:', error);
      setApiError('Gagal mengupdate status pesanan. Silakan coba lagi.');
    }
  };

  const confirmOrder = (orderId: number) => {
    updateOrderStatus(orderId, 'PROCESSING');
  };

  const shipOrder = (orderId: number) => {
    const trackingNumber = prompt('Masukkan nomor resi (opsional):');
    const notes = prompt('Catatan pengiriman (opsional):');
    updateOrderStatus(orderId, 'SHIPPED', trackingNumber || '', notes || '');
  };

  const deliverOrder = (orderId: number) => {
    updateOrderStatus(orderId, 'DELIVERED');
  };

  // Filter orders
  const filteredOrders = useMemo(() => {
    return orders.filter(order => {
      const matchesStatus = statusFilter === 'all' || order.status === statusFilter;
      const matchesSearch = 
        order.buyer.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
        order.buyer.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        order.id.toString().includes(searchTerm) ||
        order.items.some(item => 
          item.product_name.toLowerCase().includes(searchTerm.toLowerCase())
        );
      return matchesStatus && matchesSearch;
    });
  }, [orders, statusFilter, searchTerm]);

  const getOrderStats = () => {
    const stats = {
      total: orders.length,
      unpaid: orders.filter(o => o.status === 'UNPAID').length,
      paid: orders.filter(o => o.status === 'PAID').length,
      processing: orders.filter(o => o.status === 'PROCESSING').length,
      shipped: orders.filter(o => o.status === 'SHIPPED').length,
      delivered: orders.filter(o => o.status === 'DELIVERED').length,
      cancelled: orders.filter(o => o.status === 'CANCELLED').length,
    };
    return stats;
  };

  const stats = getOrderStats();

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-4">
              <Link href="/seller" className="text-blue-600 hover:text-blue-800">
                ← Kembali ke Dashboard
              </Link>
              <div className="h-6 w-px bg-gray-300"></div>
              <h1 className="text-xl font-semibold text-gray-900">Manajemen Pesanan</h1>
            </div>
            
            <div className="flex items-center space-x-4">
              <Button onClick={refreshData} variant="outline" size="sm" disabled={isLoading}>
                <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Error Alert */}
        {apiError && (
          <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4">
            <div className="flex items-center">
              <AlertCircle className="w-5 h-5 text-red-600 mr-2" />
              <span className="text-red-800">{apiError}</span>
            </div>
          </div>
        )}

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-6 gap-4 mb-6">
          <Card>
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-gray-900">{stats.total}</div>
              <div className="text-sm text-gray-600">Total</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-yellow-600">{stats.paid}</div>
              <div className="text-sm text-gray-600">Menunggu</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-blue-600">{stats.processing}</div>
              <div className="text-sm text-gray-600">Diproses</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-purple-600">{stats.shipped}</div>
              <div className="text-sm text-gray-600">Dikirim</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-green-600">{stats.delivered}</div>
              <div className="text-sm text-gray-600">Selesai</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-red-600">{stats.cancelled}</div>
              <div className="text-sm text-gray-600">Batal</div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card className="mb-6">
          <CardContent className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Search */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <input
                  type="text"
                  placeholder="Cari pesanan, pelanggan, atau produk..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Status Filter */}
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="all">Semua Status</option>
                <option value="UNPAID">Belum Dibayar</option>
                <option value="PAID">Menunggu Konfirmasi</option>
                <option value="PROCESSING">Sedang Diproses</option>
                <option value="SHIPPED">Dikirim</option>
                <option value="DELIVERED">Selesai</option>
                <option value="CANCELLED">Dibatalkan</option>
              </select>
            </div>
          </CardContent>
        </Card>

        {/* Orders Table */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <ShoppingCart className="w-5 h-5 mr-2" />
              Daftar Pesanan ({filteredOrders.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                <span className="ml-2 text-gray-600">Memuat pesanan...</span>
              </div>
            ) : filteredOrders.length === 0 ? (
              <div className="text-center py-12">
                <ShoppingCart className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">Tidak ada pesanan ditemukan</p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredOrders.map((order) => (
                  <div key={order.id} className="border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow">
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <h3 className="font-semibold text-lg text-gray-900">Pesanan #{order.id}</h3>
                        <p className="text-gray-600">Pelanggan: {order.buyer.username}</p>
                        <p className="text-sm text-gray-500">{order.buyer.email}</p>
                        <p className="text-sm text-gray-500">Tanggal: {formatDate(order.created_at)}</p>
                      </div>
                      <div className="text-right">
                        {getStatusBadge(order.status)}
                        <p className="font-bold text-lg text-gray-900 mt-2">
                          {formatCurrency(order.total_amount)}
                        </p>
                      </div>
                    </div>
                    
                    {/* Order Items */}
                    <div className="bg-gray-50 rounded-lg p-4 mb-4">
                      <h4 className="font-medium text-gray-900 mb-2">Item Pesanan:</h4>
                      {order.items.map((item) => (
                        <div key={item.id} className="flex justify-between items-center py-2">
                          <div>
                            <p className="font-medium text-gray-900">{item.product_name}</p>
                            <p className="text-sm text-gray-600">Jumlah: {item.quantity}</p>
                          </div>
                          <p className="font-medium text-gray-900">
                            {formatCurrency(item.price * item.quantity)}
                          </p>
                        </div>
                      ))}
                    </div>
                    
                    {/* Actions */}
                    <div className="flex justify-between items-center">
                      <div className="text-sm text-gray-500">
                        Terakhir diupdate: {formatDate(order.updated_at)}
                      </div>
                      <div className="flex space-x-2">
                        <Button size="sm" variant="outline">
                          <Eye className="w-4 h-4 mr-2" />
                          Detail
                        </Button>
                        <Link href={`/orders/${order.id}`}>
                          <Button size="sm" variant="outline" className="bg-blue-50 text-blue-600 hover:bg-blue-100">
                            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                            Invoice
                          </Button>
                        </Link>
                        {order.status === 'PAID' && (
                          <Button size="sm" onClick={() => confirmOrder(order.id)}>
                            Konfirmasi Pesanan
                          </Button>
                        )}
                        {order.status === 'PROCESSING' && (
                          <Button size="sm" onClick={() => shipOrder(order.id)}>
                            Tandai Dikirim
                          </Button>
                        )}
                        {order.status === 'SHIPPED' && (
                          <Button size="sm" onClick={() => deliverOrder(order.id)} className="bg-green-600 hover:bg-green-700">
                            Tandai Selesai
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}