'use client';

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { 
  Bell, 
  Package, 
  ShoppingCart, 
  MessageCircle, 
  Star,
  Check,
  Trash2,
  Filter,
  MoreVertical
} from 'lucide-react';

interface Notification {
  id: string;
  type: 'order' | 'message' | 'review' | 'system';
  title: string;
  message: string;
  time: string;
  read: boolean;
  icon: React.ReactNode;
}

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([
    {
      id: '1',
      type: 'order',
      title: 'Pesanan Baru',
      message: 'Anda mendapat pesanan baru untuk iPhone 15 Pro Max',
      time: '2 menit yang lalu',
      read: false,
      icon: <Package className="w-5 h-5 text-blue-600" />
    },
    {
      id: '2',
      type: 'message',
      title: 'Pesan Baru',
      message: 'Pembeli bertanya tentang ketersediaan produk',
      time: '15 menit yang lalu',
      read: false,
      icon: <MessageCircle className="w-5 h-5 text-green-600" />
    },
    {
      id: '3',
      type: 'review',
      title: 'Review Baru',
      message: 'Anda mendapat review 5 bintang untuk produk Laptop Gaming',
      time: '1 jam yang lalu',
      read: true,
      icon: <Star className="w-5 h-5 text-yellow-600" />
    },
    {
      id: '4',
      type: 'system',
      title: 'Pembaruan Sistem',
      message: 'Fitur chat real-time telah diperbarui',
      time: '3 jam yang lalu',
      read: true,
      icon: <Bell className="w-5 h-5 text-purple-600" />
    }
  ]);

  const [filter, setFilter] = useState<'all' | 'unread' | 'order' | 'message' | 'review' | 'system'>('all');

  const filteredNotifications = notifications.filter(notification => {
    if (filter === 'all') return true;
    if (filter === 'unread') return !notification.read;
    return notification.type === filter;
  });

  const unreadCount = notifications.filter(n => !n.read).length;

  const markAsRead = (id: string) => {
    setNotifications(prev => 
      prev.map(notification => 
        notification.id === id 
          ? { ...notification, read: true }
          : notification
      )
    );
  };

  const markAllAsRead = () => {
    setNotifications(prev => 
      prev.map(notification => ({ ...notification, read: true }))
    );
  };

  const deleteNotification = (id: string) => {
    setNotifications(prev => prev.filter(notification => notification.id !== id));
  };

  const getFilterButtons = () => [
    { key: 'all', label: 'Semua', count: notifications.length },
    { key: 'unread', label: 'Belum Dibaca', count: unreadCount },
    { key: 'order', label: 'Pesanan', count: notifications.filter(n => n.type === 'order').length },
    { key: 'message', label: 'Pesan', count: notifications.filter(n => n.type === 'message').length },
    { key: 'review', label: 'Review', count: notifications.filter(n => n.type === 'review').length },
    { key: 'system', label: 'Sistem', count: notifications.filter(n => n.type === 'system').length }
  ];

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 flex items-center">
              <Bell className="w-8 h-8 mr-3 text-blue-600" />
              Notifikasi
            </h1>
            <p className="text-gray-600 mt-1">
              {unreadCount > 0 ? `${unreadCount} notifikasi belum dibaca` : 'Semua notifikasi sudah dibaca'}
            </p>
          </div>
          
          {unreadCount > 0 && (
            <Button
              onClick={markAllAsRead}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center"
            >
              <Check className="w-4 h-4 mr-2" />
              Tandai Semua Dibaca
            </Button>
          )}
        </div>

        {/* Filter Buttons */}
        <div className="flex flex-wrap gap-2 mb-6">
          {getFilterButtons().map(({ key, label, count }) => (
            <Button
              key={key}
              onClick={() => setFilter(key as any)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                filter === key
                  ? 'bg-blue-600 text-white'
                  : 'bg-white text-gray-600 border border-gray-300 hover:bg-gray-50'
              }`}
            >
              {label} ({count})
            </Button>
          ))}
        </div>

        {/* Notifications List */}
        <div className="space-y-4">
          {filteredNotifications.length === 0 ? (
            <Card>
              <CardContent className="text-center py-12">
                <Bell className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">Tidak ada notifikasi</h3>
                <p className="text-gray-600">
                  {filter === 'all' 
                    ? 'Anda belum memiliki notifikasi apapun'
                    : `Tidak ada notifikasi untuk filter "${getFilterButtons().find(f => f.key === filter)?.label}"`
                  }
                </p>
              </CardContent>
            </Card>
          ) : (
            filteredNotifications.map((notification) => (
              <Card 
                key={notification.id}
                className={`transition-all hover:shadow-md ${
                  !notification.read ? 'border-l-4 border-l-blue-500 bg-blue-50' : ''
                }`}
              >
                <CardContent className="p-6">
                  <div className="flex items-start justify-between">
                    <div className="flex items-start space-x-4 flex-1">
                      <div className="flex-shrink-0">
                        {notification.icon}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center space-x-2 mb-1">
                          <h3 className="text-lg font-semibold text-gray-900">
                            {notification.title}
                          </h3>
                          {!notification.read && (
                            <span className="w-2 h-2 bg-blue-600 rounded-full"></span>
                          )}
                        </div>
                        <p className="text-gray-600 mb-2">{notification.message}</p>
                        <p className="text-sm text-gray-500">{notification.time}</p>
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-2 ml-4">
                      {!notification.read && (
                        <Button
                          onClick={() => markAsRead(notification.id)}
                          className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          title="Tandai sudah dibaca"
                        >
                          <Check className="w-4 h-4" />
                        </Button>
                      )}
                      <Button
                        onClick={() => deleteNotification(notification.id)}
                        className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        title="Hapus notifikasi"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
  );
}