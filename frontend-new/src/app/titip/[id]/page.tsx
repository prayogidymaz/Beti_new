'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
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
import ProductGallery from '@/components/ProductGallery';
import Button from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';

// Utility function for consistent price formatting
const formatPrice = (price: number) => {
  return price.toLocaleString('id-ID');
};

// Mock data untuk produk detail
const productData = {
  1: {
    id: 1,
    name: 'Smartphone Gaming ROG Phone 7',
    price: 8999000,
    originalPrice: 10999000,
    images: [
      'https://picsum.photos/600/600?random=1',
      'https://picsum.photos/600/600?random=2',
      'https://picsum.photos/600/600?random=3',
      'https://picsum.photos/600/600?random=4'
    ],
    rating: 4.8,
    reviews: 245,
    sold: 150,
    discount: 18,
    category: 'Electronics',
    brand: 'ASUS',
    seller: {
      name: 'TechStore Jakarta',
      location: 'Jakarta Pusat',
      rating: 4.9,
      responseRate: '98%',
      joinDate: '2020'
    },
    description: 'ASUS ROG Phone 7 adalah smartphone gaming terdepan dengan performa luar biasa. Dilengkapi dengan prosesor Snapdragon 8 Gen 2, RAM 12GB, dan sistem pendingin canggih untuk pengalaman gaming yang optimal.',
    specifications: {
      'Prosesor': 'Snapdragon 8 Gen 2',
      'RAM': '12GB',
      'Storage': '256GB',
      'Display': '6.78" AMOLED 165Hz',
      'Camera': '50MP Triple Camera',
      'Battery': '6000mAh',
      'OS': 'Android 13'
    },
    variants: [
      { name: 'Phantom Black', price: 8999000, stock: 15 },
      { name: 'Storm White', price: 8999000, stock: 8 }
    ],
    shipping: {
      free: true,
      estimatedDays: '2-3 hari',
      from: 'Jakarta'
    },
    warranty: '1 tahun resmi',
    returnPolicy: '7 hari pengembalian'
  }
};

// Mock reviews data
const reviewsData = [
  {
    id: 1,
    user: 'Ahmad S.',
    rating: 5,
    date: '2024-01-15',
    comment: 'Smartphone gaming terbaik yang pernah saya pakai! Performa sangat smooth untuk gaming berat.',
    helpful: 12,
    images: ['https://picsum.photos/100/100?random=10', 'https://picsum.photos/100/100?random=11']
  },
  {
    id: 2,
    user: 'Sari M.',
    rating: 4,
    date: '2024-01-10',
    comment: 'Kualitas build sangat bagus, tapi agak berat untuk penggunaan sehari-hari.',
    helpful: 8,
    images: []
  },
  {
    id: 3,
    user: 'Budi T.',
    rating: 5,
    date: '2024-01-05',
    comment: 'Pengiriman cepat, packaging aman. Produk sesuai deskripsi. Recommended!',
    helpful: 15,
    images: ['https://picsum.photos/100/100?random=12']
  }
];

