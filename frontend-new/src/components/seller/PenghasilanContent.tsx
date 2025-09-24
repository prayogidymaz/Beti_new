'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import StatsCards from './StatsCards';
import { 
  DollarSign, 
  TrendingUp, 
  TrendingDown, 
  Calendar,
  Download,
  RefreshCw,
  BarChart3,
  PieChart
} from 'lucide-react';

interface EarningsData {
  date: string;
  revenue: number;
  orders: number;
  commission: number;
  net_earnings: number;
}

interface MonthlyStats {
  month: string;
  revenue: number;
  growth: number;
}

export default function PenghasilanContent() {
  const [earningsData, setEarningsData] = useState<EarningsData[]>([]);
  const [monthlyStats, setMonthlyStats] = useState<MonthlyStats[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [selectedPeriod, setSelectedPeriod] = useState('7days');

  // No dummy data - earnings will be loaded from API or context

  const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const refreshData = useCallback(() => {
    setIsLoading(true);
    setTimeout(() => {
      setEarningsData([]);
      setMonthlyStats([]);
      setIsLoading(false);
      setApiError(null);
    }, 1000);
  }, []);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  const filteredData = useMemo(() => {
    const days = selectedPeriod === '7days' ? 7 : selectedPeriod === '30days' ? 30 : 90;
    return earningsData.slice(0, days);
  }, [earningsData, selectedPeriod]);

  const totalStats = useMemo(() => {
    const total_revenue = filteredData.reduce((sum, item) => sum + item.revenue, 0);
    const total_orders = filteredData.reduce((sum, item) => sum + item.orders, 0);
    const total_commission = filteredData.reduce((sum, item) => sum + item.commission, 0);
    const net_earnings = filteredData.reduce((sum, item) => sum + item.net_earnings, 0);

    return {
      total_revenue,
      total_orders,
      total_commission,
      net_earnings
    };
  }, [filteredData]);

  const averageOrderValue = totalStats.total_orders > 0 ? totalStats.total_revenue / totalStats.total_orders : 0;

  const statsData = {
    total_revenue: totalStats.total_revenue,
    net_earnings: totalStats.net_earnings,
    total_commission: totalStats.total_commission,
    average_order: averageOrderValue
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Laporan Penghasilan</h1>
          <p className="text-gray-600 mt-1">Pantau pendapatan dan komisi dari penjualan</p>
        </div>
        <div className="flex space-x-3">
          <Button
            onClick={refreshData}
            disabled={isLoading}
            className="btn btn-outline"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
            {isLoading ? 'Loading...' : 'Refresh'}
          </Button>
          <Button className="btn btn-primary">
            <Download className="w-4 h-4 mr-2" />
            Export
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <StatsCards menuType="penghasilan" data={statsData} />

      {/* Period Filter */}
      <div className="bg-white p-4 rounded-lg shadow">
        <div className="flex items-center gap-4">
          <span className="font-medium">Periode:</span>
          <select
            value={selectedPeriod}
            onChange={(e) => setSelectedPeriod(e.target.value)}
            className="select select-bordered"
          >
            <option value="7days">7 Hari Terakhir</option>
            <option value="30days">30 Hari Terakhir</option>
            <option value="90days">90 Hari Terakhir</option>
          </select>
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Daily Revenue Chart */}
        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-medium text-gray-900">Pendapatan Harian</h3>
            <BarChart3 className="w-5 h-5 text-gray-400" />
          </div>
          <div className="space-y-3">
            {filteredData.map((item, index) => (
              <div key={index} className="flex items-center justify-between">
                <span className="text-sm text-gray-600">
                  {new Date(item.date).toLocaleDateString('id-ID')}
                </span>
                <div className="flex items-center space-x-2">
                  <div className="w-32 bg-gray-200 rounded-full h-2">
                    <div 
                      className="bg-primary h-2 rounded-full" 
                      style={{ 
                        width: `${(item.revenue / Math.max(...filteredData.map(d => d.revenue))) * 100}%` 
                      }}
                    ></div>
                  </div>
                  <span className="text-sm font-medium w-24 text-right">
                    {formatCurrency(item.revenue)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Monthly Growth */}
        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-medium text-gray-900">Pertumbuhan Bulanan</h3>
            <TrendingUp className="w-5 h-5 text-gray-400" />
          </div>
          <div className="space-y-3">
            {monthlyStats.length > 0 ? (
              monthlyStats.map((item, index) => (
                <div key={index} className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">{item.month}</span>
                  <div className="flex items-center space-x-2">
                    <span className="text-sm font-medium">
                      {formatCurrency(item.revenue)}
                    </span>
                    <div className={`flex items-center ${item.growth >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {item.growth >= 0 ? (
                        <TrendingUp className="w-4 h-4" />
                      ) : (
                        <TrendingDown className="w-4 h-4" />
                      )}
                      <span className="text-sm font-medium ml-1">
                        {Math.abs(item.growth)}%
                      </span>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8">
                <div className="text-gray-400 mb-2">
                  <BarChart3 className="w-12 h-12 mx-auto" />
                </div>
                <p className="text-gray-500 text-sm">Belum ada data pertumbuhan bulanan</p>
                <p className="text-gray-400 text-xs mt-1">Data akan muncul setelah ada transaksi</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Detailed Earnings Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">
            Detail Penghasilan ({filteredData.length} hari)
          </h3>
        </div>
        
        {filteredData.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="table w-full text-sm">
              <thead>
                <tr>
                  <th className="text-center text-xs font-semibold">Tanggal</th>
                  <th className="text-center text-xs font-semibold">Pendapatan Kotor</th>
                  <th className="text-center text-xs font-semibold">Jumlah Pesanan</th>
                  <th className="text-center text-xs font-semibold">Komisi Platform</th>
                  <th className="text-center text-xs font-semibold">Pendapatan Bersih</th>
                  <th className="text-center text-xs font-semibold">Rata-rata per Pesanan</th>
                </tr>
              </thead>
              <tbody>
                {filteredData.map((item, index) => (
                  <tr key={index}>
                    <td className="font-medium text-xs text-center">
                      {new Date(item.date).toLocaleDateString('id-ID', {
                        weekday: 'short',
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric'
                      })}
                    </td>
                    <td className="font-semibold text-green-600 text-xs text-center">
                      {formatCurrency(item.revenue)}
                    </td>
                    <td className="text-center">
                      <span className="px-2 py-1 border border-blue-500 text-blue-600 rounded-full text-xs font-medium bg-white">
                        {item.orders}
                      </span>
                    </td>
                    <td className="text-red-600 text-xs text-center">
                      -{formatCurrency(item.commission)}
                    </td>
                    <td className="font-semibold text-xs text-center">
                      {formatCurrency(item.net_earnings)}
                    </td>
                    <td className="text-xs text-center">
                      {formatCurrency(item.orders > 0 ? item.revenue / item.orders : 0)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-gray-50">
                  <th className="text-xs text-center">Total</th>
                  <th className="text-green-600 text-xs text-center">{formatCurrency(totalStats.total_revenue)}</th>
                  <th className="text-center">
                    <span className="px-2 py-1 border border-blue-500 text-blue-600 rounded-full text-xs font-medium bg-white">
                      {totalStats.total_orders}
                    </span>
                  </th>
                  <th className="text-red-600 text-xs text-center">-{formatCurrency(totalStats.total_commission)}</th>
                  <th className="font-bold text-xs text-center">{formatCurrency(totalStats.net_earnings)}</th>
                  <th className="text-xs text-center">{formatCurrency(averageOrderValue)}</th>
                </tr>
              </tfoot>
            </table>
          </div>
        ) : (
          <div className="px-6 py-8">
            <div className="text-center">
              <DollarSign className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">Tidak ada data penghasilan</h3>
              <p className="mt-1 text-sm text-gray-500">
                Belum ada transaksi dalam periode yang dipilih
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}