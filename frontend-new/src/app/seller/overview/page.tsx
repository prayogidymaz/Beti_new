'use client';

import React, { useState, useEffect } from 'react';
import { RefreshCw } from 'lucide-react';

interface SalesData {
  totalRevenue: number;
  totalProducts: number;
  totalOrders: number;
  storeName: string;
}

interface Product {
  id: number;
  name: string;
  price: number;
  stock: number;
  sold: number;
  image?: string;
}

interface Order {
  id: number;
  customer_name: string;
  product_name: string;
  quantity: number;
  total_price: number;
  status: string;
  created_at: string;
}

interface SellerProfile {
  store_name: string;
  description: string;
  address: string;
  phone: string;
  email: string;
}

export default function SellerOverviewPage() {
  const [salesData, setSalesData] = useState<SalesData | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [recentOrders, setRecentOrders] = useState<Order[]>([]);
  const [profile, setProfile] = useState<SellerProfile | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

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
    const date = new Date(dateString);
    return date.toLocaleDateString('id-ID', { 
      day: 'numeric', 
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'processing':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'shipped':
        return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'delivered':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'cancelled':
        return 'bg-red-100 text-red-800 border-red-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const refreshData = () => {
    setIsLoading(true);
    setApiError(null);
    
    // Simulate API call - no dummy data
    setTimeout(() => {
      setSalesData(null);
      setProducts([]);
      setRecentOrders([]);
      setProfile(null);
      setIsLoading(false);
    }, 1000);
  };

  useEffect(() => {
    refreshData();
    
    // Auto refresh every 30 seconds
    const interval = setInterval(refreshData, 30000);
    return () => clearInterval(interval);
  }, []);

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
              <h1 className="text-xl font-semibold text-gray-900">Overview Toko</h1>
            </div>
            
            <div className="flex items-center space-x-4">
              <Button onClick={refreshData} variant="outline" size="sm" disabled={isLoading}>
                <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
                {isLoading ? 'Loading...' : 'Refresh Data'}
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

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            <span className="ml-2 text-gray-600">Memuat data overview...</span>
          </div>
        ) : salesData ? (
          <>
            {/* Header dengan tombol refresh */}
            <div className="flex justify-between items-center mb-6">
              <div>
                <h1 className="text-3xl font-bold text-gray-900">Dashboard Overview</h1>
                <p className="text-gray-600 mt-1">Selamat datang kembali! Berikut ringkasan toko Anda hari ini.</p>
              </div>
            </div>

            {/* Summary Table */}
            <div className="bg-white rounded-lg shadow overflow-hidden mb-6">
              <div className="px-6 py-4 border-b border-gray-200">
                <h3 className="text-lg font-medium text-gray-900">Ringkasan Statistik</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="table w-full">
                  <tbody>
                    <tr>
                      <td className="font-medium">Total Pendapatan</td>
                      <td className="text-right font-semibold text-green-600">
                        {formatCurrency(salesData.totalRevenue)}
                      </td>
                    </tr>
                    <tr>
                      <td className="font-medium">Total Produk</td>
                      <td className="text-right font-semibold">{salesData.totalProducts}</td>
                    </tr>
                    <tr>
                      <td className="font-medium">Total Pesanan</td>
                      <td className="text-right font-semibold">{salesData.totalOrders}</td>
                    </tr>
                    <tr>
                      <td className="font-medium">Nama Toko</td>
                      <td className="text-right font-semibold">{salesData.storeName}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Recent Orders */}
            <div className="bg-white rounded-lg shadow overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-200">
                <h3 className="text-lg font-medium text-gray-900">Pesanan Terbaru</h3>
              </div>
              {recentOrders.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="table w-full text-sm">
                    <thead>
                      <tr>
                        <th className="text-center text-xs font-semibold">ID Pesanan</th>
                         <th className="text-center text-xs font-semibold">Pelanggan</th>
                         <th className="text-right text-xs font-semibold">Produk</th>
                         <th className="text-center text-xs font-semibold">Jumlah</th>
                         <th className="text-right text-xs font-semibold">Total Harga</th>
                         <th className="text-center text-xs font-semibold">Status</th>
                         <th className="text-center text-xs font-semibold">Tanggal</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentOrders.map((order) => (
                        <tr key={order.id} className="hover:bg-gray-50">
                          <td className="text-center font-medium">#{order.id}</td>
                          <td className="text-center">{order.customer_name}</td>
                          <td className="text-right">{order.product_name}</td>
                          <td className="text-center">{order.quantity}</td>
                          <td className="text-right font-semibold text-green-600">
                            {formatCurrency(order.total_price)}
                          </td>
                          <td className="text-center">
                            <span className={`px-2 py-1 border rounded-full text-xs font-medium bg-white ${getStatusColor(order.status)}`}>
                              {order.status}
                            </span>
                          </td>
                          <td className="text-center text-xs text-gray-500">
                            {formatDate(order.created_at)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="p-6 text-center text-gray-500">
                  Belum ada pesanan terbaru
                </div>
              )}
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}