'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import Sidebar from './Sidebar';
import StatsCards from './StatsCards';
import ProdukContent from './ProdukContent';
import PesananContent from './PesananContent';
import PenghasilanContent from './PenghasilanContent';
import PengaturanContent from './PengaturanContent';
import { 
  DollarSign, 
  Package, 
  ShoppingCart, 
  Users,
  RefreshCw,
  AlertCircle,
  TrendingUp,
  Eye
} from 'lucide-react';

type MenuType = 'overview' | 'produk' | 'pesanan' | 'penghasilan' | 'pengaturan';

interface SalesData {
  totalRevenue: number;
  totalProducts: number;
  totalOrders: number;
  storeName: string;
}

interface Order {
  id: string;
  customer: string;
  products: string;
  total: number;
  status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
  date: string;
}

export default function SellerDashboard() {
  const [activeMenu, setActiveMenu] = useState<MenuType>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [salesData, setSalesData] = useState<SalesData | null>(null);
  const [recentOrders, setRecentOrders] = useState<Order[]>([]);

  // No dummy data - sales data and orders will be loaded from API or context

  const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const getStatusColor = (status: string): string => {
    const colors = {
      pending: 'text-yellow-600 bg-yellow-100',
      processing: 'text-blue-600 bg-blue-100',
      shipped: 'text-purple-600 bg-purple-100',
      delivered: 'text-green-600 bg-green-100',
      cancelled: 'text-red-600 bg-red-100'
    };
    return colors[status as keyof typeof colors] || colors.pending;
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      pending: { color: 'border-yellow-500 text-yellow-600', text: 'Menunggu' },
      processing: { color: 'border-blue-500 text-blue-600', text: 'Diproses' },
      shipped: { color: 'border-purple-500 text-purple-600', text: 'Dikirim' },
      delivered: { color: 'border-green-500 text-green-600', text: 'Selesai' },
      cancelled: { color: 'border-red-500 text-red-600', text: 'Dibatalkan' }
    };

    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.pending;
    
    return (
      <div className={`px-2 py-1 border rounded-full text-xs font-medium bg-white ${config.color}`}>
        {config.text}
      </div>
    );
  };

  const refreshData = () => {
    setIsLoading(true);
    setApiError(null);
    
    setTimeout(() => {
      setSalesData(null);
      setRecentOrders([]);
      setIsLoading(false);
    }, 1000);
  };

  useEffect(() => {
    refreshData();
    
    // Auto refresh data setiap 30 detik
    const interval = setInterval(refreshData, 30000);
    return () => clearInterval(interval);
  }, []);

  const handleMenuChange = (menu: MenuType) => {
    setActiveMenu(menu);
    setSidebarOpen(false); // Close sidebar on mobile after selection
  };

  const renderOverviewContent = () => {
    const overviewStatsData = {
      total_revenue: salesData?.totalRevenue || 0,
      total_products: salesData?.totalProducts || 0,
      total_orders: salesData?.totalOrders || 0,
      store_name: salesData?.storeName || ''
    };

    return (
      <div className="space-y-6">
        {/* Stats Cards */}
        <StatsCards menuType="overview" data={overviewStatsData} />

        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Dashboard Overview</h1>
            <p className="text-gray-600 mt-1">Selamat datang kembali! Berikut ringkasan toko Anda hari ini.</p>
          </div>
          <Button
            onClick={refreshData}
            disabled={isLoading}
            className="btn btn-outline"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
            {isLoading ? 'Loading...' : 'Refresh Data'}
          </Button>
        </div>

        {/* Summary Table */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="px-6 py-5 border-b border-gray-100 bg-gradient-to-r from-blue-50 to-indigo-50">
            <h3 className="text-xl font-semibold text-gray-900 flex items-center">
              <div className="w-2 h-6 bg-blue-500 rounded-full mr-3"></div>
              Ringkasan Statistik
            </h3>
          </div>
          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-green-50 rounded-lg border border-green-100">
                  <div className="flex items-center">
                    <div className="w-3 h-3 bg-green-500 rounded-full mr-3"></div>
                    <span className="font-medium text-gray-700">Total Pendapatan</span>
                  </div>
                  <span className="text-xl font-bold text-green-600">
                    {formatCurrency(salesData?.totalRevenue || 0)}
                  </span>
                </div>
                <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg border border-blue-100">
                  <div className="flex items-center">
                    <div className="w-3 h-3 bg-blue-500 rounded-full mr-3"></div>
                    <span className="font-medium text-gray-700">Total Pesanan</span>
                  </div>
                  <span className="text-xl font-bold text-blue-600">{salesData?.totalOrders || 0}</span>
                </div>
              </div>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-purple-50 rounded-lg border border-purple-100">
                  <div className="flex items-center">
                    <div className="w-3 h-3 bg-purple-500 rounded-full mr-3"></div>
                    <span className="font-medium text-gray-700">Total Produk</span>
                  </div>
                  <span className="text-xl font-bold text-purple-600">{salesData?.totalProducts || 0}</span>
                </div>
                <div className="flex items-center justify-between p-4 bg-indigo-50 rounded-lg border border-indigo-100">
                  <div className="flex items-center">
                    <div className="w-3 h-3 bg-indigo-500 rounded-full mr-3"></div>
                    <span className="font-medium text-gray-700">Nama Toko</span>
                  </div>
                  <span className="text-xl font-bold text-indigo-600">{salesData?.storeName || '-'}</span>
                </div>
              </div>
            </div>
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
                    <th className="text-right text-xs font-semibold">Total</th>
                    <th className="text-center text-xs font-semibold">Status</th>
                    <th className="text-center text-xs font-semibold">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {recentOrders.map((order) => (
                    <tr key={order.id}>
                      <td className="font-medium text-primary text-xs text-center">{order.id}</td>
                      <td className="text-xs text-center truncate max-w-[100px]">{order.customer}</td>
                      <td className="text-xs text-right truncate max-w-[120px]">{order.products}</td>
                      <td className="font-semibold text-xs text-right">{formatCurrency(order.total)}</td>
                      <td className="text-center">{getStatusBadge(order.status)}</td>
                      <td className="text-center">
                        <Button className="btn btn-ghost btn-xs">
                          <Eye className="w-3 h-3" />
                        </Button>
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
                <p className="mt-1 text-sm text-gray-500">Belum ada pesanan masuk hari ini.</p>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderContent = () => {
    switch (activeMenu) {
      case 'overview':
        return renderOverviewContent();
      case 'produk':
        return <ProdukContent />;
      case 'pesanan':
        return <PesananContent />;
      case 'penghasilan':
        return <PenghasilanContent />;
      case 'pengaturan':
        return <PengaturanContent />;
      default:
        return renderOverviewContent();
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Sidebar */}
      <Sidebar 
        isOpen={sidebarOpen}
        onToggle={() => setSidebarOpen(!sidebarOpen)}
        activeMenu={activeMenu}
        onMenuChange={handleMenuChange}
        storeData={{
          store_name: "Toko Elektronik Maju",
          rating: 4.8
        }}
      />

      {/* Overlay for mobile */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <div className="flex">
        {/* Main Content */}
        <div className="flex-1 ml-64 pt-8 pr-8 pb-8 pl-8">
          {/* Mobile Header */}
          <div className="lg:hidden bg-white shadow-sm border-b border-gray-200 px-4 py-3 mb-6 -mx-8">
            <div className="flex items-center justify-between">
              <button
                onClick={() => setSidebarOpen(true)}
                className="p-2 rounded-md text-gray-600 hover:text-gray-900 hover:bg-gray-100"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              </button>
              <h1 className="text-lg font-semibold text-gray-900">Seller Dashboard</h1>
              <div className="w-8"></div>
            </div>
          </div>

          {/* API Error Alert */}
          {apiError && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
              <div className="flex items-center">
                <AlertCircle className="w-5 h-5 text-red-600 mr-3" />
                <span className="text-red-800">{apiError}</span>
              </div>
            </div>
          )}

          {/* Render Content */}
          {renderContent()}
        </div>
      </div>
    </div>
  );
}