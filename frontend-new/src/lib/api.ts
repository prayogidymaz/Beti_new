import axios, { AxiosError, AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import { getValidToken, getRefreshToken, clearTokens, setTokens, isTokenValid } from './token-utils';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

// Create axios instance
export const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Flag to prevent infinite refresh loops
let isRefreshing = false;
let failedQueue: Array<{
  resolve: (value?: any) => void;
  reject: (reason?: any) => void;
}> = [];

const processQueue = (error: any, token: string | null = null) => {
  failedQueue.forEach(({ resolve, reject }) => {
    if (error) {
      reject(error);
    } else {
      resolve(token);
    }
  });
  
  failedQueue = [];
};

// Request interceptor to add auth token
api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    // Only add Authorization header if we have a valid token
    const token = getValidToken();
    
    if (token && isTokenValid(token)) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    // If no valid token, don't add Authorization header at all
    // This allows public endpoints to work without 401 errors
    
    return config;
  },
  (error: unknown) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle auth errors and token refresh
api.interceptors.response.use(
  (response: AxiosResponse) => {
    return response;
  },
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

    // Handle 401 Unauthorized errors
    if (error.response?.status === 401 && originalRequest) {
      // If this is already a retry, or if it's a login/register request, don't retry
      if (originalRequest._retry || 
          originalRequest.url?.includes('/api/token/') ||
          originalRequest.url?.includes('/api/auth/login') ||
          originalRequest.url?.includes('/api/auth/register')) {
        
        // Clear tokens but don't redirect (authentication disabled for now)
        clearTokens();
        
        // Skip automatic redirect to login for now
        console.log('401 error occurred but auto-redirect disabled');
        
        return Promise.reject(error);
      }

      // Try to refresh token
      const refreshToken = getRefreshToken();
      
      if (refreshToken && !isRefreshing) {
        isRefreshing = true;
        originalRequest._retry = true;

        try {
          // Attempt to refresh the token
          const response = await axios.post(`${API_URL}/api/token/refresh/`, {
            refresh: refreshToken
          });

          const { access } = response.data;
          
          // Update tokens
          setTokens(access, refreshToken);
          
          // Process the queue with the new token
          processQueue(null, access);
          
          // Retry the original request with new token
          if (originalRequest.headers) {
            originalRequest.headers.Authorization = `Bearer ${access}`;
          }
          
          return api(originalRequest);
          
        } catch (refreshError) {
          // Refresh failed, clear tokens but don't redirect
          processQueue(refreshError, null);
          clearTokens();
          
          console.log('Token refresh failed but auto-redirect disabled');
          
          return Promise.reject(refreshError);
        } finally {
          isRefreshing = false;
        }
      }

      // If we're already refreshing, queue this request
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        }).then(token => {
          if (originalRequest.headers && token) {
            originalRequest.headers.Authorization = `Bearer ${token}`;
          }
          return api(originalRequest);
        }).catch(err => {
          return Promise.reject(err);
        });
      }

      // No refresh token available, clear everything but don't redirect
      clearTokens();
      console.log('No refresh token available but auto-redirect disabled');
    }

    return Promise.reject(error);
  }
);

// API endpoints
export const endpoints = {
  // Auth
  login: '/api/token/',
  register: '/api/auth/register/',
  logout: '/api/auth/logout/',
  profile: '/api/users/profile/',
  refreshToken: '/api/token/refresh/',
  
  // Products
  products: '/api/products/',
  productDetail: (id: string) => `/api/products/${id}/`,
  categories: '/api/products/categories/',
  brands: '/api/products/brands/',
  brandsByCategory: (categoryId: string) => `/api/products/categories/${categoryId}/brands/`,
  
  // Cart
  cart: '/api/cart/',
  cartAdd: '/api/cart/add/',
  cartUpdate: (id: string) => `/api/cart/update/${id}/`,
  cartRemove: (id: string) => `/api/cart/remove/${id}/`,
  
  // Orders
  orders: '/api/orders/',
  orderDetail: (id: string) => `/api/orders/${id}/`,
  orderCreate: '/api/orders/checkout/',
  
  // Payments
  paymentMethods: '/api/orders/masters/payment-methods/',
  shippingMethods: '/api/orders/masters/shipping-methods/',
  createPayment: '/api/payments/create-transaction/',
  
  // Seller
  sellerProducts: '/api/products/seller/products/',
  sellerOrders: '/api/seller/orders/',
  sellerDashboard: '/api/seller/dashboard/',
};

