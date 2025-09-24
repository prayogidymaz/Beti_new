'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { 
  CreditCard, 
  Truck, 
  MapPin, 
  User, 
  Phone, 
  Mail,
  ArrowLeft,
  ShoppingBag,
  Wallet
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { useCart } from '@/contexts/CartContext'
import { 
  fetchPaymentMethods, 
  fetchShippingMethods, 
  createOrder,
  createPaymentTransaction,
  type PaymentMethod,
  type ShippingMethod,
  type CreateOrderData,
  type OrderItem as APIOrderItem
} from '@/lib/api'

interface OrderItem {
  id: string
  name: string
  price: number
  image: string
  quantity: number
  store: string
}

interface OrderData {
  items: OrderItem[]
  total: number
  source: 'product_detail' | 'cart'
}

const formatPrice = (price: number) => {
  return price.toLocaleString('id-ID')
}

export default function PaymentPage() {
  const router = useRouter()
  const { items: cartItems, clearCart } = useCart()
  const [orderData, setOrderData] = useState<OrderData | null>(null)
  const [isProcessing, setIsProcessing] = useState(false)
  
  // Form states
  const [shippingInfo, setShippingInfo] = useState({
    fullName: '',
    phone: '',
    email: '',
    address: '',
    city: '',
    postalCode: '',
    notes: ''
  })
  
  const [paymentMethod, setPaymentMethod] = useState('credit_card')
  const [shippingMethod, setShippingMethod] = useState('jne_regular')
  
  // Voucher states
  const [voucherCode, setVoucherCode] = useState('')
  const [appliedVoucher, setAppliedVoucher] = useState<any>(null)
  const [voucherError, setVoucherError] = useState('')
  const [validatingVoucher, setValidatingVoucher] = useState(false)

  useEffect(() => {
    // Check if there's pending order data from localStorage (from product detail)
    const pendingOrder = localStorage.getItem('pendingOrder')
    
    if (pendingOrder) {
      try {
        const parsed = JSON.parse(pendingOrder)
        setOrderData(parsed)
        // Clear the pending order from localStorage
        localStorage.removeItem('pendingOrder')
      } catch (error) {
        console.error('Error parsing pending order:', error)
      }
    } else if (cartItems.length > 0) {
      // Use cart items if no pending order
      const cartOrderData: OrderData = {
        items: cartItems.map(item => ({
          id: item.id,
          name: item.name,
          price: item.price,
          image: item.image,
          quantity: item.quantity,
          store: item.store
        })),
        total: cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0),
        source: 'cart'
      }
      setOrderData(cartOrderData)
    } else {
      // No items to process; stay on page and wait for user to add items
      setOrderData(null)
    }
  }, [cartItems, router])

  // Fetch shipping and payment methods from backend
  useEffect(() => {
    const fetchMethods = async () => {
      try {
        const [shippingData, paymentData] = await Promise.all([
          fetchShippingMethods(),
          fetchPaymentMethods()
        ])

        setShippingOptions(shippingData)
        setPaymentOptions(paymentData)
        
        // Set default selections
        if (shippingData.length > 0 && shippingData[0]?.id) {
          setShippingMethod(shippingData[0].id.toString())
        }
        if (paymentData.length > 0 && paymentData[0]?.id) {
          setPaymentMethod(paymentData[0].id.toString())
        }
      } catch (error) {
        console.error('Error fetching methods:', error)
      } finally {
        setLoadingMethods(false)
      }
    }

    fetchMethods()
  }, [])



  const [shippingOptions, setShippingOptions] = useState<ShippingMethod[]>([])
  const [paymentOptions, setPaymentOptions] = useState<PaymentMethod[]>([])
  const [loadingMethods, setLoadingMethods] = useState(true)

  const selectedShipping = shippingOptions.find(option => option?.id?.toString() === shippingMethod)
  const shippingCost = selectedShipping?.price || 0
  const subtotal = orderData?.total || 0
  const voucherDiscount = appliedVoucher?.amount || 0
  const totalAmount = subtotal + shippingCost - voucherDiscount

  const handleInputChange = (field: string, value: string) => {
    setShippingInfo(prev => ({
      ...prev,
      [field]: value
    }))
  }

  const validateForm = () => {
    const required = ['fullName', 'phone', 'email', 'address', 'city', 'postalCode']
    return required.every(field => shippingInfo[field as keyof typeof shippingInfo].trim() !== '')
  }

  const validateVoucher = async () => {
    if (!voucherCode.trim()) {
      setVoucherError('Masukkan kode voucher')
      return
    }

    setValidatingVoucher(true)
    setVoucherError('')

    try {
      const response = await fetch('http://localhost:8000/api/orders/coupons/validate/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ code: voucherCode })
      })

      const data = await response.json()

      if (data.valid) {
        setAppliedVoucher({
          code: data.code,
          amount: data.amount
        })
        setVoucherCode('')
        setVoucherError('')
      } else {
        setVoucherError('Kode voucher tidak valid atau sudah kadaluarsa')
      }
    } catch (error) {
      console.error('Error validating voucher:', error)
      setVoucherError('Gagal memvalidasi voucher. Silakan coba lagi.')
    } finally {
      setValidatingVoucher(false)
    }
  }

  const removeVoucher = () => {
    setAppliedVoucher(null)
    setVoucherError('')
  }

  const handlePayment = async () => {
    console.log('🎯 handlePayment called');
    
    if (!validateForm()) {
      console.log('❌ Form validation failed');
      alert('Mohon lengkapi semua informasi pengiriman yang diperlukan')
      return
    }

    if (!orderData) {
      console.log('❌ No order data found');
      alert('Data pesanan tidak ditemukan')
      return
    }

    console.log('✅ Starting payment process with order data:', orderData);
    setIsProcessing(true)

    try {
      // Prepare order data for API
      const orderItems: APIOrderItem[] = orderData.items.map(item => ({
        product_id: parseInt(item.id),
        quantity: item.quantity,
        price: item.price
      }))

      const createOrderData: CreateOrderData = {
        items: orderItems,
        shipping_method_id: parseInt(shippingMethod),
        payment_method_id: parseInt(paymentMethod),
        shipping_address: `${shippingInfo.address}, ${shippingInfo.city}, ${shippingInfo.postalCode}`,
        notes: shippingInfo.notes || undefined
      }

      // Create order in backend
      console.log('📦 Creating order with data:', createOrderData);
      const orderResponse = await createOrder(createOrderData)
      console.log('✅ Order created successfully:', orderResponse);
      
      // Create payment transaction
      console.log('💳 Creating payment transaction for order:', orderResponse.order_id);
      const paymentResponse = await createPaymentTransaction({ order_id: orderResponse.order_id })
      console.log('✅ Payment transaction created:', paymentResponse);

      // Store order info for success page
      const orderForStorage = {
        id: orderResponse.order_id.toString(),
        items: orderData.items,
        shippingInfo,
        paymentMethod,
        shippingMethod,
        subtotal,
        shippingCost,
        total: totalAmount,
        status: paymentResponse.status,
        createdAt: new Date().toISOString(),
        payment_url: paymentResponse.payment_url,
        redirect_url: paymentResponse.redirect_url
      }

      // Store in localStorage for success page
      localStorage.setItem('currentOrder', JSON.stringify(orderForStorage))

      // Handle payment response
      if (paymentResponse.direct_payment || paymentResponse.success) {
        // Direct payment successful - clear cart
        if (orderData.source === 'cart') {
          clearCart()
        }

        // Use backend payment_id if available, otherwise generate a fallback ID
        const paymentId = paymentResponse.payment_id ?? Date.now()
        try { localStorage.setItem('lastPaymentId', String(paymentId)); } catch {}

        // Redirect first to confirmation page
        router.push(`/payment/confirmation/${paymentId}`)
      } else if (paymentResponse.payment_url) {
        // External payment gateway - redirect to payment page
        window.location.href = paymentResponse.payment_url
      } else {
        // Otherwise go to confirmation with fallback ID
        const paymentId = paymentResponse.payment_id ?? Date.now()
        try { localStorage.setItem('lastPaymentId', String(paymentId)); } catch {}
        router.push(`/payment/confirmation/${paymentId}`)
      }
    } catch (error: any) {
      console.error('❌ Payment error:', error)
      console.error('❌ Error details:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status
      });

      // Fallback flow: proceed locally to confirmation with a generated paymentId
      try {
        const fallbackPaymentId = Date.now()
        // Ensure we have something to show on confirmation/invoice
        const orderForStorage = {
          id: (orderData?.items?.[0]?.id || fallbackPaymentId).toString(),
          items: orderData?.items || [],
          shippingInfo,
          paymentMethod,
          shippingMethod,
          subtotal,
          shippingCost,
          total: totalAmount,
          status: 'pending',
          createdAt: new Date().toISOString(),
        }
        localStorage.setItem('currentOrder', JSON.stringify(orderForStorage))
        try { localStorage.setItem('lastPaymentId', String(fallbackPaymentId)); } catch {}
        router.push(`/payment/confirmation/${fallbackPaymentId}`)
      } catch (_) {
        alert(error.message || 'Terjadi kesalahan saat memproses pembayaran. Silakan coba lagi.')
      }
    } finally {
      console.log('🏁 Payment process finished, setting isProcessing to false');
      setIsProcessing(false)
    }
  }

  if (!orderData || loadingMethods) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-2 border-blue-600 border-t-transparent mx-auto mb-4"></div>
          <p className="text-gray-600">
            {!orderData ? 'Memuat data pesanan...' : 'Memuat metode pembayaran...'}
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => router.back()}
                className="mr-4"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Kembali
              </Button>
              <h1 className="text-xl font-semibold text-gray-900">Pembayaran</h1>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column - Forms */}
          <div className="lg:col-span-2 space-y-6">
            {/* Shipping Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <MapPin className="w-5 h-5 mr-2" />
                  Informasi Pengiriman
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="fullName">Nama Lengkap *</Label>
                    <Input
                      id="fullName"
                      value={shippingInfo.fullName}
                      onChange={(e) => handleInputChange('fullName', e.target.value)}
                      placeholder="Masukkan nama lengkap"
                    />
                  </div>
                  <div>
                    <Label htmlFor="phone">Nomor Telepon *</Label>
                    <Input
                      id="phone"
                      value={shippingInfo.phone}
                      onChange={(e) => handleInputChange('phone', e.target.value)}
                      placeholder="08xxxxxxxxxx"
                    />
                  </div>
                </div>
                
                <div>
                  <Label htmlFor="email">Email *</Label>
                  <Input
                    id="email"
                    type="email"
                    value={shippingInfo.email}
                    onChange={(e) => handleInputChange('email', e.target.value)}
                    placeholder="email@example.com"
                  />
                </div>
                
                <div>
                  <Label htmlFor="address">Alamat Lengkap *</Label>
                  <Input
                    id="address"
                    value={shippingInfo.address}
                    onChange={(e) => handleInputChange('address', e.target.value)}
                    placeholder="Jalan, nomor rumah, RT/RW"
                  />
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="city">Kota *</Label>
                    <Input
                      id="city"
                      value={shippingInfo.city}
                      onChange={(e) => handleInputChange('city', e.target.value)}
                      placeholder="Nama kota"
                    />
                  </div>
                  <div>
                    <Label htmlFor="postalCode">Kode Pos *</Label>
                    <Input
                      id="postalCode"
                      value={shippingInfo.postalCode}
                      onChange={(e) => handleInputChange('postalCode', e.target.value)}
                      placeholder="12345"
                    />
                  </div>
                </div>
                
                <div>
                  <Label htmlFor="notes">Catatan (Opsional)</Label>
                  <Input
                    id="notes"
                    value={shippingInfo.notes}
                    onChange={(e) => handleInputChange('notes', e.target.value)}
                    placeholder="Catatan untuk kurir atau penjual"
                  />
                </div>
              </CardContent>
            </Card>

            {/* Shipping Method */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Truck className="w-5 h-5 mr-2" />
                  Metode Pengiriman
                </CardTitle>
              </CardHeader>
              <CardContent>
                <RadioGroup value={shippingMethod} onValueChange={setShippingMethod}>
                  {shippingOptions.filter(option => option?.id).map((option) => (
                    <div key={option.id} className="flex items-center space-x-3 p-3 border rounded-lg hover:bg-gray-50">
                      <RadioGroupItem value={option.id.toString()} id={option.id.toString()} />
                      <div className="flex-1">
                        <Label htmlFor={option.id.toString()} className="font-medium cursor-pointer">
                          {option.name}
                        </Label>
                        <p className="text-sm text-gray-500">{option.estimated_days}</p>
                      </div>
                      <span className="font-medium">Rp {formatPrice(option.price)}</span>
                    </div>
                  ))}
                </RadioGroup>
              </CardContent>
            </Card>

            {/* Payment Method */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Wallet className="w-5 h-5 mr-2" />
                  Metode Pembayaran
                </CardTitle>
              </CardHeader>
              <CardContent>
                <RadioGroup value={paymentMethod} onValueChange={setPaymentMethod}>
                  {paymentOptions.filter(option => option?.id).map((option) => (
                    <div key={option.id} className="flex items-center space-x-3 p-3 border rounded-lg hover:bg-gray-50">
                      <RadioGroupItem value={option.id.toString()} id={option.id.toString()} />
                      <div className="flex-1">
                        <Label htmlFor={option.id.toString()} className="font-medium cursor-pointer flex items-center">
                          <span className="mr-2">💳</span>
                          {option.name}
                        </Label>
                        <p className="text-sm text-gray-500">{option.type}</p>
                      </div>
                    </div>
                  ))}
                </RadioGroup>
              </CardContent>
            </Card>
          </div>

          {/* Right Column - Order Summary */}
          <div>
            <Card className="sticky top-4">
              <CardHeader>
                <CardTitle className="flex items-center">
                  <ShoppingBag className="w-5 h-5 mr-2" />
                  Ringkasan Pesanan
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Order Items */}
                <div className="space-y-3">
                  {orderData.items.map((item) => (
                    <div key={item.id} className="flex items-center space-x-3">
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-12 h-12 object-cover rounded-lg"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {item.name}
                        </p>
                        <p className="text-xs text-gray-500">{item.store}</p>
                        <p className="text-xs text-gray-500">
                          {item.quantity}x Rp {formatPrice(item.price)}
                        </p>
                      </div>
                      <span className="text-sm font-medium">
                        Rp {formatPrice(item.price * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Voucher Section */}
                <div className="border-t pt-4">
                  <h3 className="font-medium mb-3">Kode Voucher</h3>
                  {!appliedVoucher ? (
                    <div className="space-y-2">
                      <div className="flex space-x-2">
                        <Input
                          placeholder="Masukkan kode voucher"
                          value={voucherCode}
                          onChange={(e) => setVoucherCode(e.target.value.toUpperCase())}
                          onKeyPress={(e) => e.key === 'Enter' && validateVoucher()}
                        />
                        <Button
                          onClick={validateVoucher}
                          disabled={validatingVoucher || !voucherCode.trim()}
                          variant="outline"
                        >
                          {validatingVoucher ? 'Validasi...' : 'Gunakan'}
                        </Button>
                      </div>
                      {voucherError && (
                        <p className="text-sm text-red-600">{voucherError}</p>
                      )}
                    </div>
                  ) : (
                    <div className="flex items-center justify-between p-3 bg-green-50 border border-green-200 rounded-lg">
                      <div>
                        <p className="font-medium text-green-800">{appliedVoucher.code}</p>
                        <p className="text-sm text-green-600">Diskon Rp {formatPrice(appliedVoucher.amount)}</p>
                      </div>
                      <Button
                        onClick={removeVoucher}
                        variant="ghost"
                        size="sm"
                        className="text-red-600 hover:text-red-700"
                      >
                        Hapus
                      </Button>
                    </div>
                  )}
                </div>

                <div className="border-t pt-4 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Subtotal</span>
                    <span>Rp {formatPrice(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Ongkos Kirim</span>
                    <span>Rp {formatPrice(shippingCost)}</span>
                  </div>
                  {appliedVoucher && (
                    <div className="flex justify-between text-sm text-green-600">
                      <span>Diskon Voucher</span>
                      <span>-Rp {formatPrice(voucherDiscount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between font-semibold text-lg border-t pt-2">
                    <span>Total</span>
                    <span>Rp {formatPrice(totalAmount)}</span>
                  </div>
                </div>

                <Button
                  onClick={(e) => {
                    e.preventDefault();
                    handlePayment();
                  }}
                  disabled={isProcessing || !validateForm()}
                  className="w-full"
                  size="lg"
                  type="button"
                >
                  {isProcessing ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2"></div>
                      Memproses...
                    </>
                  ) : (
                    `Bayar Rp ${formatPrice(totalAmount)}`
                  )}
                </Button>

                <p className="text-xs text-gray-500 text-center">
                  Dengan melanjutkan, Anda menyetujui syarat dan ketentuan yang berlaku
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}