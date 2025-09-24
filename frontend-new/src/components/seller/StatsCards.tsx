'use client';

import React from 'react';
import { 
  DollarSign, 
  Package, 
  ShoppingCart, 
  TrendingUp,
  TrendingDown,
  Users,
  Star,
  Eye,
  AlertCircle
} from 'lucide-react';

interface StatCard {
  title: string;
  value: string | number;
  description: string;
  icon: React.ComponentType<any>;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  color: 'primary' | 'secondary' | 'accent' | 'success' | 'warning' | 'error';
}

interface StatsCardsProps {
  menuType: 'overview' | 'produk' | 'pesanan' | 'penghasilan' | 'pengaturan';
  data?: any;
}

const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
};

export default function StatsCards({ menuType, data }: StatsCardsProps) {
  const getStatsForMenu = (): StatCard[] => {
    switch (menuType) {
      case 'overview':
        return [
          {
            title: 'Total Pendapatan',
            value: formatCurrency(data?.total_revenue || 0),
            description: 'Pendapatan bulan ini',
            icon: DollarSign,
            trend: { value: 0, isPositive: true },
            color: 'success'
          },
          {
            title: 'Total Pesanan',
            value: data?.total_orders || 0,
            description: 'Pesanan bulan ini',
            icon: ShoppingCart,
            trend: { value: 0, isPositive: true },
            color: 'primary'
          },
          {
            title: 'Produk Aktif',
            value: data?.active_products || 0,
            description: 'Produk yang tersedia',
            icon: Package,
            color: 'secondary'
          },
          {
            title: 'Rating Toko',
            value: `${data?.store_rating || 0}/5`,
            description: 'Rating dari pelanggan',
            icon: Star,
            color: 'accent'
          }
        ];
      
      case 'produk':
        return [
          {
            title: 'Total Produk',
            value: data?.total_products || 0,
            description: 'Semua produk di toko',
            icon: Package,
            color: 'primary'
          },
          {
            title: 'Produk Aktif',
            value: data?.active_products || 0,
            description: 'Produk yang tersedia',
            icon: Eye,
            color: 'success'
          },
          {
            title: 'Stok Rendah',
            value: data?.low_stock || 0,
            description: 'Produk dengan stok < 10',
            icon: AlertCircle,
            color: 'warning'
          },
          {
            title: 'Total Terjual',
            value: data?.total_sold || 0,
            description: 'Produk terjual bulan ini',
            icon: TrendingUp,
            trend: { value: 0, isPositive: true },
            color: 'accent'
          }
        ];
      
      case 'pesanan':
        return [
          {
            title: 'Pesanan Baru',
            value: data?.new_orders || 0,
            description: 'Menunggu konfirmasi',
            icon: ShoppingCart,
            color: 'warning'
          },
          {
            title: 'Sedang Diproses',
            value: data?.processing_orders || 0,
            description: 'Pesanan dalam proses',
            icon: Package,
            color: 'primary'
          },
          {
            title: 'Selesai',
            value: data?.completed_orders || 0,
            description: 'Pesanan selesai',
            icon: TrendingUp,
            color: 'success'
          },
          {
            title: 'Total Pesanan',
            value: data?.total_orders || 0,
            description: 'Semua pesanan',
            icon: Users,
            color: 'secondary'
          }
        ];
      
      case 'penghasilan':
        return [
          {
            title: 'Pendapatan Hari Ini',
            value: formatCurrency(data?.daily_revenue || 0),
            description: 'Pendapatan hari ini',
            icon: DollarSign,
            trend: { value: 0, isPositive: true },
            color: 'success'
          },
          {
            title: 'Pendapatan Bulan Ini',
            value: formatCurrency(data?.monthly_revenue || 0),
            description: 'Total bulan ini',
            icon: TrendingUp,
            trend: { value: 0, isPositive: true },
            color: 'primary'
          },
          {
            title: 'Komisi Platform',
            value: formatCurrency(data?.platform_fee || 0),
            description: '5% dari total penjualan',
            icon: AlertCircle,
            color: 'warning'
          },
          {
            title: 'Pendapatan Bersih',
            value: formatCurrency(data?.net_revenue || 0),
            description: 'Setelah dipotong komisi',
            icon: Star,
            color: 'accent'
          }
        ];
      
      case 'pengaturan':
        return [
          {
            title: 'Profil Toko',
            value: data?.profile_completion || '0%',
            description: 'Kelengkapan profil',
            icon: Users,
            color: 'primary'
          },
          {
            title: 'Verifikasi',
            value: data?.verification_status || 'Belum Terverifikasi',
            description: 'Status verifikasi',
            icon: Star,
            color: 'success'
          },
          {
            title: 'Notifikasi Aktif',
            value: data?.active_notifications || 0,
            description: 'Pengaturan notifikasi',
            icon: AlertCircle,
            color: 'warning'
          },
          {
            title: 'Keamanan',
            value: data?.security_score || 'Perlu Ditingkatkan',
            description: 'Skor keamanan akun',
            icon: Package,
            color: 'accent'
          }
        ];
      
      default:
        return [];
    }
  };

  const stats = getStatsForMenu();

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {stats.map((stat, index) => {
          const getValueColor = () => {
            switch (stat.color) {
              case 'success': return 'text-green-600';
              case 'primary': return 'text-blue-600';
              case 'warning': return 'text-yellow-600';
              case 'secondary': return 'text-purple-600';
              case 'accent': return 'text-indigo-600';
              default: return 'text-blue-600';
            }
          };

          return (
            <div key={index} className={`text-left ${index < stats.length - 1 ? 'border-r border-gray-200 pr-4' : ''}`}>
              <div className={`text-2xl font-bold ${getValueColor()}`}>
                {stat.value}
              </div>
              <div className="text-sm text-black mt-1">
                {stat.title}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}