// Type definitions
export interface Category {
  id: number;
  name: string;
  slug: string;
  description?: string;
  is_active?: boolean;
  created_at?: string;
}

export interface Brand {
  id: number;
  name: string;
  slug: string;
  description?: string;
  is_active?: boolean;
  created_at?: string;
}

export interface BrandsByCategory {
  category: {
    id: number;
    name: string;
  };
  brands: Brand[];
}

// Mock data for development
const mockCategories: Category[] = [
  { id: 1, name: 'Elektronik', slug: 'elektronik', is_active: true },
  { id: 2, name: 'Fashion', slug: 'fashion', is_active: true },
  { id: 3, name: 'Rumah & Taman', slug: 'rumah-taman', is_active: true },
  { id: 4, name: 'Olahraga', slug: 'olahraga', is_active: true },
  { id: 5, name: 'Kecantikan', slug: 'kecantikan', is_active: true },
];

const mockBrands: Brand[] = [
  { id: 1, name: 'Samsung', slug: 'samsung', is_active: true },
  { id: 2, name: 'Apple', slug: 'apple', is_active: true },
  { id: 3, name: 'Nike', slug: 'nike', is_active: true },
  { id: 4, name: 'Adidas', slug: 'adidas', is_active: true },
  { id: 5, name: 'Uniqlo', slug: 'uniqlo', is_active: true },
];

// API functions with improved error handling
export const fetchCategories = async (): Promise<Category[]> => {
  try {
    const response = await api.get(endpoints.categories);
    // Handle paginated response
    return response.data.results || response.data;
  } catch (error: any) {
    // Only log error if it's not a network connection error
    if (error.code !== 'ECONNREFUSED' && error.code !== 'ERR_NETWORK') {
      console.warn('Categories API unavailable, using mock data:', error.message);
    }
    // Return mock data when API is not available
    return mockCategories;
  }
};

export const fetchBrandsByCategory = async (categoryId: number): Promise<BrandsByCategory> => {
  try {
    const response = await api.get(endpoints.brandsByCategory(categoryId.toString()));
    return response.data;
  } catch (error: any) {
    console.warn('Brands API unavailable, using mock data:', error.message);
    // Return mock data
    return {
      category: { id: categoryId, name: 'Category' },
      brands: mockBrands.slice(0, 3)
    };
  }
};

export const fetchBrands = async (): Promise<Brand[]> => {
  try {
    const response = await api.get(endpoints.brands);
    return response.data.results || response.data;
  } catch (error: any) {
    console.warn('Brands API unavailable, using mock data:', error.message);
    return mockBrands;
  }
};

// Auth API functions
export const loginUser = async (credentials: { username: string; password: string }) => {
  try {
    const response = await api.post(endpoints.login, credentials);
    const { access, refresh } = response.data;
    
    // Store tokens
    setTokens(access, refresh);
    
    return response.data;
  } catch (error: any) {
    throw new Error((error as any)?.response?.data?.detail || 'Login failed');
  }
};

export const refreshAccessToken = async (): Promise<string | null> => {
  try {
    const refreshToken = getRefreshToken();
    if (!refreshToken) {
      throw new Error('No refresh token available');
    }

    const response = await axios.post(`${API_URL}${endpoints.refreshToken}`, {
      refresh: refreshToken
    });

    const { access } = response.data;
    setTokens(access, refreshToken);
    
    return access;
  } catch (error) {
    clearTokens();
    return null;
  }
};

// Payment types
export interface PaymentMethod {
  id: number;
  name: string;
  type: string;
  is_active: boolean;
}

export interface ShippingMethod {
  id: number;
  name: string;
  price: number;
  estimated_days: string;
  is_active: boolean;
}

export interface OrderItem {
  product_id: number;
  quantity: number;
  price: number;
}

export interface CreateOrderData {
  items: OrderItem[];
  shipping_method_id: number;
  payment_method_id: number;
  shipping_address: string;
  notes?: string;
}

export interface PaymentResponse {
  order_id: number;
  payment_id?: number;
  payment_url?: string;
  redirect_url?: string;
  token?: string;
  status: string;
  success?: boolean;
  message?: string;
  direct_payment?: boolean;
  order_status?: string;
}

// Jastip types
export interface JastipRequest {
  id: number;
  user: string;
  item_name: string;
  brand: string;
  estimated_price: number;
  item_detail: string;
  country_to_buy: string;
  status: 'pending' | 'accepted' | 'rejected';
  created_at: string;
}