export default function TitipDetailPage() {
  const params = useParams();
  const productId = params.id as string;
  const product = productData[productId as keyof typeof productData];
  
  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedVariant, setSelectedVariant] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState('description');

  if (!product) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Produk tidak ditemukan</h1>
          <Link href="/titip">
            <Button>Kembali ke Titip</Button>
          </Link>
        </div>
      </div>
    );
  }

  const handleQuantityChange = (change: number) => {
    const newQuantity = quantity + change;
    if (newQuantity >= 1 && newQuantity <= product.variants[selectedVariant].stock) {
      setQuantity(newQuantity);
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
            <Link href="/titip" className="text-gray-500 hover:text-gray-700">Titip</Link>
            <span className="mx-2 text-gray-400">/</span>
            <span className="text-gray-900">{product.name}</span>
          </nav>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Product Images */}
          <div className="relative">
            <ProductGallery images={product.images} productName={product.name} />
            {product.discount > 0 && (
              <span className="absolute top-4 left-4 bg-red-500 text-white px-3 py-1 rounded text-sm font-medium z-10">
                -{product.discount}%
              </span>
            )}
          </div>

          {/* Product Info */}
          <div>
            <h1 className="text-2xl font-bold text-gray-900 mb-4">{product.name}</h1>
            
            {/* Rating and Reviews */}
            <div className="flex items-center space-x-4 mb-4">
              <div className="flex items-center">
                <Star className="w-5 h-5 fill-yellow-400 text-yellow-400" />
                <span className="ml-1 font-medium">{product.rating}</span>
              </div>
              <span className="text-gray-500">({product.reviews} ulasan)</span>
              <span className="text-gray-500">{product.sold} terjual</span>
            </div>

            {/* Price */}
            <div className="mb-6">
              <div className="flex items-center space-x-3">
                <span className="text-3xl font-bold text-gray-900">
                  Rp {formatPrice(product.variants[selectedVariant].price)}
                </span>
                {product.originalPrice > product.price && (
                  <span className="text-xl text-gray-500 line-through">
                    Rp {formatPrice(product.originalPrice)}
                  </span>
                )}
              </div>
            </div>

            {/* Variants */}
            <div className="mb-6">
              <h3 className="font-medium mb-3">Pilih Varian:</h3>
              <div className="flex space-x-2">
                {product.variants.map((variant, index) => (
                  <button
                    key={index}
                    onClick={() => {
                      setSelectedVariant(index);
                      setQuantity(1);
                    }}
                    className={`px-4 py-2 border rounded-lg ${
                      selectedVariant === index
                        ? 'border-blue-500 bg-blue-50 text-blue-600'
                        : 'border-gray-300 hover:border-gray-400'
                    }`}
                  >
                    {variant.name}
                  </button>
                ))}
              </div>
              <p className="text-sm text-gray-500 mt-2">
                Stok: {product.variants[selectedVariant].stock} tersedia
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
                    disabled={quantity >= product.variants[selectedVariant].stock}
                    className="p-2 hover:bg-gray-50 disabled:opacity-50"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
                <span className="text-gray-500">
                  Maksimal {product.variants[selectedVariant].stock} pcs
                </span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex space-x-3 mb-6">
              <Button className="flex-1">
                <ShoppingCart className="w-5 h-5 mr-2" />
                Tambah ke Keranjang
              </Button>
              <Button variant="outline">
                <Heart className="w-5 h-5" />
              </Button>
              <Button variant="outline">
                <Share2 className="w-5 h-5" />
              </Button>
            </div>

            {/* Seller Info */}
            <Card className="mb-6">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-medium">{product.seller.name}</h4>
                    <p className="text-sm text-gray-500">{product.seller.location}</p>
                    <div className="flex items-center mt-1">
                      <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                      <span className="ml-1 text-sm">{product.seller.rating}</span>
                      <span className="ml-2 text-sm text-gray-500">
                        {product.seller.responseRate} response rate
                      </span>
                    </div>
                  </div>
                  <Button variant="outline" size="sm">
                    <MessageCircle className="w-4 h-4 mr-2" />
                    Chat
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Shipping & Warranty */}
            <div className="space-y-3">
              <div className="flex items-center">
                <Truck className="w-5 h-5 text-green-600 mr-3" />
                <div>
                  <span className="font-medium">Gratis Ongkir</span>
                  <p className="text-sm text-gray-500">Estimasi {product.shipping.estimatedDays}</p>
                </div>
              </div>
              <div className="flex items-center">
                <Shield className="w-5 h-5 text-blue-600 mr-3" />
                <span>Garansi {product.warranty}</span>
              </div>
              <div className="flex items-center">
                <RotateCcw className="w-5 h-5 text-orange-600 mr-3" />
                <span>{product.returnPolicy}</span>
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
                <p className="text-gray-700 leading-relaxed">{product.description}</p>
              </div>
            )}

            {activeTab === 'specifications' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {Object.entries(product.specifications).map(([key, value]) => (
                  <div key={key} className="flex justify-between py-3 border-b border-gray-100">
                    <span className="font-medium text-gray-900">{key}</span>
                    <span className="text-gray-600">{value}</span>
                  </div>
                ))}
              </div>
            )}

            {activeTab === 'reviews' && (
              <div>
                <div className="mb-6">
                  <h3 className="text-lg font-medium mb-4">Ulasan Pembeli</h3>
                  <div className="flex items-center space-x-4">
                    <div className="flex items-center">
                      <Star className="w-5 h-5 fill-yellow-400 text-yellow-400" />
                      <span className="ml-1 text-xl font-bold">{product.rating}</span>
                      <span className="ml-2 text-gray-500">dari 5</span>
                    </div>
                    <span className="text-gray-500">({product.reviews} ulasan)</span>
                  </div>
                </div>

                <div className="space-y-6">
                  {reviewsData.map((review) => (
                    <div key={review.id} className="border-b border-gray-100 pb-6">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center">
                          <span className="font-medium">{review.user}</span>
                          <div className="flex items-center ml-3">
                            {[...Array(5)].map((_, i) => (
                              <Star
                                key={i}
                                className={`w-4 h-4 ${
                                  i < review.rating
                                    ? 'fill-yellow-400 text-yellow-400'
                                    : 'text-gray-300'
                                }`}
                              />
                            ))}
                          </div>
                        </div>
                        <span className="text-sm text-gray-500">{review.date}</span>
                      </div>
                      
                      <p className="text-gray-700 mb-3">{review.comment}</p>
                      
                      {review.images.length > 0 && (
                        <div className="flex space-x-2 mb-3">
                          {review.images.map((image, index) => (
                            <img
                              key={index}
                              src={image}
                              alt=""
                              className="w-16 h-16 object-cover rounded-lg"
                            />
                          ))}
                        </div>
                      )}
                      
                      <button className="text-sm text-gray-500 hover:text-gray-700">
                        Membantu ({review.helpful})
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}