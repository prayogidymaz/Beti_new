'use client'

import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { CheckCircle, Package, Truck, Home, ShoppingBag, Download, Printer } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'

interface Order {
  id: string
  items: Array<{
    id: string
    name: string
    price: number
    image: string
    quantity: number
    store: string
  }>
  shippingInfo: {
    fullName: string
    phone: string
    email: string
    address: string
    city: string
    postalCode: string
    notes: string
  }
  paymentMethod: string
  shippingMethod: string
  subtotal: number
  shippingCost: number
  total: number
  status: string
  createdAt: string
}

const formatPrice = (price: number) => {
  return price.toLocaleString('id-ID')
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

export default function PaymentSuccessPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const orderId = searchParams.get('orderId')
  const [order, setOrder] = useState<Order | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!orderId) {
      router.push('/')
      return
    }

    // Get order from localStorage (stored by payment page)
    try {
      const currentOrder = localStorage.getItem('currentOrder')
      
      if (currentOrder) {
        const orderData = JSON.parse(currentOrder)
        if (orderData.id === orderId) {
          setOrder(orderData)
          // Clear the current order from localStorage after loading
          localStorage.removeItem('currentOrder')
        } else {
          router.push('/')
        }
      } else {
        // Fallback: try to get from userOrders (for backward compatibility)
        const orders = JSON.parse(localStorage.getItem('userOrders') || '[]')
        const foundOrder = orders.find((o: Order) => o.id === orderId)
        
        if (foundOrder) {
          setOrder(foundOrder)
        } else {
          router.push('/')
        }
      }
    } catch (error) {
      console.error('Error loading order:', error)
      router.push('/')
    } finally {
      setLoading(false)
    }
  }, [orderId, router])

  const generateInvoice = () => {
    if (!order) return

    const invoiceContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Invoice #${order.id}</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 20px; }
          .header { text-align: center; margin-bottom: 30px; }
          .invoice-details { margin-bottom: 20px; }
          .table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
          .table th, .table td { border: 1px solid #ddd; padding: 8px; text-align: left; }
          .table th { background-color: #f2f2f2; }
          .total { text-align: right; font-weight: bold; }
          .footer { margin-top: 30px; text-align: center; color: #666; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>BETI Store</h1>
          <h2>Invoice #${order.id}</h2>
        </div>
        
        <div class="invoice-details">
          <p><strong>Tanggal:</strong> ${formatDate(order.createdAt)}</p>
          <p><strong>Nama Penerima:</strong> ${order.shippingInfo.fullName}</p>
          <p><strong>Email:</strong> ${order.shippingInfo.email}</p>
          <p><strong>Telepon:</strong> ${order.shippingInfo.phone}</p>
          <p><strong>Alamat:</strong> ${order.shippingInfo.address}, ${order.shippingInfo.city} ${order.shippingInfo.postalCode}</p>
        </div>

        <table class="table">
          <thead>
            <tr>
              <th>Produk</th>
              <th>Harga</th>
              <th>Jumlah</th>
              <th>Subtotal</th>
            </tr>
          </thead>
          <tbody>
            ${order.items.map(item => `
              <tr>
                <td>${item.name}</td>
                <td>Rp ${formatPrice(item.price)}</td>
                <td>${item.quantity}</td>
                <td>Rp ${formatPrice(item.price * item.quantity)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>

        <div class="total">
          <p>Subtotal: Rp ${formatPrice(order.subtotal)}</p>
          <p>Ongkos Kirim: Rp ${formatPrice(order.shippingCost)}</p>
          <p><strong>Total: Rp ${formatPrice(order.total)}</strong></p>
        </div>

        <div class="footer">
          <p>Terima kasih atas pembelian Anda!</p>
          <p>BETI Store - support@beti.com - 0800-1234-5678</p>
        </div>
      </body>
      </html>
    `

    const blob = new Blob([invoiceContent], { type: 'text/html' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `invoice-${order.id}.html`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const printInvoice = () => {
    if (!order) return

    const printContent = `
      <div style="font-family: Arial, sans-serif; margin: 20px;">
        <div style="text-align: center; margin-bottom: 30px;">
          <h1>BETI Store</h1>
          <h2>Invoice #${order.id}</h2>
        </div>
        
        <div style="margin-bottom: 20px;">
          <p><strong>Tanggal:</strong> ${formatDate(order.createdAt)}</p>
          <p><strong>Nama Penerima:</strong> ${order.shippingInfo.fullName}</p>
          <p><strong>Email:</strong> ${order.shippingInfo.email}</p>
          <p><strong>Telepon:</strong> ${order.shippingInfo.phone}</p>
          <p><strong>Alamat:</strong> ${order.shippingInfo.address}, ${order.shippingInfo.city} ${order.shippingInfo.postalCode}</p>
        </div>

        <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
          <thead>
            <tr>
              <th style="border: 1px solid #ddd; padding: 8px; background-color: #f2f2f2;">Produk</th>
              <th style="border: 1px solid #ddd; padding: 8px; background-color: #f2f2f2;">Harga</th>
              <th style="border: 1px solid #ddd; padding: 8px; background-color: #f2f2f2;">Jumlah</th>
              <th style="border: 1px solid #ddd; padding: 8px; background-color: #f2f2f2;">Subtotal</th>
            </tr>
          </thead>
          <tbody>
            ${order.items.map(item => `
              <tr>
                <td style="border: 1px solid #ddd; padding: 8px;">${item.name}</td>
                <td style="border: 1px solid #ddd; padding: 8px;">Rp ${formatPrice(item.price)}</td>
                <td style="border: 1px solid #ddd; padding: 8px;">${item.quantity}</td>
                <td style="border: 1px solid #ddd; padding: 8px;">Rp ${formatPrice(item.price * item.quantity)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>

        <div style="text-align: right;">
          <p>Subtotal: Rp ${formatPrice(order.subtotal)}</p>
          <p>Ongkos Kirim: Rp ${formatPrice(order.shippingCost)}</p>
          <p><strong>Total: Rp ${formatPrice(order.total)}</strong></p>
        </div>

        <div style="margin-top: 30px; text-align: center; color: #666;">
          <p>Terima kasih atas pembelian Anda!</p>
          <p>BETI Store - support@beti.com - 0800-1234-5678</p>
        </div>
      </div>
    `

    const printWindow = window.open('', '_blank')
    if (printWindow) {
      printWindow.document.write(printContent)
      printWindow.document.close()
      printWindow.print()
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-2 border-blue-600 border-t-transparent mx-auto mb-4"></div>
          <p className="text-gray-600">Memuat informasi pesanan...</p>
        </div>
      </div>
    )
  }

  if (!order) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600">Pesanan tidak ditemukan</p>
          <Button onClick={() => router.push('/')} className="mt-4">
            Kembali ke Beranda
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Success Header */}
        <div className="text-center mb-8">
          <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
            <CheckCircle className="w-8 h-8 text-green-600" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Pembayaran Berhasil!
          </h1>
          <p className="text-gray-600">
            Terima kasih atas pesanan Anda. Kami akan segera memproses pesanan Anda.
          </p>
        </div>

        {/* Order Details */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Order Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Package className="w-5 h-5 mr-2" />
                Informasi Pesanan
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-600">ID Pesanan:</span>
                <span className="font-medium">#{order.id}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Tanggal Pesanan:</span>
                <span className="font-medium">{formatDate(order.createdAt)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Status:</span>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                  Menunggu Konfirmasi
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Total Pembayaran:</span>
                <span className="font-bold text-lg">Rp {formatPrice(order.total)}</span>
              </div>
            </CardContent>
          </Card>

          {/* Shipping Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Truck className="w-5 h-5 mr-2" />
                Informasi Pengiriman
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <p className="text-gray-600 text-sm">Nama Penerima:</p>
                <p className="font-medium">{order.shippingInfo.fullName}</p>
              </div>
              <div>
                <p className="text-gray-600 text-sm">Alamat:</p>
                <p className="font-medium">
                  {order.shippingInfo.address}, {order.shippingInfo.city} {order.shippingInfo.postalCode}
                </p>
              </div>
              <div>
                <p className="text-gray-600 text-sm">Telepon:</p>
                <p className="font-medium">{order.shippingInfo.phone}</p>
              </div>
              <div>
                <p className="text-gray-600 text-sm">Email:</p>
                <p className="font-medium">{order.shippingInfo.email}</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Order Items */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Produk yang Dipesan</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {order.items.map((item) => (
                <div key={item.id} className="flex items-center space-x-4 p-4 border rounded-lg">
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-16 h-16 object-cover rounded-lg"
                  />
                  <div className="flex-1">
                    <h3 className="font-medium text-gray-900">{item.name}</h3>
                    <p className="text-sm text-gray-500">{item.store}</p>
                    <p className="text-sm text-gray-600">
                      {item.quantity}x Rp {formatPrice(item.price)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-medium">
                      Rp {formatPrice(item.price * item.quantity)}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t mt-4 pt-4 space-y-2">
              <div className="flex justify-between text-sm">
                <span>Subtotal:</span>
                <span>Rp {formatPrice(order.subtotal)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Ongkos Kirim:</span>
                <span>Rp {formatPrice(order.shippingCost)}</span>
              </div>
              <div className="flex justify-between font-bold text-lg border-t pt-2">
                <span>Total:</span>
                <span>Rp {formatPrice(order.total)}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Next Steps */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Langkah Selanjutnya</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-start space-x-3">
                <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-xs font-medium text-blue-600">1</span>
                </div>
                <div>
                  <p className="font-medium">Konfirmasi Pesanan</p>
                  <p className="text-sm text-gray-600">
                    Penjual akan mengkonfirmasi pesanan Anda dalam 1x24 jam
                  </p>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-xs font-medium text-blue-600">2</span>
                </div>
                <div>
                  <p className="font-medium">Proses Pengiriman</p>
                  <p className="text-sm text-gray-600">
                    Pesanan akan diproses dan dikirim sesuai metode pengiriman yang dipilih
                  </p>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-xs font-medium text-blue-600">3</span>
                </div>
                <div>
                  <p className="font-medium">Terima Pesanan</p>
                  <p className="text-sm text-gray-600">
                    Anda akan menerima notifikasi ketika pesanan sudah dikirim dan tiba
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Invoice Actions */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Invoice</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col sm:flex-row gap-4">
              <Button
                onClick={generateInvoice}
                variant="outline"
                className="flex items-center"
              >
                <Download className="w-4 h-4 mr-2" />
                Download Invoice
              </Button>
              <Button
                onClick={printInvoice}
                variant="outline"
                className="flex items-center"
              >
                <Printer className="w-4 h-4 mr-2" />
                Print Invoice
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Button
            onClick={() => router.push('/')}
            variant="outline"
            className="flex items-center"
          >
            <Home className="w-4 h-4 mr-2" />
            Kembali ke Beranda
          </Button>
          <Button
            onClick={() => router.push('/products')}
            className="flex items-center"
          >
            <ShoppingBag className="w-4 h-4 mr-2" />
            Lanjut Belanja
          </Button>
        </div>

        {/* Contact Info */}
        <div className="text-center mt-8 p-4 bg-blue-50 rounded-lg">
          <p className="text-sm text-gray-600">
            Ada pertanyaan tentang pesanan Anda? 
            <br />
            Hubungi customer service kami di{' '}
            <span className="font-medium text-blue-600">support@beti.com</span> atau{' '}
            <span className="font-medium text-blue-600">0800-1234-5678</span>
          </p>
        </div>
      </div>
    </div>
  )
}