// Jastip API functions
export const fetchJastipRequests = async (): Promise<JastipRequest[]> => {
  try {
    const response = await api.get('/api/jastip/');
    return response.data.results || response.data;
  } catch (error: any) {
    console.error('Error fetching jastip requests:', error);
    return [];
  }
};

export const createJastipRequest = async (data: Omit<JastipRequest, 'id' | 'user' | 'status' | 'created_at'>) => {
  try {
    const response = await api.post('/api/jastip/', data);
    return response.data;
  } catch (error: any) {
    throw new Error((error as any)?.response?.data?.detail || 'Failed to create jastip request');
  }
};

// Payment API functions
export const fetchPaymentMethods = async (): Promise<PaymentMethod[]> => {
  try {
    const response = await api.get(endpoints.paymentMethods);
    const data = response.data.results || response.data;
    
    // Transform backend data structure to frontend interface
    return data.map((item: any, index: number) => ({
      id: index + 1, // Use index as ID since backend uses code
      name: item.name,
      type: item.code,
      is_active: true
    }));
  } catch (error: any) {
    console.warn('Payment methods API unavailable:', error.message);
    // Return mock data
    return [
      { id: 1, name: 'Transfer Bank', type: 'bank_transfer', is_active: true },
      { id: 2, name: 'E-Wallet', type: 'ewallet', is_active: true },
      { id: 3, name: 'Credit Card', type: 'credit_card', is_active: true },
    ];
  }
};

export const fetchShippingMethods = async (): Promise<ShippingMethod[]> => {
  try {
    const response = await api.get(endpoints.shippingMethods);
    const data = response.data.results || response.data;
    
    // Transform backend data structure to frontend interface
    return data.map((item: any, index: number) => ({
      id: index + 1, // Use index as ID since backend uses code
      name: item.name,
      price: item.price,
      estimated_days: '2-3 hari', // Default estimation since backend doesn't provide this
      is_active: true
    }));
  } catch (error: any) {
    console.warn('Shipping methods API unavailable:', error.message);
    // Return mock data
    return [
      { id: 1, name: 'Reguler', price: 10000, estimated_days: '3-5 hari', is_active: true },
      { id: 2, name: 'Express', price: 20000, estimated_days: '1-2 hari', is_active: true },
      { id: 3, name: 'Same Day', price: 35000, estimated_days: 'Hari ini', is_active: true },
    ];
  }
};

// Helper functions to get method codes from IDs
const getPaymentMethodCode = async (id: number): Promise<string> => {
  try {
    const response = await api.get(endpoints.paymentMethods);
    const methods = response.data.results || response.data;
    const method = methods[id - 1]; // ID is 1-based, array is 0-based
    return method?.code || 'va_bca'; // Default fallback
  } catch (error) {
    return 'va_bca'; // Default fallback
  }
};

const getShippingMethodCode = async (id: number): Promise<string> => {
  try {
    const response = await api.get(endpoints.shippingMethods);
    const methods = response.data.results || response.data;
    const method = methods[id - 1]; // ID is 1-based, array is 0-based
    return method?.code || 'jne'; // Default fallback
  } catch (error) {
    return 'jne'; // Default fallback
  }
};

export const createOrder = async (orderData: CreateOrderData): Promise<PaymentResponse> => {
  try {
    // Get method codes from IDs
    const paymentMethodCode = await getPaymentMethodCode(orderData.payment_method_id);
    const shippingMethodCode = await getShippingMethodCode(orderData.shipping_method_id);
    
    // Transform data to match backend expectations
    const backendData = {
      order_type: 'product',
      items: orderData.items.map(item => ({
        product_id: item.product_id,
        quantity: item.quantity
      })),
      payment_method: paymentMethodCode,
      shipping_method: shippingMethodCode,
      shipping_fee: 0, // Will be calculated by backend
      notes: orderData.notes
    };
    
    const response = await api.post(endpoints.orderCreate, backendData);
    
    // Transform response to match frontend expectations
    const backendResponse = response.data;
    return {
      order_id: backendResponse.order?.id || 0,
      payment_url: backendResponse.payment_url,
      status: backendResponse.order?.status || 'pending'
    };
  } catch (error: any) {
    throw new Error((error as any)?.response?.data?.detail || 'Failed to create order');
  }
};

