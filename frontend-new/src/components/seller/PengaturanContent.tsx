'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import StatsCards from './StatsCards';
import { 
  Settings, 
  User, 
  Store, 
  Bell, 
  Shield, 
  CreditCard,
  Truck,
  Save,
  RefreshCw,
  Eye,
  EyeOff,
  Camera,
  MapPin
} from 'lucide-react';

interface SellerProfile {
  store_name: string;
  owner_name: string;
  email: string;
  phone: string;
  address: string;
  description: string;
  logo: string;
  banner: string;
  is_verified: boolean;
  rating: number;
  total_reviews: number;
}

interface NotificationSettings {
  email_orders: boolean;
  email_promotions: boolean;
  sms_orders: boolean;
  push_notifications: boolean;
}

interface SecuritySettings {
  two_factor_enabled: boolean;
  login_alerts: boolean;
  password_last_changed: string;
}

export default function PengaturanContent() {
  const [profile, setProfile] = useState<SellerProfile | null>(null);
  const [notifications, setNotifications] = useState<NotificationSettings | null>(null);
  const [security, setSecurity] = useState<SecuritySettings | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState('profile');
  const [showPassword, setShowPassword] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Mock data
  const mockProfile: SellerProfile = {
    store_name: 'Toko Elektronik Maju',
    owner_name: 'Ahmad Rizki',
    email: 'ahmad@tokoelek.com',
    phone: '081234567890',
    address: 'Jl. Sudirman No. 123, Jakarta Pusat, DKI Jakarta 10110',
    description: 'Toko elektronik terpercaya dengan pengalaman lebih dari 10 tahun. Menyediakan berbagai produk elektronik berkualitas dengan harga terjangkau.',
    logo: '/images/default-avatar.svg',
    banner: '/images/default-product.svg',
    is_verified: true,
    rating: 4.8,
    total_reviews: 1247
  };

  const mockNotifications: NotificationSettings = {
    email_orders: true,
    email_promotions: false,
    sms_orders: true,
    push_notifications: true
  };

  const mockSecurity: SecuritySettings = {
    two_factor_enabled: false,
    login_alerts: true,
    password_last_changed: '2024-01-01'
  };

  const refreshData = useCallback(() => {
    setIsLoading(true);
    setTimeout(() => {
      setProfile(mockProfile);
      setNotifications(mockNotifications);
      setSecurity(mockSecurity);
      setIsLoading(false);
    }, 1000);
  }, []);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  const handleSave = async () => {
    setIsSaving(true);
    // Simulate API call
    setTimeout(() => {
      setIsSaving(false);
      toast.success('Berhasil Disimpan', 'Pengaturan berhasil disimpan!');
    }, 1500);
  };

  const statsData = {
    profile_completion: 85,
    security_score: security?.two_factor_enabled ? 95 : 70,
    verification_status: profile?.is_verified ? 'verified' : 'pending',
    last_login: '2024-01-15'
  };

  const tabs = [
    { id: 'profile', label: 'Profil Toko', icon: Store },
    { id: 'notifications', label: 'Notifikasi', icon: Bell },
    { id: 'security', label: 'Keamanan', icon: Shield },
    { id: 'payment', label: 'Pembayaran', icon: CreditCard },
    { id: 'shipping', label: 'Pengiriman', icon: Truck }
  ];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="w-8 h-8 animate-spin text-primary" />
        <span className="ml-2">Memuat pengaturan...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Pengaturan Toko</h1>
          <p className="text-gray-600 mt-1">Kelola profil dan pengaturan toko Anda</p>
        </div>
        <Button
          onClick={handleSave}
          disabled={isSaving}
          className="btn btn-primary"
        >
          <Save className={`w-4 h-4 mr-2 ${isSaving ? 'animate-spin' : ''}`} />
          {isSaving ? 'Menyimpan...' : 'Simpan Perubahan'}
        </Button>
      </div>

      {/* Stats Cards */}
      <StatsCards menuType="pengaturan" data={statsData} />

      {/* Tabs */}
      <div className="bg-white rounded-lg shadow">
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8 px-6">
            {tabs.map((tab) => {
              const IconComponent = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`py-4 px-1 border-b-2 font-medium text-sm flex items-center space-x-2 ${
                    activeTab === tab.id
                      ? 'border-primary text-primary'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <IconComponent className="w-4 h-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-6">
          {/* Profile Tab */}
          {activeTab === 'profile' && profile && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <label className="label">
                      <span className="label-text">Nama Toko</span>
                    </label>
                    <input
                      type="text"
                      value={profile.store_name}
                      onChange={(e) => setProfile({...profile, store_name: e.target.value})}
                      className="input input-bordered w-full"
                    />
                  </div>
                  <div>
                    <label className="label">
                      <span className="label-text">Nama Pemilik</span>
                    </label>
                    <input
                      type="text"
                      value={profile.owner_name}
                      onChange={(e) => setProfile({...profile, owner_name: e.target.value})}
                      className="input input-bordered w-full"
                    />
                  </div>
                  <div>
                    <label className="label">
                      <span className="label-text">Email</span>
                    </label>
                    <input
                      type="email"
                      value={profile.email}
                      onChange={(e) => setProfile({...profile, email: e.target.value})}
                      className="input input-bordered w-full"
                    />
                  </div>
                  <div>
                    <label className="label">
                      <span className="label-text">Nomor Telepon</span>
                    </label>
                    <input
                      type="tel"
                      value={profile.phone}
                      onChange={(e) => setProfile({...profile, phone: e.target.value})}
                      className="input input-bordered w-full"
                    />
                  </div>
                </div>
                
                <div className="space-y-4">
                  <div>
                    <label className="label">
                      <span className="label-text">Alamat Toko</span>
                    </label>
                    <textarea
                      value={profile.address}
                      onChange={(e) => setProfile({...profile, address: e.target.value})}
                      className="textarea textarea-bordered w-full h-24"
                    />
                  </div>
                  <div>
                    <label className="label">
                      <span className="label-text">Deskripsi Toko</span>
                    </label>
                    <textarea
                      value={profile.description}
                      onChange={(e) => setProfile({...profile, description: e.target.value})}
                      className="textarea textarea-bordered w-full h-32"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="label">
                    <span className="label-text">Logo Toko</span>
                  </label>
                  <div className="flex items-center space-x-4">
                    <div className="avatar">
                      <div className="w-20 h-20 rounded-lg">
                        <img src={profile.logo} alt="Logo" />
                      </div>
                    </div>
                    <Button className="btn btn-outline btn-sm">
                      <Camera className="w-4 h-4 mr-2" />
                      Ubah Logo
                    </Button>
                  </div>
                </div>
                
                <div>
                  <label className="label">
                    <span className="label-text">Status Verifikasi</span>
                  </label>
                  <div className="flex items-center space-x-2">
                    {profile.is_verified ? (
                      <div className="badge badge-success gap-2">
                        <Shield className="w-3 h-3" />
                        Terverifikasi
                      </div>
                    ) : (
                      <div className="badge badge-warning gap-2">
                        <Shield className="w-3 h-3" />
                        Menunggu Verifikasi
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Notifications Tab */}
          {activeTab === 'notifications' && notifications && (
            <div className="space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-medium">Notifikasi Email Pesanan</h3>
                    <p className="text-sm text-gray-500">Terima email saat ada pesanan baru</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={notifications.email_orders}
                    onChange={(e) => setNotifications({...notifications, email_orders: e.target.checked})}
                    className="toggle toggle-primary"
                  />
                </div>
                
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-medium">Email Promosi</h3>
                    <p className="text-sm text-gray-500">Terima email tentang promosi dan penawaran</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={notifications.email_promotions}
                    onChange={(e) => setNotifications({...notifications, email_promotions: e.target.checked})}
                    className="toggle toggle-primary"
                  />
                </div>
                
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-medium">SMS Pesanan</h3>
                    <p className="text-sm text-gray-500">Terima SMS saat ada pesanan baru</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={notifications.sms_orders}
                    onChange={(e) => setNotifications({...notifications, sms_orders: e.target.checked})}
                    className="toggle toggle-primary"
                  />
                </div>
                
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-medium">Push Notifications</h3>
                    <p className="text-sm text-gray-500">Terima notifikasi push di browser</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={notifications.push_notifications}
                    onChange={(e) => setNotifications({...notifications, push_notifications: e.target.checked})}
                    className="toggle toggle-primary"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Security Tab */}
          {activeTab === 'security' && security && (
            <div className="space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-medium">Autentikasi Dua Faktor</h3>
                    <p className="text-sm text-gray-500">Tambahkan lapisan keamanan ekstra</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={security.two_factor_enabled}
                    onChange={(e) => setSecurity({...security, two_factor_enabled: e.target.checked})}
                    className="toggle toggle-primary"
                  />
                </div>
                
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-medium">Alert Login</h3>
                    <p className="text-sm text-gray-500">Notifikasi saat ada login dari perangkat baru</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={security.login_alerts}
                    onChange={(e) => setSecurity({...security, login_alerts: e.target.checked})}
                    className="toggle toggle-primary"
                  />
                </div>
              </div>

              <div className="border-t pt-6">
                <h3 className="font-medium mb-4">Ubah Password</h3>
                <div className="space-y-4 max-w-md">
                  <div>
                    <label className="label">
                      <span className="label-text">Password Baru</span>
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        className="input input-bordered w-full pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 transform -translate-y-1/2"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="label">
                      <span className="label-text">Konfirmasi Password</span>
                    </label>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="input input-bordered w-full"
                    />
                  </div>
                  <Button className="btn btn-primary btn-sm">
                    Ubah Password
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Payment Tab */}
          {activeTab === 'payment' && (
            <div className="space-y-6">
              <div className="text-center py-8">
                <CreditCard className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-2 text-sm font-medium text-gray-900">Pengaturan Pembayaran</h3>
                <p className="mt-1 text-sm text-gray-500">
                  Fitur ini akan segera tersedia
                </p>
              </div>
            </div>
          )}

          {/* Shipping Tab */}
          {activeTab === 'shipping' && (
            <div className="space-y-6">
              <div className="text-center py-8">
                <Truck className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-2 text-sm font-medium text-gray-900">Pengaturan Pengiriman</h3>
                <p className="mt-1 text-sm text-gray-500">
                  Fitur ini akan segera tersedia
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}