'use client';

import React from 'react';
import Link from 'next/link';
import { 
  Store, 
  Package, 
  DollarSign, 
  PieChart,
  ShoppingCart,
  MessageCircle,
  Settings,
  X
} from 'lucide-react';

interface MenuItem {
  id: string;
  label: string;
  icon: React.ComponentType<any>;
}

interface SidebarProps {
  isOpen: boolean;
  onToggle: () => void;
  activeMenu: string;
  onMenuChange: (menu: string) => void;
  storeData?: {
    store_name: string;
    rating: number;
  };
}

const menuItems: MenuItem[] = [
  {
    id: 'overview',
    label: 'Overview',
    icon: PieChart
  },
  {
    id: 'produk',
    label: 'Produk',
    icon: Package
  },
  {
    id: 'pesanan',
    label: 'Pesanan',
    icon: ShoppingCart
  },
  {
    id: 'penghasilan',
    label: 'Penghasilan',
    icon: DollarSign
  },
  {
    id: 'pengaturan',
    label: 'Pengaturan',
    icon: Settings
  }
];

export default function Sidebar({ 
  isOpen, 
  onToggle, 
  activeMenu, 
  onMenuChange, 
  storeData 
}: SidebarProps) {
  return (
    <div className={`w-64 bg-white shadow-lg border-r border-gray-200 fixed left-0 top-0 bottom-0 overflow-y-auto transform ${isOpen ? 'translate-x-0' : '-translate-x-full'} transition-transform duration-300 ease-in-out lg:translate-x-0 z-50`}>
      {/* Header */}
      <div className="p-6">
        <div className="mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-sm">B</span>
              </div>
              <div>
                <h2 className="text-lg font-semibold text-gray-800">BETI</h2>
                <p className="text-xs text-gray-500">Seller Dashboard</p>
              </div>
            </div>
            <button
              onClick={onToggle}
              className="lg:hidden p-1 rounded-md text-gray-400 hover:text-gray-600"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="w-full h-px bg-gradient-to-r from-blue-500 to-purple-500 mt-4"></div>
        </div>

        {/* Navigation */}
        <nav>
          <ul className="space-y-1">
            {menuItems.map((item) => {
              const isActive = activeMenu === item.id;
              const IconComponent = item.icon;
              
              return (
                <li key={item.id}>
                  <button
                    onClick={() => onMenuChange(item.id)}
                    className={`w-full text-left px-4 py-3 rounded-lg transition-all duration-200 flex items-center space-x-3 ${
                      isActive
                        ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white shadow-md transform scale-105'
                        : 'text-gray-700 hover:bg-blue-50 hover:text-blue-700 hover:transform hover:scale-102'
                    }`}
                  >
                    <IconComponent className={`w-5 h-5 ${isActive ? 'text-white' : 'text-gray-400'}`} />
                    <span className="font-medium">{item.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>

      {/* Store Info */}
      <div className="absolute bottom-0 left-0 right-0 p-6 border-t border-gray-200 bg-white">
        <div className="flex items-center">
          <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-blue-600 rounded-lg flex items-center justify-center">
            <Store className="w-5 h-5 text-white" />
          </div>
          <div className="ml-3">
            <p className="text-sm font-medium text-gray-900">{storeData?.store_name || 'Toko Elektronik Maju'}</p>
            <p className="text-xs text-gray-500">Rating: ⭐ {storeData?.rating || 4.8}</p>
          </div>
        </div>
      </div>
    </div>
  );
}