'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  EnvelopeIcon,
  PhoneIcon,
  MapPinIcon
} from '@heroicons/react/24/outline';

export default function Footer() {
  const pathname = usePathname();
  const [shouldHideFooter, setShouldHideFooter] = useState(false);
  
  useEffect(() => {
    // Jangan tampilkan footer di halaman seller, orders, chat, cart, wishlist, notifications, settings, payment, dan product detail
    const hideFooter = pathname.startsWith('/seller') || 
                      pathname === '/orders' || 
                      pathname === '/chat' || 
                      pathname === '/cart' ||
                      pathname === '/wishlist' ||
                      pathname === '/notifications' ||
                      pathname === '/settings' ||
                      pathname.startsWith('/payment') ||
                      pathname.startsWith('/products/');
    setShouldHideFooter(hideFooter);
  }, [pathname]);
  
  if (shouldHideFooter) {
    return null;
  }
  const currentYear = new Date().getFullYear();

  const footerSections = [
    {
      title: 'Tentang BETI',
      links: [
        { name: 'Tentang Kami', href: '/about' },
        { name: 'Karir', href: '/careers' },
        { name: 'Press Release', href: '/press' },
        { name: 'Blog', href: '/blog' },
      ]
    },
    {
      title: 'Layanan Pelanggan',
      links: [
        { name: 'Pusat Bantuan', href: '/help' },
        { name: 'Cara Berbelanja', href: '/how-to-shop' },
        { name: 'Kebijakan Pengembalian', href: '/return-policy' },
        { name: 'Garansi', href: '/warranty' },
      ]
    },
    {
      title: 'Jelajahi',
      links: [
        { name: 'Semua Kategori', href: '/categories' },
        { name: 'Promo Hari Ini', href: '/promotions' },
        { name: 'Brand Terpopuler', href: '/brands' },
        { name: 'Produk Terlaris', href: '/bestsellers' },
      ]
    },
    {
      title: 'Keamanan & Privasi',
      links: [
        { name: 'Kebijakan Privasi', href: '/privacy' },
        { name: 'Syarat & Ketentuan', href: '/terms' },
        { name: 'Keamanan Data', href: '/security' },
        { name: 'Hak Kekayaan Intelektual', href: '/intellectual-property' },
      ]
    }
  ];

  const socialLinks = [
    { name: 'Facebook', href: '#', icon: '📘' },
    { name: 'Instagram', href: '#', icon: '📷' },
    { name: 'Twitter', href: '#', icon: '🐦' },
    { name: 'YouTube', href: '#', icon: '📺' },
    { name: 'TikTok', href: '#', icon: '🎵' },
  ];

  const paymentMethods = [
    { name: 'Visa', icon: '💳' },
    { name: 'Mastercard', icon: '💳' },
    { name: 'BCA', icon: '🏦' },
    { name: 'Mandiri', icon: '🏦' },
    { name: 'BNI', icon: '🏦' },
    { name: 'BRI', icon: '🏦' },
    { name: 'GoPay', icon: '📱' },
    { name: 'OVO', icon: '📱' },
    { name: 'DANA', icon: '📱' },
  ];

  const shippingPartners = [
    { name: 'JNE', icon: '📦' },
    { name: 'J&T Express', icon: '📦' },
    { name: 'SiCepat', icon: '📦' },
    { name: 'Anteraja', icon: '📦' },
    { name: 'Pos Indonesia', icon: '📦' },
  ];

  return (
    <footer className="bg-gray-900 text-white">
      {/* Main Footer Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8">
          {/* Company Info */}
          <div className="lg:col-span-1">
            <div className="flex items-center space-x-2 mb-4">
              <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-lg">B</span>
              </div>
              <span className="text-xl font-bold">BETI</span>
            </div>
            <p className="text-gray-300 text-sm mb-6 leading-relaxed">
              Platform e-commerce terpercaya untuk elektronik dan gadget terbaik di Indonesia. 
              Belanja mudah, aman, dan terpercaya.
            </p>
            
            {/* Contact Info */}
            <div className="space-y-3">
              <div className="flex items-center space-x-3 text-sm text-gray-300">
                <PhoneIcon className="w-4 h-4 flex-shrink-0" />
                <span>+62 21 1234 5678</span>
              </div>
              <div className="flex items-center space-x-3 text-sm text-gray-300">
                <EnvelopeIcon className="w-4 h-4 flex-shrink-0" />
                <span>support@beti.co.id</span>
              </div>
              <div className="flex items-start space-x-3 text-sm text-gray-300">
                <MapPinIcon className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <span>Jl. Sudirman No. 123, Jakarta Pusat, DKI Jakarta 10110</span>
              </div>
            </div>
          </div>

          {/* Footer Links */}
          {footerSections.map((section) => (
            <div key={section.title} className="lg:col-span-1">
              <h3 className="text-lg font-semibold mb-4">{section.title}</h3>
              <ul className="space-y-3">
                {section.links.map((link) => (
                  <li key={link.name}>
                    <Link 
                      href={link.href}
                      className="text-gray-300 hover:text-white text-sm transition-colors duration-200"
                    >
                      {link.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Payment Methods & Shipping */}
        <div className="mt-12 pt-8 border-t border-gray-800">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Payment Methods */}
            <div>
              <h4 className="text-sm font-semibold mb-4 text-gray-300">Metode Pembayaran</h4>
              <div className="flex flex-wrap gap-3">
                {paymentMethods.map((method) => (
                  <div 
                    key={method.name}
                    className="flex items-center space-x-2 bg-gray-800 px-3 py-2 rounded-lg"
                  >
                    <span className="text-lg">{method.icon}</span>
                    <span className="text-xs text-gray-300">{method.name}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Shipping Partners */}
            <div>
              <h4 className="text-sm font-semibold mb-4 text-gray-300">Partner Pengiriman</h4>
              <div className="flex flex-wrap gap-3">
                {shippingPartners.map((partner) => (
                  <div 
                    key={partner.name}
                    className="flex items-center space-x-2 bg-gray-800 px-3 py-2 rounded-lg"
                  >
                    <span className="text-lg">{partner.icon}</span>
                    <span className="text-xs text-gray-300">{partner.name}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Social Media & Newsletter */}
        <div className="mt-8 pt-8 border-t border-gray-800">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
            {/* Social Media */}
            <div>
              <h4 className="text-sm font-semibold mb-4 text-gray-300">Ikuti Kami</h4>
              <div className="flex space-x-4">
                {socialLinks.map((social) => (
                  <Link
                    key={social.name}
                    href={social.href}
                    className="w-10 h-10 bg-gray-800 rounded-lg flex items-center justify-center hover:bg-gray-700 transition-colors duration-200"
                    title={social.name}
                  >
                    <span className="text-lg">{social.icon}</span>
                  </Link>
                ))}
              </div>
            </div>

            {/* Newsletter */}
            <div>
              <h4 className="text-sm font-semibold mb-4 text-gray-300">Newsletter</h4>
              <p className="text-sm text-gray-400 mb-4">
                Dapatkan info promo dan produk terbaru langsung di email Anda
              </p>
              <div className="flex space-x-2">
                <input
                  type="email"
                  placeholder="Masukkan email Anda"
                  className="flex-1 px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
                <button className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200 font-medium">
                  Subscribe
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Footer */}
      <div className="border-t border-gray-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0">
            <div className="text-sm text-gray-400">
              © {currentYear} BETI. Semua hak cipta dilindungi.
            </div>
            <div className="flex space-x-6 text-sm text-gray-400">
              <Link href="/privacy" className="hover:text-white transition-colors">
                Kebijakan Privasi
              </Link>
              <Link href="/terms" className="hover:text-white transition-colors">
                Syarat & Ketentuan
              </Link>
              <Link href="/sitemap" className="hover:text-white transition-colors">
                Sitemap
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}