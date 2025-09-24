'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

export interface Product {
  id: string;
  name: string;
  price: number;
  originalPrice?: number;
  stock: number;
  category: string;
  categoryId?: number; // Add categoryId field
  status: 'active' | 'inactive';
  image: string;
  description: string;
  sold: number;
  weight?: number;
  brand?: string;
  condition?: string;
  highlights?: string;
  categoryFields?: any;
  sku?: string; // Add sku field
  country?: string; // Add country field
  rating?: number;
  reviewCount?: number;
  store?: {
    name: string;
    location: string;
  };
  discount?: number;
}

// API function to fetch products from backend
const fetchProductsFromAPI = async (): Promise<Product[]> => {
  try {
    const response = await fetch('http://127.0.0.1:8000/api/products/products/');
    if (!response.ok) {
      // If it's a 403 error, just return empty array silently
      if (response.status === 403) {
        console.log('Products API returned 403, using empty product list');
        return [];
      }
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    const data = await response.json();
    
    // Transform backend data to frontend format
    const products = data.results || data;
    return products.map((product: any) => ({
      id: product.id.toString(),
      name: product.name,
      price: parseFloat(product.price),
      stock: product.stock,
      category: product.category?.name || 'Uncategorized',
      status: product.is_active ? 'active' : 'inactive',
      image: product.image || '/api/placeholder/400/400',
      description: product.description,
      sold: 0, // Backend doesn't provide this directly
      weight: product.weight,
      brand: product.brand || product.custom_brand,
      condition: product.condition,
      highlights: product.highlights,
      categoryFields: product.category_fields,
      rating: 4.5, // Default rating since backend doesn't provide this directly
      reviewCount: product.reviews?.length || 0,
      store: {
        name: product.store_name || product.seller_name || 'Unknown Store',
        location: 'Indonesia'
      },
      discount: 0 // Calculate if originalPrice is available
    }));
  } catch (error) {
    console.error('Error fetching products from API:', error);
    // Return empty array if API fails
    return [];
  }
};

// No dummy data - only use API data

interface ProductContextType {
  products: Product[];
  loading: boolean;
  addProduct: (product: Product) => void;
  updateProduct: (id: string, product: Partial<Product>) => void;
  deleteProduct: (id: string) => void;
  getProductById: (id: string) => Product | undefined;
}

const ProductContext = createContext<ProductContextType | undefined>(undefined);

export const useProducts = () => {
  const context = useContext(ProductContext);
  if (context === undefined) {
    throw new Error('useProducts must be used within a ProductProvider');
  }
  return context;
};

export const ProductProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  // Load products from API on mount
  useEffect(() => {
    const loadProducts = async () => {
      setLoading(true);
      try {
        const apiProducts = await fetchProductsFromAPI();
        setProducts(apiProducts);
      } catch (error) {
        console.error('Failed to load products from API:', error);
        setProducts([]); // Set empty array if API fails
      } finally {
        setLoading(false);
      }
    };

    loadProducts();
  }, []);

  const addProduct = async (product: Product) => {
    try {
      // No authentication required for now

      // Prepare product data for API
      const productData = {
        name: product.name,
        description: product.description || '', // Ensure description is not undefined
        price: parseFloat(product.price.toString()), // Ensure price is a number
        stock: parseInt(product.stock.toString()), // Ensure stock is an integer
        category: product.categoryId || 1, // Use category field (ForeignKey expects ID)
        brand: product.brand || '',
        condition: product.condition || 'new',
        highlights: product.highlights || '',
        weight: product.weight ? parseFloat(product.weight.toString()) : null,
        is_active: product.status === 'active',
        sku: product.sku || '',
        country: product.country || '',
        category_fields: product.categoryFields || {}
      };

      // Send to backend API
      const response = await fetch('http://127.0.0.1:8000/api/products/seller/products/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(productData)
      });

      if (!response.ok) {
        // Handle 403 errors gracefully
        if (response.status === 403) {
          throw new Error('Anda perlu login untuk menambahkan produk');
        }
        const errorData = await response.json();
        throw new Error(errorData.detail || `HTTP error! status: ${response.status}`);
      }

      const savedProduct = await response.json();
      
      // Transform backend response to frontend format
      const transformedProduct: Product = {
        id: savedProduct.id.toString(),
        name: savedProduct.name,
        price: parseFloat(savedProduct.price),
        stock: savedProduct.stock,
        category: savedProduct.category?.name || 'Uncategorized',
        status: savedProduct.is_active ? 'active' : 'inactive',
        image: savedProduct.image || product.image,
        description: savedProduct.description,
        brand: savedProduct.brand,
        condition: savedProduct.condition,
        highlights: savedProduct.highlights,
        weight: savedProduct.weight,
        categoryId: savedProduct.category?.id,
        categoryFields: product.categoryFields,
        rating: 4.5,
        reviewCount: 0,
        store: product.store
      };

      // Add to local state
      setProducts(prev => {
        const newProducts = [transformedProduct, ...prev];
        return newProducts;
      });

      return transformedProduct;
    } catch (error) {
      console.error('Error adding product to backend:', error);
      throw error;
    }
  };

  const updateProduct = (id: string, updatedProduct: Partial<Product>) => {
    setProducts(prev => 
      prev.map(product => 
        product.id === id ? { ...product, ...updatedProduct } : product
      )
    );
  };

  const deleteProduct = (id: string) => {
    setProducts(prev => prev.filter(product => product.id !== id));
  };

  const getProductById = (id: string) => {
    return products.find(product => product.id === id);
  };

  const value: ProductContextType = {
    products,
    loading,
    addProduct,
    updateProduct,
    deleteProduct,
    getProductById,
  };

  return (
    <ProductContext.Provider value={value}>
      {children}
    </ProductContext.Provider>
  );
};