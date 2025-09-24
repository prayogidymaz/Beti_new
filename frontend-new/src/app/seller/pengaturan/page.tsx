'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { 
  Settings, 
  User, 
  Store,
  CreditCard,
  Bell,
  Shield,
  Eye,
  EyeOff,
  Save,
  RefreshCw,
  AlertCircle,
  CheckCircle,
  Camera,
  MapPin,
  Phone,
  Mail,
  Globe,
  Clock
} from 'lucide-react';

interface SellerProfile {
  id: number;
  username: string;
  email: string;
  phone: string;
  store_name: string;
  store_description: string;
  store_address: string;
  store_city: string;
  store_province: string;
  store_postal_code: string;
  store_logo?: string;
  store_banner?: string;
  business_hours: {
    open: string;
    close: string;
    days: string[];
  };
  social_media: {
    instagram?: string;
    facebook?: string;
    twitter?: string;
    website?: string;
  };
}

interface NotificationSettings {
  email_orders: boolean;
  email_messages: boolean;
  email_reviews: boolean;
  email_promotions: boolean;
  push_orders: boolean;
  push_messages: boolean;
  push_reviews: boolean;
  push_promotions: boolean;
}

interface BankAccount {
  id: number;
  bank_name: string;
  account_number: string;
  account_holder: string;
  is_primary: boolean;
}

