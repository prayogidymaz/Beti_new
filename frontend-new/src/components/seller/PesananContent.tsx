'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import StatsCards from './StatsCards';
import { 
  ShoppingCart, 
  Search, 
  Filter, 
  Eye, 
  Package, 
  Truck, 
  CheckCircle,
  XCircle,
  RefreshCw,
  AlertCircle,
  MessageSquare,
  Plus
} from 'lucide-react';

interface Order {
  id: string;
  customer: string;
  email: string;
  products: Array<{
    name: string;
    quantity: number;
    price: number;
  }>;
  total: number;
  status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
  date: string;
  address: string;
  phone: string;
}

export default function PesananContent() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // No dummy data - orders will be loaded from API or context

  const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      pending: { color: 'border-yellow-500 text-yellow-600', text: 'Menunggu', icon: AlertCircle },
      processing: { color: 'border-blue-500 text-blue-600', text: 'Diproses', icon: Package },
      shipped: { color: 'border-purple-500 text-purple-600', text: 'Dikirim', icon: Truck },
      delivered: { color: 'border-green-500 text-green-600', text: 'Selesai', icon: CheckCircle },
      cancelled: { color: 'border-red-500 text-red-600', text: 'Dibatalkan', icon: XCircle }
    };

    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.pending;
    const IconComponent = config.icon;
    
    return (
      <span className={`inline-flex items-center px-2 py-1 border rounded-full text-xs font-medium bg-white ${config.color}`}>
        <IconComponent className="w-3 h-3 mr-1" />
        {config.text}
      </span>
    );
  };

  const refreshData = useCallback(() => {
    setIsLoading(true);
    setTimeout(() => {
      setOrders([]);
      setIsLoading(false);
      setApiError(null);
    }, 1000);
  }, []);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  const filteredOrders = useMemo(() => {
    return orders.filter(order => {
      const matchesSearch = order.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           order.customer.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           order.email.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesStatus = statusFilter === 'all' || order.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [orders, searchTerm, statusFilter]);

  const statsData = {
    total_orders: orders.length,
    pending_orders: orders.filter(o => o.status === 'pending').length,
    processing_orders: orders.filter(o => o.status === 'processing').length,
    completed_orders: orders.filter(o => o.status === 'delivered').length
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Kelola Pesanan</h1>
          <p className="text-gray-600 mt-1">Kelola semua pesanan dari pelanggan</p>
        </div>
        <Button
          onClick={refreshData}
          disabled={isLoading}
          className="px-4 py-2 text-gray-600 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors flex items-center"
        >
          <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
          {isLoading ? 'Loading...' : 'Refresh'}
        </Button>
      </div>

      {/* Stats Cards */}
      <StatsCards menuType="pesanan" data={statsData} />

      {/* Filter dan Search */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Cari pesanan atau pelanggan..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
          <div className="flex gap-3">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">Semua Status</option>
              <option value="pending">Menunggu</option>
              <option value="processing">Diproses</option>
              <option value="shipped">Dikirim</option>
              <option value="delivered">Selesai</option>
              <option value="cancelled">Dibatalkan</option>
            </select>
            <select className="px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent">
              <option>7 Hari Terakhir</option>
              <option>30 Hari Terakhir</option>
              <option>3 Bulan Terakhir</option>
              <option>Semua Waktu</option>
            </select>
          </div>
        </div>
      </div>

      {/* Tabel Pesanan */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">
            Daftar Pesanan ({filteredOrders.length})
          </h3>
        </div>
        
        {filteredOrders.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="text-center py-3 px-4 font-semibold text-gray-900 w-16 text-xs">No</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-900 text-xs w-1/3">Nama Produk</th>
                  <th className="text-right py-3 px-4 font-semibold text-gray-900 text-xs w-1/4">Harga</th>
                  <th className="text-center py-3 px-4 font-semibold text-gray-900 text-xs w-1/6">Status</th>
                  <th className="text-center py-3 px-4 font-semibold text-gray-900 w-32 text-xs">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredOrders.map((order, index) => (
                  <tr key={order.id} className="hover:bg-gray-50 transition-colors">
                    <td className="py-3 px-4 text-gray-700 font-medium text-xs text-center">{index + 1}</td>
                    <td className="py-3 px-4 text-left">
                      <div className="font-semibold text-gray-900 text-xs">
                        {order.products.map(p => p.name).join(', ')}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-semibold text-gray-900 text-xs text-right">{formatCurrency(order.total)}</td>
                    <td className="py-3 px-4 text-center">{getStatusBadge(order.status)}</td>
                    <td className="py-3 px-4 text-center">
                      <div className="flex space-x-1 justify-center">
                        <button className="p-1 text-gray-600 hover:bg-gray-50 rounded-lg transition-colors">
                          <Eye className="w-3 h-3" />
                        </button>
                        {order.status === 'pending' && (
                          <button className="p-1 text-green-600 hover:bg-green-50 rounded-lg transition-colors">
                            <CheckCircle className="w-3 h-3" />
                          </button>
                        )}
                        {order.status === 'processing' && (
                          <button className="p-1 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors">
                            <Truck className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="px-6 py-8">
            <div className="text-center">
              <ShoppingCart className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">Tidak ada pesanan</h3>
              <p className="mt-1 text-sm text-gray-500">
                {searchTerm || statusFilter !== 'all' 
                  ? 'Tidak ada pesanan yang sesuai dengan filter'
                  : 'Belum ada pesanan masuk'
                }
              </p>
            </div>
          </div>
        )}
        
        {/* Pagination */}
        <div className="bg-gray-50 px-6 py-4 border-t border-gray-200">
          <div className="flex items-center justify-between">
            <div className="text-sm text-gray-700">
              Menampilkan <span className="font-medium">1</span> sampai <span className="font-medium">{filteredOrders.length}</span> dari{' '}
              <span className="font-medium">{orders.length}</span> pesanan
            </div>
            <div className="flex space-x-2">
              <button className="px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-lg hover:bg-gray-50">
                Sebelumnya
              </button>
              <button className="px-3 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-lg hover:bg-blue-700">
                1
              </button>
              <button className="px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-lg hover:bg-gray-50">
                Selanjutnya
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}