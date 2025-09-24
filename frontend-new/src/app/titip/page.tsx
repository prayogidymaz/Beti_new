'use client';

import React, { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { Search, Filter, Grid, List, Star, Heart, ShoppingCart } from 'lucide-react';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { fetchJastipRequests, type JastipRequest } from '@/lib/api';

// Utility function for consistent price formatting
const formatPrice = (price: number) => {
  return price.toLocaleString('id-ID');
};

const countries = ['All', 'Japan', 'Korea', 'USA', 'Singapore', 'Thailand', 'Malaysia'];
const statusOptions = ['All', 'pending', 'accepted', 'rejected'];
const sortOptions = [
  { value: 'relevance', label: 'Relevance' },
  { value: 'price-low', label: 'Price: Low to High' },
  { value: 'price-high', label: 'Price: High to Low' },
  { value: 'newest', label: 'Newest' }
];

export default function TitipPage() {
  const [jastipRequests, setJastipRequests] = useState<JastipRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCountry, setSelectedCountry] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [sortBy, setSortBy] = useState('relevance');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [priceRange, setPriceRange] = useState({ min: '', max: '' });

  // Load jastip requests
  useEffect(() => {
    const loadJastipRequests = async () => {
      try {
        const requests = await fetchJastipRequests();
        setJastipRequests(requests);
      } catch (error) {
        console.error('Error loading jastip requests:', error);
      } finally {
        setLoading(false);
      }
    };

    loadJastipRequests();
  }, []);

  // Filter dan sort jastip requests
  const filteredRequests = useMemo(() => {
    let filtered = jastipRequests.filter(request => {
      const matchesSearch = request.item_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                           request.item_detail.toLowerCase().includes(searchQuery.toLowerCase()) ||
                           request.brand.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCountry = selectedCountry === 'All' || request.country_to_buy === selectedCountry;
      const matchesStatus = selectedStatus === 'All' || request.status === selectedStatus;
      const matchesPriceMin = !priceRange.min || request.estimated_price >= parseInt(priceRange.min);
      const matchesPriceMax = !priceRange.max || request.estimated_price <= parseInt(priceRange.max);
      
      return matchesSearch && matchesCountry && matchesStatus && matchesPriceMin && matchesPriceMax;
    });

    // Sort requests
    switch (sortBy) {
      case 'price-low':
        filtered.sort((a, b) => a.estimated_price - b.estimated_price);
        break;
      case 'price-high':
        filtered.sort((a, b) => b.estimated_price - a.estimated_price);
        break;
      case 'newest':
        filtered.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
        break;
      default:
        // relevance - keep original order
        break;
    }

    return filtered;
  }, [searchQuery, selectedCountry, selectedStatus, sortBy, priceRange, jastipRequests]);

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
                {/* Countries */}
                <div>
                  <h3 className="font-medium mb-3">Negara Asal</h3>
                  <div className="space-y-2">
                    {countries.map(country => (
                      <label key={country} className="flex items-center">
                        <input
                          type="radio"
                          name="country"
                          value={country}
                          checked={selectedCountry === country}
                          onChange={(e) => setSelectedCountry(e.target.value)}
                          className="mr-2"
                        />
                        {country}
                      </label>
                    ))}
                  </div>
                </div>

                {/* Status */}
                <div>
                  <h3 className="font-medium mb-3">Status</h3>
                  <div className="space-y-2">
                    {statusOptions.map(status => (
                      <label key={status} className="flex items-center">
                        <input
                          type="radio"
                          name="status"
                          value={status}
                          checked={selectedStatus === status}
                          onChange={(e) => setSelectedStatus(e.target.value)}
                          className="mr-2"
                        />
                        {status === 'All' ? 'Semua' : status.charAt(0).toUpperCase() + status.slice(1)}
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
                  {loading ? 'Memuat...' : `${filteredRequests.length} permintaan jastip ditemukan`}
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

            {/* Jastip Requests Grid/List */}
            {loading ? (
              <div className="flex justify-center items-center py-12">
                <div className="text-gray-500">Memuat permintaan jastip...</div>
              </div>
            ) : filteredRequests.length === 0 ? (
              <div className="flex justify-center items-center py-12">
                <div className="text-gray-500">Tidak ada permintaan jastip ditemukan</div>
              </div>
            ) : viewMode === 'grid' ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredRequests.map(request => (
                  <Card key={request.id} className="group hover:shadow-lg transition-shadow">
                    <CardContent className="p-4">
                      <div className="flex justify-between items-start mb-3">
                        <h3 className="font-medium text-gray-900 line-clamp-2">
                          {request.product_name}
                        </h3>
                        <span className={`px-2 py-1 rounded text-xs font-medium ${
                          request.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                          request.status === 'accepted' ? 'bg-green-100 text-green-800' :
                          request.status === 'rejected' ? 'bg-red-100 text-red-800' :
                          'bg-gray-100 text-gray-800'
                        }`}>
                          {request.status === 'pending' ? 'Menunggu' :
                           request.status === 'accepted' ? 'Diterima' :
                           request.status === 'rejected' ? 'Ditolak' :
                           request.status}
                        </span>
                      </div>
                      
                      <p className="text-gray-600 text-sm mb-3 line-clamp-3">
                        {request.description}
                      </p>
                      
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-gray-500">Negara:</span>
                          <span className="font-medium">{request.country}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">Budget:</span>
                          <span className="font-medium text-green-600">
                            Rp {formatPrice(request.budget)}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">Kuantitas:</span>
                          <span className="font-medium">{request.quantity}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">Deadline:</span>
                          <span className="font-medium">
                            {new Date(request.deadline).toLocaleDateString('id-ID')}
                          </span>
                        </div>
                      </div>
                      
                      <div className="mt-4 pt-3 border-t border-gray-100">
                        <div className="text-xs text-gray-500">
                          Dibuat: {new Date(request.created_at).toLocaleDateString('id-ID')}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="space-y-4">
                {filteredRequests.map(request => (
                  <Card key={request.id} className="hover:shadow-lg transition-shadow">
                    <CardContent className="p-4">
                      <div className="flex justify-between items-start mb-3">
                        <h3 className="font-medium text-gray-900 text-lg">
                          {request.product_name}
                        </h3>
                        <span className={`px-3 py-1 rounded text-sm font-medium ${
                          request.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                          request.status === 'accepted' ? 'bg-green-100 text-green-800' :
                          request.status === 'rejected' ? 'bg-red-100 text-red-800' :
                          'bg-gray-100 text-gray-800'
                        }`}>
                          {request.status === 'pending' ? 'Menunggu' :
                           request.status === 'accepted' ? 'Diterima' :
                           request.status === 'rejected' ? 'Ditolak' :
                           request.status}
                        </span>
                      </div>
                      
                      <p className="text-gray-600 mb-4">
                        {request.description}
                      </p>
                      
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                        <div>
                          <span className="text-gray-500 block">Negara</span>
                          <span className="font-medium">{request.country}</span>
                        </div>
                        <div>
                          <span className="text-gray-500 block">Budget</span>
                          <span className="font-medium text-green-600">
                            Rp {formatPrice(request.budget)}
                          </span>
                        </div>
                        <div>
                          <span className="text-gray-500 block">Kuantitas</span>
                          <span className="font-medium">{request.quantity}</span>
                        </div>
                        <div>
                          <span className="text-gray-500 block">Deadline</span>
                          <span className="font-medium">
                            {new Date(request.deadline).toLocaleDateString('id-ID')}
                          </span>
                        </div>
                      </div>
                      
                      <div className="mt-4 pt-3 border-t border-gray-100 text-xs text-gray-500">
                        Dibuat: {new Date(request.created_at).toLocaleDateString('id-ID')}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}