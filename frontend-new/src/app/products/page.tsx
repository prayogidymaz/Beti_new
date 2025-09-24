'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { Search, Filter, Grid, List, Star, Heart, ShoppingCart } from 'lucide-react';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { useProducts } from '@/contexts/ProductContext';

// Utility function for consistent price formatting
const formatPrice = (price: number) => {
  return price.toLocaleString('id-ID');
};

// No dummy data - use ProductContext for real data

const categories = ['All', 'Electronics', 'Fashion', 'Home & Living', 'Sports', 'Books'];
const sortOptions = [
  { value: 'relevance', label: 'Relevance' },
  { value: 'price-low', label: 'Price: Low to High' },
  { value: 'price-high', label: 'Price: High to Low' },
  { value: 'rating', label: 'Highest Rating' },
  { value: 'newest', label: 'Newest' }
];

export default function ProductsPage() {
  const { products: allProducts } = useProducts();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [sortBy, setSortBy] = useState('relevance');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [priceRange, setPriceRange] = useState({ min: '', max: '' });

  // Filter dan sort produk
  const filteredProducts = useMemo(() => {
    let filtered = allProducts.filter(product => {
      const matchesSearch = product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                           product.description.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = selectedCategory === 'All' || product.category === selectedCategory;
      const matchesPriceMin = !priceRange.min || product.price >= parseInt(priceRange.min);
      const matchesPriceMax = !priceRange.max || product.price <= parseInt(priceRange.max);
      
      return matchesSearch && matchesCategory && matchesPriceMin && matchesPriceMax;
    });

    // Sort produk
    switch (sortBy) {
      case 'price-low':
        filtered.sort((a, b) => a.price - b.price);
        break;
      case 'price-high':
        filtered.sort((a, b) => b.price - a.price);
        break;
      case 'rating':
        filtered.sort((a, b) => (b.rating || 0) - (a.rating || 0));
        break;
      case 'newest':
        filtered.sort((a, b) => parseInt(b.id) - parseInt(a.id));
        break;
      default:
        // relevance - keep original order
        break;
    }

    return filtered;
  }, [searchQuery, selectedCategory, sortBy, priceRange, allProducts]);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Link href="/" className="text-2xl font-bold text-blue-600">
              BETI
            </Link>
            
            <div className="flex-1 max-w-2xl mx-8">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <Input
                  type="text"
                  placeholder="Cari produk..."
                  className="pl-10 pr-4"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>

            <div className="flex items-center space-x-4">
              <Link href="/cart">
                <Button variant="outline" size="sm">
                  <ShoppingCart className="w-4 h-4 mr-2" />
                  Cart
                </Button>
              </Link>
              <Link href="/login">
                <Button size="sm">Login</Button>
              </Link>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex gap-8">
          {/* Sidebar Filter */}
          <div className="w-64 flex-shrink-0">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Filter className="w-5 h-5 mr-2" />
                  Filter
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Categories */}
                <div>
                  <h3 className="font-medium mb-3">Kategori</h3>
                  <div className="space-y-2">
                    {categories.map(category => (
                      <label key={category} className="flex items-center">
                        <input
                          type="radio"
                          name="category"
                          value={category}
                          checked={selectedCategory === category}
                          onChange={(e) => setSelectedCategory(e.target.value)}
                          className="mr-2"
                        />
                        {category}
                      </label>
                    ))}
                  </div>
                </div>

                {/* Price Range */}
                <div>
                  <h3 className="font-medium mb-3">Rentang Harga</h3>
                  <div className="space-y-2">
                    <Input
                      type="number"
                      placeholder="Harga minimum"
                      value={priceRange.min}
                      onChange={(e) => setPriceRange(prev => ({ ...prev, min: e.target.value }))}
                    />
                    <Input
                      type="number"
                      placeholder="Harga maksimum"
                      value={priceRange.max}
                      onChange={(e) => setPriceRange(prev => ({ ...prev, max: e.target.value }))}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Main Content */}
          <div className="flex-1">
            {/* Toolbar */}
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center space-x-4">
                <span className="text-gray-600">
                  {filteredProducts.length} produk ditemukan
                </span>
              </div>

              <div className="flex items-center space-x-4">
                {/* Sort */}
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="border border-gray-300 rounded-md px-3 py-2"
                >
                  {sortOptions.map(option => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>

                {/* View Mode */}
                <div className="flex border border-gray-300 rounded-md">
                  <button
                    onClick={() => setViewMode('grid')}
                    className={`p-2 ${viewMode === 'grid' ? 'bg-blue-500 text-white' : 'text-gray-600'}`}
                  >
                    <Grid className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setViewMode('list')}
                    className={`p-2 ${viewMode === 'list' ? 'bg-blue-500 text-white' : 'text-gray-600'}`}
                  >
                    <List className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Products Grid/List */}
            {viewMode === 'grid' ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
                {filteredProducts.map(product => (
                  <Card key={product.id} className="group hover:shadow-lg transition-shadow">
                    <CardContent className="p-0">
                      <div className="relative">
                        <img
                          src={product.image}
                          alt={product.name}
                          className="w-full h-48 object-cover rounded-t-lg"
                        />
                        {product.discount && product.discount > 0 && (
                          <span className="absolute top-2 left-2 bg-red-500 text-white px-2 py-1 rounded text-sm">
                            -{product.discount}%
                          </span>
                        )}
                        <button className="absolute top-2 right-2 p-2 bg-white rounded-full shadow-md hover:bg-gray-50">
                          <Heart className="w-4 h-4" />
                        </button>
                      </div>
                      
                      <div className="p-4">
                        <Link href={`/products/${product.id}`}>
                          <h3 className="font-medium text-gray-900 hover:text-blue-600 line-clamp-2">
                            {product.name}
                          </h3>
                        </Link>
                        
                        <div className="flex items-center mt-2">
                          <div className="flex items-center">
                            <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                            <span className="ml-1 text-sm text-gray-600">
                              {product.rating || 0} ({product.reviewCount || 0})
                            </span>
                          </div>
                          <span className="ml-auto text-sm text-gray-500">
                            {product.sold} terjual
                          </span>
                        </div>
                        
                        <div className="flex items-center justify-between mt-3">
                          <div>
                            <span className="text-lg font-bold text-gray-900">
                              Rp {formatPrice(product.price)}
                            </span>
                            {product.originalPrice && product.originalPrice > product.price && (
                              <span className="ml-2 text-sm text-gray-500 line-through">
                                Rp {formatPrice(product.originalPrice)}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="mt-2 text-sm text-gray-500">
                          {product.store?.location || 'Unknown'} • {product.store?.name || 'Unknown Store'}
                        </div>
                        
                        <Button className="w-full mt-3" size="sm">
                          <ShoppingCart className="w-4 h-4 mr-2" />
                          Tambah ke Keranjang
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="space-y-4">
                {filteredProducts.map(product => (
                  <Card key={product.id} className="hover:shadow-lg transition-shadow">
                    <CardContent className="p-4">
                      <div className="flex gap-4">
                        <div className="relative flex-shrink-0">
                          <img
                            src={product.image}
                            alt={product.name}
                            className="w-32 h-32 object-cover rounded-lg"
                          />
                          {product.discount && product.discount > 0 && (
                            <span className="absolute top-2 left-2 bg-red-500 text-white px-2 py-1 rounded text-sm">
                              -{product.discount}%
                            </span>
                          )}
                        </div>
                        
                        <div className="flex-1">
                          <Link href={`/products/${product.id}`}>
                            <h3 className="font-medium text-gray-900 hover:text-blue-600 text-lg">
                              {product.name}
                            </h3>
                          </Link>
                          
                          <p className="text-gray-600 mt-1">{product.description}</p>
                          
                          <div className="flex items-center mt-2">
                            <div className="flex items-center">
                              <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                              <span className="ml-1 text-sm text-gray-600">
                                {product.rating || 0} ({product.reviewCount || 0} ulasan)
                              </span>
                            </div>
                            <span className="ml-4 text-sm text-gray-500">
                              {product.sold} terjual
                            </span>
                          </div>

                          <div className="mt-2 text-sm text-gray-500">
                            {product.store?.location || 'Unknown'} • {product.store?.name || 'Unknown Store'}
                          </div>
                          
                          <div className="flex items-center justify-between mt-4">
                            <div>
                              <span className="text-xl font-bold text-gray-900">
                                Rp {formatPrice(product.price)}
                              </span>
                              {product.originalPrice && product.originalPrice > product.price && (
                                <span className="ml-2 text-lg text-gray-500 line-through">
                                  Rp {formatPrice(product.originalPrice)}
                                </span>
                              )}
                            </div>
                            
                            <div className="flex items-center space-x-2">
                              <button className="p-2 border border-gray-300 rounded-lg hover:bg-gray-50">
                                <Heart className="w-5 h-5" />
                              </button>
                              <Button>
                                <ShoppingCart className="w-4 h-4 mr-2" />
                                Tambah ke Keranjang
                              </Button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}

            {filteredProducts.length === 0 && (
              <div className="text-center py-12">
                <p className="text-gray-500 text-lg">Tidak ada produk yang ditemukan</p>
                <p className="text-gray-400 mt-2">Coba ubah filter atau kata kunci pencarian</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}