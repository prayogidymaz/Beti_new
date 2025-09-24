'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useParams, useRouter } from 'next/navigation';
import { 
  Star, 
  Heart, 
  ShoppingCart, 
  Minus, 
  Plus, 
  Share2, 
  MessageCircle,
  Shield,
  Truck,
  RotateCcw,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import Button from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { useProducts } from '@/contexts/ProductContext';
import { useCart } from '@/contexts/CartContext';
import ProductCard from '@/components/ProductCard';

// Utility function for consistent price formatting
const formatPrice = (price: number) => {
  return price.toLocaleString('id-ID');
};

export default function ProductDetailPage() {
  const params = useParams();
  const router = useRouter();
  const productId = params.id as string;
  const { getProductById, products } = useProducts();
  const { addToCart } = useCart();
  
  const [selectedImage, setSelectedImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState('description');
  const [isAddingToCart, setIsAddingToCart] = useState(false);
  const [isBuyingNow, setIsBuyingNow] = useState(false);
  const [totalPrice, setTotalPrice] = useState(0);
  
  // Get product from context
  const contextProduct = getProductById(productId);

  // Helper functions to get related products
  const getSimilarProducts = () => {
    if (!contextProduct) return [];
    return products
      .filter(product => 
        product.id !== contextProduct.id && 
        product.category === contextProduct.category &&
        product.status === 'active'
      )
      .slice(0, 4);
  };

  const getStoreProducts = () => {
    if (!contextProduct) return [];
    return products
      .filter(product => 
        product.id !== contextProduct.id && 
        product.store?.name === contextProduct.store?.name &&
        product.status === 'active'
      )
      .slice(0, 4);
  };

  const similarProducts = getSimilarProducts();
  const storeProducts = getStoreProducts();

  // Update total price when quantity changes
  useEffect(() => {
    if (contextProduct) {
      setTotalPrice(contextProduct.price * quantity);
    }
  }, [quantity, contextProduct]);

  if (!contextProduct) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Produk tidak ditemukan</h1>
          <Link href="/products">
            <Button>Kembali ke Produk</Button>
          </Link>
        </div>
      </div>
    );
  }

  const handleQuantityChange = (change: number) => {
    const newQuantity = quantity + change;
    if (newQuantity >= 1 && newQuantity <= contextProduct.stock) {
      setQuantity(newQuantity);
    }
  };

  const handleAddToCart = async () => {
    setIsAddingToCart(true);
    try {
      await addToCart({
        id: contextProduct.id,
        name: contextProduct.name,
        price: contextProduct.price,
        image: contextProduct.image,
        quantity: quantity,
        stock: contextProduct.stock
      });
      // Show success message or redirect
      alert('Produk berhasil ditambahkan ke keranjang!');
    } catch (error) {
      console.error('Error adding to cart:', error);
      alert('Gagal menambahkan produk ke keranjang');
    } finally {
      setIsAddingToCart(false);
    }
  };

  const handleBuyNow = async () => {
    setIsBuyingNow(true);
    try {
      // Store order data for payment page
      const orderData = {
        items: [{
          id: contextProduct.id,
          name: contextProduct.name,
          price: contextProduct.price,
          image: contextProduct.image,
          quantity: quantity,
          store: 'BETI Store' // Default store name
        }],
        total: contextProduct.price * quantity,
        source: 'product_detail'
      };
      
      localStorage.setItem('pendingOrder', JSON.stringify(orderData));
      
      // Redirect to payment page
      router.push('/payment');
    } catch (error) {
      console.error('Error buying now:', error);
      alert('Gagal memproses pembelian');
    } finally {
      setIsBuyingNow(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Link href="/" className="text-2xl font-bold text-blue-600">
              BETI
            </Link>
            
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

      {/* Breadcrumb */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <nav className="text-sm">
            <Link href="/" className="text-gray-500 hover:text-gray-700">Home</Link>
            <span className="mx-2 text-gray-400">/</span>
            <Link href="/products" className="text-gray-500 hover:text-gray-700">Products</Link>
            <span className="mx-2 text-gray-400">/</span>
            <span className="text-gray-900">{contextProduct.name}</span>
          </nav>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Product Images */}
          <div>
            <div className="relative aspect-square overflow-hidden rounded-lg bg-gray-100">
              {contextProduct.image ? (
                <Image
                  src={contextProduct.image}
                  alt={contextProduct.name}
                  fill
                  className="object-cover"
                  sizes="(max-width: 768px) 100vw, 50vw"
                  onError={(e) => {
                    const target = e.target as HTMLImageElement;
                    target.style.display = 'none';
                    if (target.parentElement) {
                      target.parentElement.innerHTML = `
                        <div class="w-full h-full flex items-center justify-center text-gray-400">
                          <svg class="w-16 h-16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
                          </svg>
                        </div>
                      `;
                    }
                  }}
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-gray-400">
                  <svg className="w-16 h-16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
                  </svg>
                </div>
              )}
              {contextProduct.originalPrice && contextProduct.originalPrice > contextProduct.price && (
                <span className="absolute top-4 left-4 bg-red-500 text-white px-3 py-1 rounded text-sm font-medium">
                  -{Math.round(((contextProduct.originalPrice - contextProduct.price) / contextProduct.originalPrice) * 100)}%
                </span>
              )}
            </div>
          </div>

          {/* Product Info */}
          <div>
            <h1 className="text-2xl font-bold text-gray-900 mb-4">{contextProduct.name}</h1>
            
            {/* Rating and Reviews */}
            <div className="flex items-center space-x-4 mb-4">
              <div className="flex items-center">
                <Star className="w-5 h-5 fill-yellow-400 text-yellow-400" />
                <span className="ml-1 font-medium">{contextProduct.rating || 4.5}</span>
              </div>
              <span className="text-gray-500">({contextProduct.reviewCount || 0} ulasan)</span>
              <span className="text-gray-500">{contextProduct.sold || 0} terjual</span>
            </div>

            {/* Price */}
            <div className="mb-6">
              <div className="flex items-center space-x-3">
                <span className="text-3xl font-bold text-gray-900">
                  Rp {formatPrice(contextProduct.price)}
                </span>
                {contextProduct.originalPrice && contextProduct.originalPrice > contextProduct.price && (
                  <span className="text-xl text-gray-500 line-through">
                    Rp {formatPrice(contextProduct.originalPrice)}
                  </span>
                )}
              </div>
            </div>

            {/* Stock Info */}
            <div className="mb-6">
              <p className="text-sm text-gray-500">
                Stok: {contextProduct.stock} tersedia
              </p>
            </div>

            {/* Quantity */}
            <div className="mb-6">
              <h3 className="font-medium mb-3">Jumlah:</h3>
              <div className="flex items-center space-x-3">
                <div className="flex items-center border border-gray-300 rounded-lg">
                  <button
                    onClick={() => handleQuantityChange(-1)}
                    disabled={quantity <= 1}
                    className="p-2 hover:bg-gray-50 disabled:opacity-50"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="px-4 py-2 min-w-[60px] text-center">{quantity}</span>
                  <button
                    onClick={() => handleQuantityChange(1)}
                    disabled={quantity >= contextProduct.stock}
                    className="p-2 hover:bg-gray-50 disabled:opacity-50"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
                <span className="text-gray-500">
                  Maksimal {contextProduct.stock} pcs
                </span>
              </div>
              
              {/* Total Price Display */}
              <div className="mt-3 p-3 bg-blue-50 rounded-lg">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Total Harga:</span>
                  <span className="text-lg font-bold text-blue-600">
                    Rp {formatPrice(totalPrice)}
                  </span>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex space-x-3 mb-6">
              <Button 
                className="flex-1" 
                onClick={handleAddToCart}
                disabled={isAddingToCart || contextProduct.stock === 0}
              >
                <ShoppingCart className="w-5 h-5 mr-2" />
                {isAddingToCart ? 'Menambahkan...' : '+ Keranjang'}
              </Button>
              <Button 
                variant="outline" 
                className="flex-1"
                onClick={handleBuyNow}
                disabled={isBuyingNow || contextProduct.stock === 0}
              >
                {isBuyingNow ? 'Memproses...' : 'Beli Langsung'}
              </Button>
              <Button variant="outline">
                <Heart className="w-5 h-5" />
              </Button>
              <Button variant="outline">
                <Share2 className="w-5 h-5" />
              </Button>
            </div>

            {/* Shipping & Warranty */}
            <div className="space-y-3">
              <div className="flex items-center">
                <Truck className="w-5 h-5 text-green-600 mr-3" />
                <div>
                  <span className="font-medium">Gratis Ongkir</span>
                  <p className="text-sm text-gray-500">Estimasi 2-3 hari</p>
                </div>
              </div>
              <div className="flex items-center">
                <Shield className="w-5 h-5 text-blue-600 mr-3" />
                <span>Garansi 1 tahun resmi</span>
              </div>
              <div className="flex items-center">
                <RotateCcw className="w-5 h-5 text-orange-600 mr-3" />
                <span>7 hari pengembalian</span>
              </div>
            </div>
          </div>
        </div>

        {/* Product Details Tabs */}
        <div className="mt-12">
          <div className="border-b border-gray-200">
            <nav className="flex space-x-8">
              {['description', 'specifications', 'reviews'].map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`py-4 px-1 border-b-2 font-medium text-sm ${
                    activeTab === tab
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700'
                  }`}
                >
                  {tab === 'description' && 'Deskripsi'}
                  {tab === 'specifications' && 'Spesifikasi'}
                  {tab === 'reviews' && 'Ulasan'}
                </button>
              ))}
            </nav>
          </div>

          <div className="py-8">
            {activeTab === 'description' && (
              <div className="prose max-w-none">
                <p className="text-gray-700 leading-relaxed">
                  {contextProduct.description || 'Deskripsi produk akan ditampilkan di sini.'}
                </p>
              </div>
            )}

            {activeTab === 'specifications' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex justify-between py-3 border-b border-gray-100">
                  <span className="font-medium text-gray-900">Kategori</span>
                  <span className="text-gray-600">{contextProduct.category || 'Tidak tersedia'}</span>
                </div>
                <div className="flex justify-between py-3 border-b border-gray-100">
                  <span className="font-medium text-gray-900">Brand</span>
                  <span className="text-gray-600">{contextProduct.brand || 'Tidak tersedia'}</span>
                </div>
                <div className="flex justify-between py-3 border-b border-gray-100">
                  <span className="font-medium text-gray-900">Kondisi</span>
                  <span className="text-gray-600">{contextProduct.condition || 'Baru'}</span>
                </div>
                <div className="flex justify-between py-3 border-b border-gray-100">
                  <span className="font-medium text-gray-900">Stok</span>
                  <span className="text-gray-600">{contextProduct.stock}</span>
                </div>
              </div>
            )}

            {activeTab === 'reviews' && (
              <div className="space-y-6">
                <div className="text-center py-8">
                  <p className="text-gray-500">Belum ada ulasan untuk produk ini.</p>
                  <p className="text-sm text-gray-400 mt-2">Jadilah yang pertama memberikan ulasan!</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Similar Products Section */}
        {similarProducts.length > 0 && (
          <div className="mt-16">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-900">Produk Serupa</h2>
              <Link href={`/products?category=${encodeURIComponent(contextProduct?.category || '')}`}>
                <Button variant="outline" size="sm">
                  Lihat Semua →
                </Button>
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {similarProducts.map((product) => (
                <ProductCard 
                  key={product.id} 
                  product={{
                    id: parseInt(product.id),
                    name: product.name,
                    price: product.price,
                    originalPrice: product.originalPrice,
                    discount: product.discount,
                    rating: product.rating || 4.5,
                    reviewCount: product.reviewCount || 0,
                    image: product.image,
                    category: product.category,
                    store: product.store || { name: 'BETI Store', location: 'Indonesia' },
                    stock: product.stock,
                    description: product.description
                  }}
                />
              ))}
            </div>
          </div>
        )}

        {/* Products from Same Store Section */}
        {storeProducts.length > 0 && (
          <div className="mt-16">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-900">
                Produk Lainnya dari {contextProduct?.store?.name || 'Toko Ini'}
              </h2>
              <Button variant="outline" size="sm">
                Kunjungi Toko →
              </Button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {storeProducts.map((product) => (
                <ProductCard 
                  key={product.id} 
                  product={{
                    id: parseInt(product.id),
                    name: product.name,
                    price: product.price,
                    originalPrice: product.originalPrice,
                    discount: product.discount,
                    rating: product.rating || 4.5,
                    reviewCount: product.reviewCount || 0,
                    image: product.image,
                    category: product.category,
                    store: product.store || { name: 'BETI Store', location: 'Indonesia' },
                    stock: product.stock,
                    description: product.description
                  }}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}