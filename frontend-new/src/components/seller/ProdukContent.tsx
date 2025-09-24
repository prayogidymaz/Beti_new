'use client';

import React, { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import StatsCards from './StatsCards';
import AddProductForm from '../AddProductForm';
import { useProducts, type Product } from '@/contexts/ProductContext';
import { useToast } from '@/components/ui/Toast';
import { 
  Package, 
  Plus, 
  Search, 
  Filter, 
  Eye, 
  Edit, 
  Trash2, 
  ArrowUpDown,
  RefreshCw,
  CheckCircle,
  XCircle
} from 'lucide-react';

export default function ProdukContent() {
  const router = useRouter();
  const { products: allProducts, loading: isLoading, addProduct, updateProduct, deleteProduct } = useProducts();
  const { toast } = useToast();
  const [apiError, setApiError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState<keyof Product>('name');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [currentPage, setCurrentPage] = useState(1);
  const [showAddForm, setShowAddForm] = useState(false);
  const itemsPerPage = 10;

  const categories = ['Elektronik', 'Fashion', 'Makanan', 'Kesehatan', 'Olahraga', 'Buku'];

  const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      active: { color: 'border-green-500 text-green-600', text: 'Aktif' },
      inactive: { color: 'border-red-500 text-red-600', text: 'Tidak Aktif' }
    };

    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.active;
    
    return (
      <span className={`inline-flex items-center px-2 py-1 border rounded-full text-xs font-medium bg-white ${config.color}`}>
        {config.text}
      </span>
    );
  };

  const refreshData = () => {
    // Reset filters and search
    setSearchTerm('');
    setCategoryFilter('all');
    setStatusFilter('all');
    setCurrentPage(1);
    
    // Show success message
    toast.success("Data Diperbarui", "Data produk telah diperbarui");
  };



  const filteredAndSortedProducts = useMemo(() => {
    let filtered = allProducts.filter(product => {
      const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           product.category.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = categoryFilter === 'all' || product.category === categoryFilter;
      const matchesStatus = statusFilter === 'all' || product.status === statusFilter;
      return matchesSearch && matchesCategory && matchesStatus;
    });

    return filtered.sort((a, b) => {
      const aValue = a[sortBy];
      const bValue = b[sortBy];
      
      if (typeof aValue === 'string' && typeof bValue === 'string') {
        return sortOrder === 'asc' 
          ? aValue.localeCompare(bValue)
          : bValue.localeCompare(aValue);
      }
      
      return sortOrder === 'asc' 
        ? (aValue as number) - (bValue as number)
        : (bValue as number) - (aValue as number);
    });
  }, [allProducts, searchTerm, categoryFilter, statusFilter, sortBy, sortOrder]);

  const statsData = {
    total_products: allProducts.length,
    active_products: allProducts.filter(p => p.status === 'active').length,
    low_stock: allProducts.filter(p => p.stock < 10).length,
    total_sold: allProducts.reduce((sum, p) => sum + p.sold, 0)
  };

  const handleAddProduct = async (newProduct: any) => {
    try {
      // Generate simple incremental ID
      const nextId = allProducts.length > 0 
        ? Math.max(...allProducts.map(p => parseInt(p.id) || 0)) + 1 
        : 1;
      
      // Convert form data to Product format and add to context
      const product: Product = {
        id: nextId.toString(),
        name: newProduct.name,
        price: parseFloat(newProduct.price) || 0,
        stock: parseInt(newProduct.stock) || 0,
        category: newProduct.category || 'Umum',
        categoryId: newProduct.categoryId,
        status: 'active',
        image: (typeof newProduct.images?.[0] === 'string' ? newProduct.images[0] : 
                typeof newProduct.image === 'string' ? newProduct.image : '/images/default-product.svg'),
        description: newProduct.description || '',
        sold: 0,
        weight: parseFloat(newProduct.weight) || 0,
        brand: newProduct.useCustomBrand ? newProduct.customBrand : newProduct.brand,
        condition: newProduct.condition || 'new',
        highlights: newProduct.highlights || '',
        categoryFields: newProduct.categoryFields || {},
        rating: 4.5, // Default rating for new products
        reviewCount: 0,
        store: {
          name: 'Toko Saya',
          location: 'Jakarta'
        }
      };
      
      // Add product to backend and local state
      await addProduct(product);
      
      // Show success toast and stay on seller page
      toast.success("Produk berhasil ditambahkan!", `Produk "${product.name}" telah ditambahkan ke daftar produk Anda.`);
      setShowAddForm(false);
      
      // Refresh the product list to show the new product
      refreshData();
      
   } catch (error) {
      console.error('Error adding product:', error);
      toast.error('Gagal menambahkan produk', error instanceof Error ? error.message : 'Terjadi kesalahan yang tidak diketahui');
    }
  };

  const handleShowAddForm = () => {
    setShowAddForm(true);
  };

  // Action handlers without confirmation dialogs
  const handleDeleteProduct = (product: Product) => {
    deleteProduct(product.id);
    toast.success('Produk berhasil dihapus!', `Produk "${product.name}" telah dihapus dari daftar produk Anda.`, 8000);
  };

  const handleActivateProduct = (product: Product) => {
    updateProduct(product.id, { ...product, status: 'active' });
    toast.success('Produk berhasil diaktifkan!', `Produk "${product.name}" sekarang aktif dan dapat dilihat pembeli.`, 8000);
  };

  const handleAddStock = (product: Product) => {
    const additionalStock = 10; // Default stock addition
    updateProduct(product.id, { 
      ...product, 
      stock: product.stock + additionalStock 
    });
    toast.success('Stock berhasil ditambahkan!', `Stock produk "${product.name}" bertambah ${additionalStock} unit.`, 8000);
  };

  const handleBackToList = () => {
    setShowAddForm(false);
  };

  // If showing add form, render the form component
  if (showAddForm) {
    return (
      <AddProductForm 
        onBack={handleBackToList}
        onSubmit={handleAddProduct}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Kelola Produk</h1>
          <p className="text-gray-600 mt-1">Kelola semua produk yang Anda jual</p>
        </div>
        <div className="flex space-x-3">
          <Button
            onClick={refreshData}
            disabled={isLoading}
            className="px-4 py-2 text-gray-600 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors flex items-center"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
            {isLoading ? 'Loading...' : 'Refresh'}
          </Button>
          <Button 
            onClick={handleShowAddForm}
            className="inline-flex items-center px-3 py-2 border border-green-500 rounded-full text-xs font-medium bg-white text-green-600 hover:bg-green-50 transition-colors"
          >
            <Plus className="w-4 h-4 mr-1" />
            Tambah Produk
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <StatsCards menuType="produk" data={statsData} />

      {/* Filter dan Search */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Cari produk..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
          <div className="flex gap-3">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">Semua Kategori</option>
              {Array.isArray(categories) && categories.map(category => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">Semua Produk</option>
              <option value="active">Produk Aktif</option>
              <option value="inactive">Produk Nonaktif</option>
            </select>
            <select
              value={`${sortBy}-${sortOrder}`}
              onChange={(e) => {
                const [field, order] = e.target.value.split('-');
                setSortBy(field as any);
                setSortOrder(order as any);
              }}
              className="px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="name-asc">Nama A-Z</option>
              <option value="name-desc">Nama Z-A</option>
              <option value="price-asc">Harga Terendah</option>
              <option value="price-desc">Harga Tertinggi</option>
              <option value="stock-asc">Stok Terendah</option>
              <option value="stock-desc">Stok Tertinggi</option>
            </select>
          </div>
        </div>
      </div>

      {/* Tabel Produk */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">
            Daftar Produk ({filteredAndSortedProducts.length})
          </h3>
        </div>
        
        {filteredAndSortedProducts.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="text-center py-3 px-4 font-semibold text-gray-900 w-16 text-xs">No</th>
                  <th className="text-center py-3 px-4 font-semibold text-gray-900 w-20 text-xs">Gambar</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-900 text-xs">Nama Produk</th>
                  <th className="text-center py-3 px-4 font-semibold text-gray-900 text-xs">Harga</th>
                  <th className="text-center py-3 px-4 font-semibold text-gray-900 text-xs">Status</th>
                  <th className="text-center py-3 px-4 font-semibold text-gray-900 w-32 text-xs">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredAndSortedProducts.map((product, index) => (
                  <tr key={product.id} className="hover:bg-gray-50 transition-colors">
                    <td className="py-3 px-4 text-gray-700 font-medium text-xs text-center">{index + 1}</td>
                    <td className="py-3 px-4 text-center">
                      <div className="flex justify-center">
                        <img 
                          src={product.image || '/images/default-product.svg'} 
                          alt={product.name}
                          className="w-10 h-10 object-cover rounded-lg border border-gray-200"
                          onError={(e) => {
                            const target = e.target as HTMLImageElement;
                            target.src = '/images/default-product.svg';
                          }}
                        />
                      </div>
                    </td>
                    <td className="py-3 px-4 text-left">
                      <div className="font-semibold text-gray-900 text-xs">{product.name}</div>
                    </td>
                    <td className="py-3 px-4 font-semibold text-gray-900 text-xs text-center">{formatCurrency(product.price)}</td>
                    <td className="py-3 px-4 text-center">{getStatusBadge(product.status)}</td>
                    <td className="py-3 px-4 text-center">
                      <div className="flex space-x-2 justify-center">
                        {product.status === 'active' ? (
                          <>
                            <button 
                              onClick={() => handleAddStock(product)}
                              className="inline-flex items-center px-2 py-1 text-xs font-medium text-green-700 bg-green-100 border border-green-300 rounded-md hover:bg-green-200 hover:border-green-400 transition-all duration-200 shadow-sm hover:shadow-md"
                              title="Tambah Stock"
                            >
                              <Plus className="w-3 h-3 mr-1" />
                              Stock
                            </button>
                            <button 
                              onClick={() => handleDeleteProduct(product)}
                              className="inline-flex items-center px-2 py-1 text-xs font-medium text-red-700 bg-red-100 border border-red-300 rounded-md hover:bg-red-200 hover:border-red-400 transition-all duration-200 shadow-sm hover:shadow-md"
                              title="Hapus"
                            >
                              <Trash2 className="w-3 h-3 mr-1" />
                              Hapus
                            </button>
                          </>
                        ) : (
                          <>
                            <button 
                              onClick={() => handleActivateProduct(product)}
                              className="inline-flex items-center px-2 py-1 text-xs font-medium text-blue-700 bg-blue-100 border border-blue-300 rounded-md hover:bg-blue-200 hover:border-blue-400 transition-all duration-200 shadow-sm hover:shadow-md"
                              title="Aktifkan"
                            >
                              <CheckCircle className="w-3 h-3 mr-1" />
                              Aktifkan
                            </button>
                            <button 
                              onClick={() => handleDeleteProduct(product)}
                              className="inline-flex items-center px-2 py-1 text-xs font-medium text-red-700 bg-red-100 border border-red-300 rounded-md hover:bg-red-200 hover:border-red-400 transition-all duration-200 shadow-sm hover:shadow-md"
                              title="Hapus"
                            >
                              <Trash2 className="w-3 h-3 mr-1" />
                              Hapus
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="px-6 py-8">
            <div className="text-center">
              <Package className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">Tidak ada produk</h3>
              <p className="mt-1 text-sm text-gray-500">
                {searchTerm || categoryFilter !== 'all' || statusFilter !== 'all'
                  ? 'Tidak ada produk yang sesuai dengan filter'
                  : 'Mulai dengan menambahkan produk pertama Anda'
                }
              </p>
            </div>
          </div>
        )}
        
        {/* Pagination */}
        <div className="bg-gray-50 px-6 py-4 border-t border-gray-200">
          <div className="flex items-center justify-between">
            <div className="text-sm text-gray-700">
              Menampilkan <span className="font-medium">1</span> sampai <span className="font-medium">{filteredAndSortedProducts.length}</span> dari{' '}
              <span className="font-medium">{filteredAndSortedProducts.length}</span> produk
            </div>
            <div className="flex space-x-2">
              <button className="px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-lg hover:bg-gray-50">
                Sebelumnya
              </button>
              <button className="px-3 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-lg hover:bg-blue-700">
                1
              </button>
              <button className="px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-lg hover:bg-gray-50">
                Selanjutnya
              </button>
            </div>
          </div>
        </div>
      </div>


    </div>
  );
}