export const createPaymentTransaction = async (payload: { order_id: number; ref?: string }) => {
  try {
    console.log('🚀 Starting payment transaction with payload:', payload);
    console.log('🌐 Making request to:', '/api/payments/manual/create-transaction/');
    
    const response = await api.post('/api/payments/manual/create-transaction/', payload);
    
    console.log('✅ Payment transaction successful:', response.data);
    return response.data; // akan ada { message, invoice, order }
  } catch (error: any) {
    console.error('❌ Payment transaction error:', error);
    console.error('❌ Error response:', (error as any)?.response?.data);
    console.error('❌ Error status:', (error as any)?.response?.status);
    console.error('❌ Error headers:', (error as any)?.response?.headers);
    
    const errMsg = 
      (error as any)?.response?.data?.detail || 
      (error as any)?.response?.data?.error || 
      (error as any)?.response?.data?.message || 
      JSON.stringify((error as any)?.response?.data) || 
      (error as any)?.message || 
      'Gagal membuat pembayaran manual';
    throw new Error(errMsg);
  }
};

// Invoice types
export interface InvoiceItem {
  id: number;
  product_name: string;
  quantity: number;
  price: number;
  total: number;
}

export interface InvoiceData {
  id: number;
  order_id: number;
  invoice_number: string;
  status: string;
  total_amount: number;
  payment_method: string;
  shipping_method: string;
  shipping_address: string;
  created_at: string;
  paid_at?: string;
  items: InvoiceItem[];
  customer: {
    name: string;
    email: string;
  };
}

// Invoice API functions
export const fetchInvoiceDetails = async (invoiceId: string): Promise<InvoiceData> => {
  try {
    console.log('📄 Fetching invoice details for ID:', invoiceId);
    
    const response = await api.get(`/api/payments/${invoiceId}/invoice/`);
    
    console.log('📄 Invoice details response:', response.data);
    
    // Transform backend response to frontend format
    const invoiceData = response.data;
    const orderDetails = invoiceData.order_details;
    
    return {
      id: invoiceData.payment_id,
      order_id: orderDetails?.id || 0,
      invoice_number: invoiceData.invoice_number,
      status: invoiceData.status === 'settlement' ? 'paid' : invoiceData.status,
      total_amount: parseFloat(invoiceData.amount || '0'),
      payment_method: invoiceData.payment_method || 'Manual Transfer',
      shipping_method: 'Reguler', // Default since not provided by backend
      shipping_address: orderDetails?.shipping_address?.address || 'Alamat tidak tersedia',
      created_at: invoiceData.payment_date || invoiceData.created_at,
      paid_at: invoiceData.payment_date,
      items: orderDetails?.items?.map((item: any) => ({
        id: item.id,
        product_name: item.product_name,
        quantity: item.quantity,
        price: parseFloat(item.price || '0'),
        total: parseFloat(item.total_price || '0')
      })) || [],
      customer: {
        name: orderDetails?.shipping_address?.full_name || 'Customer',
        email: 'customer@example.com' // Backend doesn't provide email in invoice
      }
    };
  } catch (error: any) {
    console.error('❌ Error fetching invoice details:', error);
    console.error('❌ Error response:', (error as any)?.response?.data);
    console.error('❌ Error status:', (error as any)?.response?.status);

    // Fallback: build invoice data from localStorage currentOrder if backend is unavailable
    try {
      if (typeof window !== 'undefined') {
        const stored = localStorage.getItem('currentOrder');
        if (stored) {
          const order = JSON.parse(stored);
          const fallback: InvoiceData = {
            id: Number(invoiceId),
            order_id: Number(order.id) || 0,
            invoice_number: `INV-${invoiceId}`,
            status: 'paid',
            total_amount: Number(order.total) || 0,
            payment_method: 'Manual Transfer',
            shipping_method: 'Reguler',
            shipping_address: `${order.shippingInfo?.address || ''}, ${order.shippingInfo?.city || ''} ${order.shippingInfo?.postalCode || ''}`.trim(),
            created_at: order.createdAt || new Date().toISOString(),
            paid_at: new Date().toISOString(),
            items: (order.items || []).map((item: any, idx: number) => ({
              id: idx + 1,
              product_name: item.name,
              quantity: item.quantity,
              price: Number(item.price) || 0,
              total: (Number(item.price) || 0) * (Number(item.quantity) || 0),
            })),
            customer: {
              name: order.shippingInfo?.fullName || 'Customer',
              email: order.shippingInfo?.email || 'customer@example.com',
            },
          };
          return fallback;
        }
      }
    } catch (_) {
      // ignore and throw error below
    }

    const errMsg =
      (error as any)?.response?.data?.detail ||
      (error as any)?.response?.data?.error ||
      (error as any)?.response?.data?.message ||
      (error as any)?.message ||
      'Gagal memuat detail invoice';
    throw new Error(errMsg);
  }
};

export default api;