export default function SellerPengaturanPage() {
  const [profile, setProfile] = useState<SellerProfile | null>(null);
  const [notifications, setNotifications] = useState<NotificationSettings | null>(null);
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'profile' | 'notifications' | 'payment' | 'security'>('profile');
  const [showPassword, setShowPassword] = useState(false);
  const [passwords, setPasswords] = useState({
    current: '',
    new: '',
    confirm: ''
  });

  // No dummy data - will be loaded from API

  const refreshData = () => {
    setIsLoading(true);
    setApiError(null);
    
    // Simulate API call - no dummy data
    setTimeout(() => {
      setProfile(null);
      setNotifications(null);
      setBankAccounts([]);
      setIsLoading(false);
    }, 1000);
  };

  useEffect(() => {
    refreshData();
  }, []);

  const handleSaveProfile = () => {
    setIsSaving(true);
    setApiError(null);
    
    // Simulate API call
    setTimeout(() => {
      setIsSaving(false);
      setSuccessMessage('Profil berhasil diperbarui');
      setTimeout(() => setSuccessMessage(null), 3000);
    }, 1500);
  };

  const handleSaveNotifications = () => {
    setIsSaving(true);
    setApiError(null);
    
    // Simulate API call
    setTimeout(() => {
      setIsSaving(false);
      setSuccessMessage('Pengaturan notifikasi berhasil diperbarui');
      setTimeout(() => setSuccessMessage(null), 3000);
    }, 1500);
  };

  const handleChangePassword = () => {
    if (passwords.new !== passwords.confirm) {
      setApiError('Password baru dan konfirmasi password tidak cocok');
      return;
    }
    
    setIsSaving(true);
    setApiError(null);
    
    // Simulate API call
    setTimeout(() => {
      setIsSaving(false);
      setSuccessMessage('Password berhasil diubah');
      setPasswords({ current: '', new: '', confirm: '' });
      setTimeout(() => setSuccessMessage(null), 3000);
    }, 1500);
  };

  const tabs = [
    { id: 'profile', label: 'Profil Toko', icon: Store },
    { id: 'notifications', label: 'Notifikasi', icon: Bell },
    { id: 'payment', label: 'Pembayaran', icon: CreditCard },
    { id: 'security', label: 'Keamanan', icon: Shield }
  ];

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
              <h1 className="text-xl font-semibold text-gray-900">Pengaturan Toko</h1>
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
        {/* Success/Error Messages */}
        {successMessage && (
          <div className="mb-6 bg-green-50 border border-green-200 rounded-lg p-4">
            <div className="flex items-center">
              <CheckCircle className="w-5 h-5 text-green-600 mr-2" />
              <span className="text-green-800">{successMessage}</span>
            </div>
          </div>
        )}

        {apiError && (
          <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4">
            <div className="flex items-center">
              <AlertCircle className="w-5 h-5 text-red-600 mr-2" />
              <span className="text-red-800">{apiError}</span>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Sidebar Navigation */}
          <Card className="lg:col-span-1">
            <CardHeader>
              <CardTitle className="flex items-center">
                <Settings className="w-5 h-5 mr-2" />
                Pengaturan
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <nav className="space-y-1">
                {tabs.map((tab) => {
                  const Icon = tab.icon;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id as any)}
                      className={`w-full flex items-center px-4 py-3 text-left hover:bg-gray-50 ${
                        activeTab === tab.id 
                          ? 'bg-blue-50 text-blue-700 border-r-2 border-blue-700' 
                          : 'text-gray-700'
                      }`}
                    >
                      <Icon className="w-5 h-5 mr-3" />
                      {tab.label}
                    </button>
                  );
                })}
              </nav>
            </CardContent>
          </Card>

          {/* Content Area */}
          <div className="lg:col-span-3">
            {isLoading ? (
              <Card>
                <CardContent className="flex items-center justify-center py-12">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                  <span className="ml-2 text-gray-600">Memuat pengaturan...</span>
                </CardContent>
              </Card>
            ) : (
              <>
                {/* Profile Tab */}
                {activeTab === 'profile' && profile && (
                  <Card>
                    <CardHeader>
                      <CardTitle>Profil Toko</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      {/* Store Logo */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Logo Toko
                        </label>
                        <div className="flex items-center space-x-4">
                          <div className="w-20 h-20 bg-gray-200 rounded-lg flex items-center justify-center">
                            <Store className="w-8 h-8 text-gray-400" />
                          </div>
                          <Button variant="outline" size="sm">
                            <Camera className="w-4 h-4 mr-2" />
                            Ubah Logo
                          </Button>
                        </div>
                      </div>

                      {/* Basic Info */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Nama Toko
                          </label>
                          <input
                            type="text"
                            value={profile.store_name}
                            onChange={(e) => setProfile({...profile, store_name: e.target.value})}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Username
                          </label>
                          <input
                            type="text"
                            value={profile.username}
                            onChange={(e) => setProfile({...profile, username: e.target.value})}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Deskripsi Toko
                        </label>
                        <textarea
                          value={profile.store_description}
                          onChange={(e) => setProfile({...profile, store_description: e.target.value})}
                          rows={4}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>

                      {/* Contact Info */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            <Mail className="w-4 h-4 inline mr-1" />
                            Email
                          </label>
                          <input
                            type="email"
                            value={profile.email}
                            onChange={(e) => setProfile({...profile, email: e.target.value})}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            <Phone className="w-4 h-4 inline mr-1" />
                            Nomor Telepon
                          </label>
                          <input
                            type="tel"
                            value={profile.phone}
                            onChange={(e) => setProfile({...profile, phone: e.target.value})}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                        </div>
                      </div>

                      {/* Address */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          <MapPin className="w-4 h-4 inline mr-1" />
                          Alamat Toko
                        </label>
                        <input
                          type="text"
                          value={profile.store_address}
                          onChange={(e) => setProfile({...profile, store_address: e.target.value})}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 mb-2"
                        />
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                          <input
                            type="text"
                            placeholder="Kota"
                            value={profile.store_city}
                            onChange={(e) => setProfile({...profile, store_city: e.target.value})}
                            className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                          <input
                            type="text"
                            placeholder="Provinsi"
                            value={profile.store_province}
                            onChange={(e) => setProfile({...profile, store_province: e.target.value})}
                            className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                          <input
                            type="text"
                            placeholder="Kode Pos"
                            value={profile.store_postal_code}
                            onChange={(e) => setProfile({...profile, store_postal_code: e.target.value})}
                            className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                        </div>
                      </div>

                      {/* Business Hours */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          <Clock className="w-4 h-4 inline mr-1" />
                          Jam Operasional
                        </label>
                        <div className="grid grid-cols-2 gap-4 mb-2">
                          <input
                            type="time"
                            value={profile.business_hours.open}
                            onChange={(e) => setProfile({
                              ...profile, 
                              business_hours: {...profile.business_hours, open: e.target.value}
                            })}
                            className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                          <input
                            type="time"
                            value={profile.business_hours.close}
                            onChange={(e) => setProfile({
                              ...profile, 
                              business_hours: {...profile.business_hours, close: e.target.value}
                            })}
                            className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                        </div>
                        <p className="text-sm text-gray-600">
                          Hari operasional: {profile.business_hours.days.join(', ')}
                        </p>
                      </div>

                      {/* Social Media */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          <Globe className="w-4 h-4 inline mr-1" />
                          Media Sosial
                        </label>
                        <div className="space-y-2">
                          <input
                            type="text"
                            placeholder="Instagram (@username)"
                            value={profile.social_media.instagram || ''}
                            onChange={(e) => setProfile({
                              ...profile, 
                              social_media: {...profile.social_media, instagram: e.target.value}
                            })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                          <input
                            type="text"
                            placeholder="Facebook"
                            value={profile.social_media.facebook || ''}
                            onChange={(e) => setProfile({
                              ...profile, 
                              social_media: {...profile.social_media, facebook: e.target.value}
                            })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                          <input
                            type="url"
                            placeholder="Website (https://...)"
                            value={profile.social_media.website || ''}
                            onChange={(e) => setProfile({
                              ...profile, 
                              social_media: {...profile.social_media, website: e.target.value}
                            })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                        </div>
                      </div>

                      <div className="flex justify-end">
                        <Button onClick={handleSaveProfile} disabled={isSaving}>
                          {isSaving ? (
                            <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                          ) : (
                            <Save className="w-4 h-4 mr-2" />
                          )}
                          Simpan Perubahan
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Notifications Tab */}
                {activeTab === 'notifications' && notifications && (
                  <Card>
                    <CardHeader>
                      <CardTitle>Pengaturan Notifikasi</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      <div>
                        <h3 className="text-lg font-medium text-gray-900 mb-4">Notifikasi Email</h3>
                        <div className="space-y-3">
                          {[
                            { key: 'email_orders', label: 'Pesanan baru dan update status' },
                            { key: 'email_messages', label: 'Pesan dari pelanggan' },
                            { key: 'email_reviews', label: 'Review dan rating produk' },
                            { key: 'email_promotions', label: 'Promosi dan penawaran khusus' }
                          ].map((item) => (
                            <label key={item.key} className="flex items-center">
                              <input
                                type="checkbox"
                                checked={notifications[item.key as keyof NotificationSettings] as boolean}
                                onChange={(e) => setNotifications({
                                  ...notifications,
                                  [item.key]: e.target.checked
                                })}
                                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                              />
                              <span className="ml-2 text-sm text-gray-700">{item.label}</span>
                            </label>
                          ))}
                        </div>
                      </div>

                      <div>
                        <h3 className="text-lg font-medium text-gray-900 mb-4">Notifikasi Push</h3>
                        <div className="space-y-3">
                          {[
                            { key: 'push_orders', label: 'Pesanan baru dan update status' },
                            { key: 'push_messages', label: 'Pesan dari pelanggan' },
                            { key: 'push_reviews', label: 'Review dan rating produk' },
                            { key: 'push_promotions', label: 'Promosi dan penawaran khusus' }
                          ].map((item) => (
                            <label key={item.key} className="flex items-center">
                              <input
                                type="checkbox"
                                checked={notifications[item.key as keyof NotificationSettings] as boolean}
                                onChange={(e) => setNotifications({
                                  ...notifications,
                                  [item.key]: e.target.checked
                                })}
                                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                              />
                              <span className="ml-2 text-sm text-gray-700">{item.label}</span>
                            </label>
                          ))}
                        </div>
                      </div>

                      <div className="flex justify-end">
                        <Button onClick={handleSaveNotifications} disabled={isSaving}>
                          {isSaving ? (
                            <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                          ) : (
                            <Save className="w-4 h-4 mr-2" />
                          )}
                          Simpan Pengaturan
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Payment Tab */}
                {activeTab === 'payment' && (
                  <Card>
                    <CardHeader>
                      <CardTitle>Pengaturan Pembayaran</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      <div>
                        <div className="flex items-center justify-between mb-4">
                          <h3 className="text-lg font-medium text-gray-900">Rekening Bank</h3>
                          <Button size="sm">Tambah Rekening</Button>
                        </div>
                        <div className="space-y-4">
                          {bankAccounts.map((account) => (
                            <div key={account.id} className="border border-gray-200 rounded-lg p-4">
                              <div className="flex items-center justify-between">
                                <div>
                                  <h4 className="font-medium text-gray-900">{account.bank_name}</h4>
                                  <p className="text-sm text-gray-600">
                                    {account.account_number} - {account.account_holder}
                                  </p>
                                  {account.is_primary && (
                                    <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800 mt-1">
                                      Rekening Utama
                                    </span>
                                  )}
                                </div>
                                <div className="flex space-x-2">
                                  <Button variant="outline" size="sm">Edit</Button>
                                  {!account.is_primary && (
                                    <Button variant="outline" size="sm">Hapus</Button>
                                  )}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Security Tab */}
                {activeTab === 'security' && (
                  <Card>
                    <CardHeader>
                      <CardTitle>Keamanan Akun</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      <div>
                        <h3 className="text-lg font-medium text-gray-900 mb-4">Ubah Password</h3>
                        <div className="space-y-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Password Saat Ini
                            </label>
                            <div className="relative">
                              <input
                                type={showPassword ? 'text' : 'password'}
                                value={passwords.current}
                                onChange={(e) => setPasswords({...passwords, current: e.target.value})}
                                className="w-full px-3 py-2 pr-10 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                              />
                              <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute inset-y-0 right-0 pr-3 flex items-center"
                              >
                                {showPassword ? (
                                  <EyeOff className="h-4 w-4 text-gray-400" />
                                ) : (
                                  <Eye className="h-4 w-4 text-gray-400" />
                                )}
                              </button>
                            </div>
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Password Baru
                            </label>
                            <input
                              type={showPassword ? 'text' : 'password'}
                              value={passwords.new}
                              onChange={(e) => setPasswords({...passwords, new: e.target.value})}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Konfirmasi Password Baru
                            </label>
                            <input
                              type={showPassword ? 'text' : 'password'}
                              value={passwords.confirm}
                              onChange={(e) => setPasswords({...passwords, confirm: e.target.value})}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                          </div>
                        </div>
                        <div className="flex justify-end mt-4">
                          <Button onClick={handleChangePassword} disabled={isSaving}>
                            {isSaving ? (
                              <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                            ) : (
                              <Shield className="w-4 h-4 mr-2" />
                            )}
                            Ubah Password
                          </Button>
                        </div>
                      </div>

                      <div className="border-t pt-6">
                        <h3 className="text-lg font-medium text-gray-900 mb-4">Keamanan Tambahan</h3>
                        <div className="space-y-4">
                          <div className="flex items-center justify-between">
                            <div>
                              <h4 className="font-medium text-gray-900">Two-Factor Authentication</h4>
                              <p className="text-sm text-gray-600">Tambahkan lapisan keamanan ekstra untuk akun Anda</p>
                            </div>
                            <Button variant="outline" size="sm">Aktifkan</Button>
                          </div>
                          <div className="flex items-center justify-between">
                            <div>
                              <h4 className="font-medium text-gray-900">Login Alerts</h4>
                              <p className="text-sm text-gray-600">Dapatkan notifikasi saat ada login dari perangkat baru</p>
                            </div>
                            <Button variant="outline" size="sm">Kelola</Button>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}