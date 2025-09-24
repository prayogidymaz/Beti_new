'use client';

import React, { useState } from 'react';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { 
  Heart, 
  ShoppingCart, 
  Star,
  Trash2,
  Share2,
  Filter,
  Grid,
  List,
  Search
} from 'lucide-react';

interface WishlistItem {
  id: string;
  name: string;
  price: number;
  originalPrice?: number;
  image: string;
  rating: number;
  reviewCount: number;
  store: string;
  category: string;
  inStock: boolean;
  addedDate: string;
}

export default function WishlistPage() {
  const [wishlistItems, setWishlistItems] = useState<WishlistItem[]>([]);

  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'price-low' | 'price-high' | 'name'>('newest');

  const categories = ['Elektronik', 'Fashion', 'Makanan', 'Kesehatan', 'Olahraga', 'Buku'];

  const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const filteredAndSortedItems = wishlistItems
    .filter(item => {
      const matchesSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           item.store.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = categoryFilter === 'all' || item.category === categoryFilter;
      return matchesSearch && matchesCategory;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'newest':
          return new Date(b.addedDate).getTime() - new Date(a.addedDate).getTime();
        case 'oldest':
          return new Date(a.addedDate).getTime() - new Date(b.addedDate).getTime();
        case 'price-low':
          return a.price - b.price;
        case 'price-high':
          return b.price - a.price;
        case 'name':
          return a.name.localeCompare(b.name);
        default:
          return 0;
      }
    });

  const removeFromWishlist = (id: string) => {
    setWishlistItems(prev => prev.filter(item => item.id !== id));
  };

  const addToCart = (item: WishlistItem) => {
    // Add to cart logic here
    console.log('Adding to cart:', item.name);
  };

  const shareItem = (item: WishlistItem) => {
    // Share logic here
    console.log('Sharing:', item.name);
  };

  const clearWishlist = () => {
    setWishlistItems([]);
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 flex items-center">
              <Heart className="w-8 h-8 mr-3 text-red-500" />
              Wishlist Saya
            </h1>
            <p className="text-gray-600 mt-1">
              {wishlistItems.length} produk dalam wishlist
            </p>
          </div>
          
          <div className="flex items-center space-x-3">
            <div className="flex items-center bg-white border border-gray-300 rounded-lg">
              <Button
                onClick={() => setViewMode('grid')}
                className={`p-2 ${viewMode === 'grid' ? 'bg-blue-50 text-blue-600' : 'text-gray-400'}`}
              >
                <Grid className="w-4 h-4" />
              </Button>
              <Button
                onClick={() => setViewMode('list')}
                className={`p-2 ${viewMode === 'list' ? 'bg-blue-50 text-blue-600' : 'text-gray-400'}`}
              >
                <List className="w-4 h-4" />
              </Button>
            </div>
            
            {wishlistItems.length > 0 && (
              <Button
                onClick={clearWishlist}
                className="px-4 py-2 text-red-600 bg-white border border-red-300 rounded-lg hover:bg-red-50 transition-colors"
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Kosongkan Wishlist
              </Button>
            )}
          </div>
        </div>

        {/* Filters and Search */}
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <input
              type="text"
              placeholder="Cari produk atau toko..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="all">Semua Kategori</option>
            {categories.map(category => (
              <option key={category} value={category}>{category}</option>
            ))}
          </select>
          
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="newest">Terbaru</option>
            <option value="oldest">Terlama</option>
            <option value="price-low">Harga Terendah</option>
            <option value="price-high">Harga Tertinggi</option>
            <option value="name">Nama A-Z</option>
          </select>
        </div>

        {/* Wishlist Items */}
        {filteredAndSortedItems.length === 0 ? (
          <Card>
            <CardContent className="text-center py-16">
              <Heart className="w-20 h-20 text-gray-300 mx-auto mb-6" />
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                {wishlistItems.length === 0 ? 'Wishlist Kosong' : 'Tidak Ada Hasil'}
              </h3>
              <p className="text-gray-600 mb-6">
                {wishlistItems.length === 0 
                  ? 'Mulai tambahkan produk favorit Anda ke wishlist'
                  : 'Coba ubah filter atau kata kunci pencarian'
                }
              </p>
              {wishlistItems.length === 0 && (
                <Button className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
                  Jelajahi Produk
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className={viewMode === 'grid' 
            ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6'
            : 'space-y-4'
          }>
            {filteredAndSortedItems.map((item) => (
              <Card key={item.id} className="group hover:shadow-lg transition-shadow">
                <CardContent className={viewMode === 'grid' ? 'p-4' : 'p-6'}>
                  <div className={viewMode === 'grid' ? '' : 'flex space-x-6'}>
                    {/* Product Image */}
                    <div className={`relative ${viewMode === 'grid' ? 'mb-4' : 'flex-shrink-0'}`}>
                      <div className={`${viewMode === 'grid' ? 'aspect-square' : 'w-32 h-32'} bg-gray-200 rounded-lg overflow-hidden`}>
                        <div className="w-full h-full bg-gradient-to-br from-blue-100 to-purple-100 flex items-center justify-center">
                          <span className="text-gray-500 text-sm">Image</span>
                        </div>
                      </div>
                      
                      {/* Stock Status */}
                      {!item.inStock && (
                        <div className="absolute inset-0 bg-black bg-opacity-50 rounded-lg flex items-center justify-center">
                          <span className="text-white text-sm font-medium">Stok Habis</span>
                        </div>
                      )}
                    </div>

                    {/* Product Info */}
                    <div className="flex-1">
                      <div className="flex justify-between items-start mb-2">
                        <h3 className={`font-semibold text-gray-900 ${viewMode === 'grid' ? 'text-sm' : 'text-lg'} line-clamp-2`}>
                          {item.name}
                        </h3>
                        <Button
                          onClick={() => removeFromWishlist(item.id)}
                          className="p-1 text-red-500 hover:bg-red-50 rounded-full transition-colors"
                        >
                          <Heart className="w-4 h-4 fill-current" />
                        </Button>
                      </div>

                      <p className="text-sm text-gray-600 mb-2">{item.store}</p>

                      <div className="flex items-center mb-2">
                        <div className="flex items-center">
                          <Star className="w-4 h-4 text-yellow-400 fill-current" />
                          <span className="text-sm text-gray-600 ml-1">
                            {item.rating} ({item.reviewCount})
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center space-x-2 mb-4">
                        <span className={`font-bold text-blue-600 ${viewMode === 'grid' ? 'text-lg' : 'text-xl'}`}>
                          {formatCurrency(item.price)}
                        </span>
                        {item.originalPrice && (
                          <span className="text-sm text-gray-500 line-through">
                            {formatCurrency(item.originalPrice)}
                          </span>
                        )}
                      </div>

                      {/* Action Buttons */}
                      <div className={`flex ${viewMode === 'grid' ? 'flex-col space-y-2' : 'space-x-3'}`}>
                        <Button
                          onClick={() => addToCart(item)}
                          disabled={!item.inStock}
                          className={`${viewMode === 'grid' ? 'w-full' : 'flex-1'} px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center justify-center`}
                        >
                          <ShoppingCart className="w-4 h-4 mr-2" />
                          {item.inStock ? 'Tambah ke Keranjang' : 'Stok Habis'}
                        </Button>
                        
                        <Button
                          onClick={() => shareItem(item)}
                          className={`${viewMode === 'grid' ? 'w-full' : ''} px-4 py-2 text-gray-600 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors flex items-center justify-center`}
                        >
                          <Share2 className="w-4 h-4 mr-2" />
                          Bagikan
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}