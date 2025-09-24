'use client'

import { useState } from 'react'
import Carousel from '@/components/Carousel'
import ProductCard from '@/components/ProductCard'
import { useProducts } from '@/contexts/ProductContext'
import { 
  MagnifyingGlassIcon,
  TruckIcon,
  ShieldCheckIcon,
  CreditCardIcon,
  ChatBubbleLeftRightIcon
} from '@heroicons/react/24/outline'

// Mock data
const carouselItems = [
  {
    id: '1',
    title: 'Flash Sale 70% Off',
    subtitle: 'Dapatkan diskon hingga 70% untuk produk pilihan',
    image: 'https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&h=400&q=80',
    link: '/flash-sale',
    buttonText: 'Belanja Sekarang'
  },
  {
    id: '2',
    title: 'Koleksi Terbaru',
    subtitle: 'Temukan produk-produk terbaru dengan kualitas terbaik',
    image: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&h=400&q=80',
    link: '/new-arrivals',
    buttonText: 'Lihat Koleksi'
  },
  {
    id: '3',
    title: 'Gratis Ongkir',
    subtitle: 'Gratis ongkos kirim untuk pembelian minimal Rp 100.000',
    image: 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&h=400&q=80',
    link: '/free-shipping',
    buttonText: 'Mulai Belanja'
  }
]



const categories = [
  { name: 'Elektronik', icon: '📱', count: '12.5k+' },
  { name: 'Fashion', icon: '👕', count: '8.2k+' },
  { name: 'Rumah & Taman', icon: '🏠', count: '5.8k+' },
  { name: 'Olahraga', icon: '⚽', count: '3.4k+' },
  { name: 'Kecantikan', icon: '💄', count: '6.7k+' },
  { name: 'Otomotif', icon: '🚗', count: '2.1k+' },
  { name: 'Buku', icon: '📚', count: '4.3k+' },
  { name: 'Mainan', icon: '🧸', count: '1.9k+' }
]

const features = [
  {
    icon: TruckIcon,
    title: 'Pengiriman Cepat',
    description: 'Gratis ongkir untuk pembelian di atas Rp 100.000'
  },
  {
    icon: ShieldCheckIcon,
    title: 'Jaminan Kualitas',
    description: 'Produk original dengan garansi resmi'
  },
  {
    icon: CreditCardIcon,
    title: 'Pembayaran Aman',
    description: 'Berbagai metode pembayaran yang aman dan terpercaya'
  },
  {
    icon: ChatBubbleLeftRightIcon,
    title: 'Customer Service 24/7',
    description: 'Tim support siap membantu Anda kapan saja'
  }
]

export default function Home() {
  const { products, loading: isLoading } = useProducts()
  const [searchQuery, setSearchQuery] = useState('')
  
  // Use only products from context
  const allProducts = products

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      // Navigate to search results
    }
  }

  if (isLoading) {
    return (
      <div className="bg-gray-50">
        <div className="animate-pulse">
          {/* Hero Skeleton */}
          <div className="h-64 md:h-96 bg-gray-200 mb-8"></div>
          
          {/* Content Skeleton */}
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
              {[...Array(8)].map((_, i) => (
                <div key={i} className="h-20 bg-gray-200 rounded-lg"></div>
              ))}
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6">
              {[...Array(8)].map((_, i) => (
                <div key={i} className="h-80 bg-gray-200 rounded-lg"></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-gray-50">
      
      {/* Hero Carousel */}
      <section className="mb-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Carousel items={carouselItems} />
        </div>
      </section>

      {/* Search Bar */}
      <section className="mb-8">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <form onSubmit={handleSearch} className="relative">
            <input
              type="text"
              placeholder="Cari produk, brand, atau toko..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-12 pr-4 py-4 text-lg border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent shadow-sm"
            />
            <MagnifyingGlassIcon className="absolute left-4 top-1/2 -translate-y-1/2 h-6 w-6 text-gray-400" />
            <button
              type="submit"
              className="absolute right-2 top-1/2 -translate-y-1/2 bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
            >
              Cari
            </button>
          </form>
        </div>
      </section>

      {/* Categories */}
      <section className="mb-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Kategori Populer</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-4">
            {categories.map((category) => (
              <div
                key={category.name}
                className="bg-white p-4 rounded-lg shadow-sm hover:shadow-md transition-shadow cursor-pointer text-center"
              >
                <div className="text-3xl mb-2">{category.icon}</div>
                <h3 className="font-medium text-gray-900 text-sm mb-1">{category.name}</h3>
                <p className="text-xs text-gray-500">{category.count}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Products */}
      <section className="mb-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-gray-900">Produk Unggulan</h2>
            <button className="text-blue-600 hover:text-blue-700 font-medium">
              Lihat Semua →
            </button>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
            {allProducts.length > 0 ? (
              allProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))
            ) : (
              <div className="col-span-full text-center py-12">
                <div className="text-gray-400 text-6xl mb-4">📦</div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">Belum Ada Produk</h3>
                <p className="text-gray-500">Produk akan muncul di sini setelah seller menambahkan produk baru.</p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Why Choose BETI */}
      <section className="mb-12 bg-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              Mengapa Memilih BETI?
            </h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              Kami berkomitmen memberikan pengalaman belanja online terbaik untuk Anda
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature, index) => (
              <div key={index} className="text-center">
                <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-100 rounded-full mb-4">
                  <feature.icon className="h-8 w-8 text-blue-600" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  {feature.title}
                </h3>
                <p className="text-gray-600">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Newsletter */}
      <section className="bg-blue-600 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold text-white mb-4">
            Dapatkan Penawaran Terbaik
          </h2>
          <p className="text-blue-100 mb-8 max-w-2xl mx-auto">
            Berlangganan newsletter kami dan dapatkan informasi tentang promo, diskon, dan produk terbaru
          </p>
          
          <form className="max-w-md mx-auto flex gap-4">
            <input
              type="email"
              placeholder="Masukkan email Anda"
              className="flex-1 px-4 py-3 rounded-lg border-0 focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-blue-600"
            />
            <button
              type="submit"
              className="bg-white text-blue-600 px-6 py-3 rounded-lg font-semibold hover:bg-gray-100 transition-colors"
            >
              Berlangganan
            </button>
          </form>
        </div>
      </section>

    </div>
  )
}