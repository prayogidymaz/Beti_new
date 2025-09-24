'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { CheckCircle, Download, ArrowLeft, Package, Calendar, CreditCard, User, MapPin } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'

interface PaymentDetails {
  payment_id: number
  order_id: number
  amount: number
  status: string
  payment_method: string
  created_at: string
  order: {
    id: number
    total_amount: number
    status: string
    created_at: string
    items: Array<{
      id: number
      product_name: string
      quantity: number
      price: number
      total_price: number
    }>
    shipping_address: {
      full_name: string
      phone: string
      address: string
      city: string
      postal_code: string
    }
  }
}

const formatPrice = (price: number) => {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(price)
}

const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleDateString('id-ID', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

export default function PaymentConfirmationPage() {
  const params = useParams()
  const router = useRouter()
  const paymentId = params.paymentId as string
  const [paymentDetails, setPaymentDetails] = useState<PaymentDetails | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchPaymentDetails = async () => {
      try {
        // Try to fetch from backend API first
        try {
          const response = await fetch(`http://localhost:8000/api/payments/${paymentId}/invoice/`)
          if (response.ok) {
            const invoiceData = await response.json()
            
            // Transform backend invoice data to frontend format
            const backendPaymentDetails: PaymentDetails = {
              payment_id: invoiceData.payment.id,
              order_id: invoiceData.order.id,
              amount: parseFloat(invoiceData.payment.amount),
              status: invoiceData.payment.status,
              payment_method: invoiceData.payment.payment_method || 'Direct Payment',
              created_at: invoiceData.payment.created_at,
              order: {
                id: invoiceData.order.id,
                total_amount: parseFloat(invoiceData.order.total_amount),
                status: invoiceData.order.status,
                created_at: invoiceData.order.created_at,
                items: invoiceData.order.items.map((item: any) => ({
                  id: item.id,
                  product_name: item.product_name,
                  quantity: item.quantity,
                  price: parseFloat(item.price),
                  total_price: parseFloat(item.total_price)
                })),
                shipping_address: {
                  full_name: invoiceData.order.shipping_address?.full_name || 'Customer',
                  phone: invoiceData.order.shipping_address?.phone || '',
                  address: invoiceData.order.shipping_address?.address || '',
                  city: invoiceData.order.shipping_address?.city || '',
                  postal_code: invoiceData.order.shipping_address?.postal_code || ''
                }
              }
            }
            
            setPaymentDetails(backendPaymentDetails)
            return
          }
        } catch (apiError) {
          console.log('API call failed, falling back to localStorage data')
        }
        
        // Fallback to localStorage data if API fails
        const orderData = localStorage.getItem('currentOrder')
        if (orderData) {
          const order = JSON.parse(orderData)
          
          // Create mock payment details
          const mockPaymentDetails: PaymentDetails = {
            payment_id: parseInt(paymentId),
            order_id: parseInt(order.id),
            amount: order.total,
            status: 'completed',
            payment_method: order.paymentMethod?.name || 'Direct Payment',
            created_at: new Date().toISOString(),
            order: {
              id: parseInt(order.id),
              total_amount: order.total,
              status: 'paid',
              created_at: order.createdAt,
              items: order.items.map((item: any, index: number) => ({
                id: index + 1,
                product_name: item.name,
                quantity: item.quantity,
                price: item.price,
                total_price: item.price * item.quantity
              })),
              shipping_address: {
                full_name: order.shippingInfo?.fullName || 'Customer',
                phone: order.shippingInfo?.phone || '',
                address: order.shippingInfo?.address || '',
                city: order.shippingInfo?.city || '',
                postal_code: order.shippingInfo?.postalCode || ''
              }
            }
          }
          
          setPaymentDetails(mockPaymentDetails)
        } else {
          setError('Data pembayaran tidak ditemukan')
        }
      } catch (err) {
        console.error('Error fetching payment details:', err)
        setError('Gagal memuat detail pembayaran')
      } finally {
        setLoading(false)
      }
    }

    if (paymentId) {
      fetchPaymentDetails()
    }
  }, [paymentId])

  // After showing confirmation, optionally navigate to invoice page automatically
  useEffect(() => {
    if (!loading && paymentId && paymentDetails) {
      const timer = setTimeout(() => {
        // proceed to invoice page after short delay
        router.push(`/payment/invoice/${paymentId}`)
      }, 1200)
      return () => clearTimeout(timer)
    }
  }, [loading, paymentId, paymentDetails, router])

  const handleDownloadInvoice = async () => {
    try {
      // Try to get invoice data from backend
      const response = await fetch(`http://localhost:8000/api/payments/${paymentId}/invoice/`)
      if (response.ok) {
        const invoiceData = await response.json()
        
        // Create a simple text invoice (in a real app, you'd generate a PDF)
        const invoiceText = `
INVOICE - BETI E-Commerce
========================

Invoice ID: ${invoiceData.invoice_id}
Payment ID: ${invoiceData.payment.id}
Order ID: ${invoiceData.order.id}
Date: ${new Date(invoiceData.payment.created_at).toLocaleDateString('id-ID')}

Customer Information:
${invoiceData.order.shipping_address?.full_name || 'Customer'}
${invoiceData.order.shipping_address?.address || ''}
${invoiceData.order.shipping_address?.city || ''} ${invoiceData.order.shipping_address?.postal_code || ''}
Phone: ${invoiceData.order.shipping_address?.phone || ''}

Items:
${invoiceData.order.items.map((item: any) => 
  `${item.product_name} - ${item.quantity}x ${formatPrice(item.price)} = ${formatPrice(item.total_price)}`
).join('\n')}

Total: ${formatPrice(invoiceData.order.total_amount)}
Payment Method: ${invoiceData.payment.payment_method}
Status: ${invoiceData.payment.status}

Company Information:
${invoiceData.company.name}
${invoiceData.company.address}
Phone: ${invoiceData.company.phone}
Email: ${invoiceData.company.email}
        `
        
        // Download as text file
        const blob = new Blob([invoiceText], { type: 'text/plain' })
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `invoice-${invoiceData.invoice_id}.txt`
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
        window.URL.revokeObjectURL(url)
      } else {
        alert('Gagal mengunduh invoice. Silakan coba lagi.')
      }
    } catch (error) {
      console.error('Error downloading invoice:', error)
      alert('Gagal mengunduh invoice. Silakan coba lagi.')
    }
  }

  const handleBackToHome = () => {
    // Clear order data from localStorage
    localStorage.removeItem('currentOrder')
    router.push('/')
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Memuat detail pembayaran...</p>
        </div>
      </div>
    )
  }

  if (error || !paymentDetails) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardContent className="text-center p-6">
            <div className="text-red-500 mb-4">
              <Package className="h-12 w-12 mx-auto" />
            </div>
            <h2 className="text-xl font-semibold mb-2">Error</h2>
            <p className="text-gray-600 mb-4">{error}</p>
            <Button onClick={handleBackToHome} className="w-full">
              Kembali ke Beranda
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Success Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-green-100 rounded-full mb-4">
            <CheckCircle className="h-8 w-8 text-green-600" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Pembayaran Berhasil!</h1>
          <p className="text-gray-600">
            Terima kasih atas pembelian Anda. Pesanan sedang diproses.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Payment Details */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="h-5 w-5" />
                Detail Pembayaran
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex justify-between">
                <span className="text-gray-600">ID Pembayaran:</span>
                <span className="font-medium">#{paymentDetails.payment_id}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">ID Pesanan:</span>
                <span className="font-medium">#{paymentDetails.order_id}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Metode Pembayaran:</span>
                <span className="font-medium">{paymentDetails.payment_method}</span>
              </div>
              
              {/* Show VA Number for manual payments */}
              {paymentDetails.payment_method === 'Direct Payment' && (
                <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-blue-800 font-medium">Nomor Virtual Account:</span>
                    <span className="font-mono text-lg font-bold text-blue-900">
                      8808 {String(paymentDetails.payment_id).padStart(4, '0')} {String(paymentDetails.order_id).padStart(4, '0')}
                    </span>
                  </div>
                  <p className="text-blue-700 text-sm">
                    Pembayaran telah berhasil diproses menggunakan Virtual Account di atas.
                  </p>
                </div>
              )}
              
              <div className="flex justify-between">
                <span className="text-gray-600">Status:</span>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                  Berhasil
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Tanggal:</span>
                <span className="font-medium">{formatDate(paymentDetails.created_at)}</span>
              </div>
              <div className="border-t pt-4">
                <div className="flex justify-between text-lg font-semibold">
                  <span>Total Dibayar:</span>
                  <span className="text-green-600">{formatPrice(paymentDetails.amount)}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Shipping Address */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MapPin className="h-5 w-5" />
                Alamat Pengiriman
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4 text-gray-500" />
                  <span className="font-medium">{paymentDetails.order.shipping_address.full_name}</span>
                </div>
                <p className="text-gray-600 ml-6">{paymentDetails.order.shipping_address.phone}</p>
                <p className="text-gray-600 ml-6">
                  {paymentDetails.order.shipping_address.address}
                </p>
                <p className="text-gray-600 ml-6">
                  {paymentDetails.order.shipping_address.city} {paymentDetails.order.shipping_address.postal_code}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Order Items */}
        <Card className="mt-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Package className="h-5 w-5" />
              Item Pesanan
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {paymentDetails.order.items.map((item) => (
                <div key={item.id} className="flex justify-between items-center py-3 border-b last:border-b-0">
                  <div className="flex-1">
                    <h4 className="font-medium">{item.product_name}</h4>
                    <p className="text-sm text-gray-600">
                      {formatPrice(item.price)} × {item.quantity}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-medium">{formatPrice(item.total_price)}</p>
                  </div>
                </div>
              ))}
              <div className="border-t pt-4">
                <div className="flex justify-between text-lg font-semibold">
                  <span>Total:</span>
                  <span>{formatPrice(paymentDetails.order.total_amount)}</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Action Buttons */}
        <div className="mt-8 flex flex-col sm:flex-row gap-4 justify-center">
          <Button
            onClick={() => router.push(`/payment/invoice/${paymentId}`)}
            className="flex items-center gap-2"
          >
            <Package className="h-4 w-4" />
            Lihat Invoice
          </Button>
          <Button
            onClick={handleDownloadInvoice}
            variant="outline"
            className="flex items-center gap-2"
          >
            <Download className="h-4 w-4" />
            Download Invoice
          </Button>
          <Button
            onClick={handleBackToHome}
            variant="outline"
            className="flex items-center gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Kembali ke Beranda
          </Button>
        </div>

        {/* Next Steps */}
        <Card className="mt-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Langkah Selanjutnya
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-xs font-medium text-blue-600">1</span>
                </div>
                <div>
                  <p className="font-medium">Pesanan Dikonfirmasi</p>
                  <p className="text-sm text-gray-600">Kami akan memproses pesanan Anda dalam 1-2 hari kerja</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-6 h-6 bg-gray-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-xs font-medium text-gray-600">2</span>
                </div>
                <div>
                  <p className="font-medium text-gray-600">Pesanan Dikirim</p>
                  <p className="text-sm text-gray-600">Anda akan menerima nomor resi untuk tracking</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-6 h-6 bg-gray-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-xs font-medium text-gray-600">3</span>
                </div>
                <div>
                  <p className="font-medium text-gray-600">Pesanan Diterima</p>
                  <p className="text-sm text-gray-600">Pesanan akan sampai dalam 3-7 hari kerja</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}