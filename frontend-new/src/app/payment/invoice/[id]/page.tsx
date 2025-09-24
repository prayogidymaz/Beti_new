'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Card } from '@/components/ui/Card';
import { fetchInvoiceDetails, InvoiceData } from '@/lib/api';

export default function InvoicePage() {
  const params = useParams();
  const router = useRouter();
  const [invoice, setInvoice] = useState<InvoiceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const invoiceId = params.id as string;

  useEffect(() => {
    const loadInvoice = async () => {
      try {
        setLoading(true);
        setError(null);
        console.log('🔍 Loading invoice for ID:', invoiceId);
        
        const invoiceData = await fetchInvoiceDetails(invoiceId);
        setInvoice(invoiceData);
        console.log('✅ Invoice loaded successfully:', invoiceData);
      } catch (err: any) {
        console.error('❌ Error loading invoice:', err);
        setError(err.message || 'Gagal memuat invoice');
      } finally {
        setLoading(false);
      }
    };

    if (invoiceId) {
      loadInvoice();
    }
  }, [invoiceId]);

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPDF = () => {
    // TODO: Implement PDF download functionality
    alert('Fitur download PDF akan segera tersedia');
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('id-ID', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Memuat invoice...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Card className="max-w-md w-full mx-4">
          <div className="text-center p-6">
            <div className="text-red-500 text-5xl mb-4">⚠️</div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">Error</h2>
            <p className="text-gray-600 mb-4">{error}</p>
            <button
              onClick={() => router.back()}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
            >
              Kembali
            </button>
          </div>
        </Card>
      </div>
    );
  }

  if (!invoice) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Card className="max-w-md w-full mx-4">
          <div className="text-center p-6">
            <div className="text-gray-400 text-5xl mb-4">📄</div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">Invoice Tidak Ditemukan</h2>
            <p className="text-gray-600 mb-4">Invoice dengan ID {invoiceId} tidak ditemukan.</p>
            <button
              onClick={() => router.back()}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
            >
              Kembali
            </button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8 print:bg-white print:py-0">
      <div className="max-w-4xl mx-auto px-4 print:px-0 print:max-w-none">
        {/* Header Actions */}
        <div className="flex justify-between items-center mb-6 print:hidden">
          <button
            onClick={() => router.back()}
            className="flex items-center text-gray-600 hover:text-gray-900 transition-colors"
          >
            ← Kembali
          </button>
          <div className="flex gap-3">
            <button
              onClick={handlePrint}
              className="bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700 transition-colors flex items-center gap-2"
            >
              🖨️ Print
            </button>
            <button
              onClick={handleDownloadPDF}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
            >
              📄 Download PDF
            </button>
          </div>
        </div>

        {/* Invoice Content */}
        <Card className="bg-white shadow-lg print:shadow-none print:border-none">
          <div className="p-8 print:p-6">
            {/* Invoice Header */}
            <div className="border-b border-gray-200 pb-6 mb-6 print:border-black">
              <div className="flex justify-between items-start">
                <div>
                  <h1 className="text-3xl font-bold text-gray-900 mb-2 print:text-black">INVOICE</h1>
                  <p className="text-lg text-gray-600 print:text-black">#{invoice.invoice_number}</p>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold text-blue-600 mb-2 print:text-black">BETI STORE</div>
                  <p className="text-gray-600 print:text-black">Jl. Contoh No. 123</p>
                  <p className="text-gray-600 print:text-black">Jakarta, Indonesia</p>
                  <p className="text-gray-600 print:text-black">Email: info@betistore.com</p>
                </div>
              </div>
            </div>

            {/* Invoice Details */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8 print:gap-4 print:mb-6">
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-3 print:text-black">Informasi Pelanggan</h3>
                <div className="space-y-2 print:space-y-1">
                  <p className="print:text-black"><span className="font-medium">Nama:</span> {invoice.customer.name}</p>
                  <p className="print:text-black"><span className="font-medium">Email:</span> {invoice.customer.email}</p>
                  <p className="print:text-black"><span className="font-medium">Alamat Pengiriman:</span></p>
                  <p className="text-gray-600 ml-4 print:text-black print:ml-2">{invoice.shipping_address}</p>
                </div>
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-3 print:text-black">Detail Pembayaran</h3>
                <div className="space-y-2 print:space-y-1">
                  <p className="print:text-black"><span className="font-medium">Order ID:</span> #{invoice.order_id}</p>
                  <p className="print:text-black"><span className="font-medium">Status:</span> 
                    <span className={`ml-2 px-2 py-1 rounded-full text-xs font-medium print:ml-1 print:px-1 print:py-0 print:rounded-none print:bg-transparent ${
                      invoice.status === 'paid' ? 'bg-green-100 text-green-800 print:text-black' : 'bg-yellow-100 text-yellow-800 print:text-black'
                    }`}>
                      {invoice.status === 'paid' ? 'Lunas' : 'Pending'}
                    </span>
                  </p>
                  <p className="print:text-black"><span className="font-medium">Metode Pembayaran:</span> {invoice.payment_method}</p>
                  <p className="print:text-black"><span className="font-medium">Metode Pengiriman:</span> {invoice.shipping_method}</p>
                  <p className="print:text-black"><span className="font-medium">Tanggal Dibuat:</span> {formatDate(invoice.created_at)}</p>
                  {invoice.paid_at && (
                    <p className="print:text-black"><span className="font-medium">Tanggal Dibayar:</span> {formatDate(invoice.paid_at)}</p>
                  )}
                </div>
              </div>
            </div>

            {/* Items Table */}
            <div className="mb-8 print:mb-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4 print:text-black print:mb-3">Detail Pesanan</h3>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse border border-gray-300 print:border-black">
                  <thead>
                    <tr className="bg-gray-50 print:bg-gray-100">
                      <th className="border border-gray-300 px-4 py-3 text-left font-medium text-gray-900 print:border-black print:text-black print:px-2 print:py-2">Produk</th>
                      <th className="border border-gray-300 px-4 py-3 text-center font-medium text-gray-900 print:border-black print:text-black print:px-2 print:py-2">Qty</th>
                      <th className="border border-gray-300 px-4 py-3 text-right font-medium text-gray-900 print:border-black print:text-black print:px-2 print:py-2">Harga</th>
                      <th className="border border-gray-300 px-4 py-3 text-right font-medium text-gray-900 print:border-black print:text-black print:px-2 print:py-2">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {invoice.items.map((item, index) => (
                      <tr key={item.id || index} className="hover:bg-gray-50 print:hover:bg-transparent">
                        <td className="border border-gray-300 px-4 py-3 print:border-black print:text-black print:px-2 print:py-2">{item.product_name}</td>
                        <td className="border border-gray-300 px-4 py-3 text-center print:border-black print:text-black print:px-2 print:py-2">{item.quantity}</td>
                        <td className="border border-gray-300 px-4 py-3 text-right print:border-black print:text-black print:px-2 print:py-2">{formatCurrency(item.price)}</td>
                        <td className="border border-gray-300 px-4 py-3 text-right font-medium print:border-black print:text-black print:px-2 print:py-2">{formatCurrency(item.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Total */}
            <div className="border-t border-gray-200 pt-6 print:border-black print:pt-4">
              <div className="flex justify-end">
                <div className="w-64 print:w-48">
                  <div className="flex justify-between items-center py-2 text-lg print:text-base print:py-1">
                    <span className="font-medium print:text-black">Subtotal:</span>
                    <span className="print:text-black">{formatCurrency(invoice.total_amount)}</span>
                  </div>
                  <div className="flex justify-between items-center py-2 text-lg print:text-base print:py-1">
                    <span className="font-medium print:text-black">Ongkos Kirim:</span>
                    <span className="print:text-black">Gratis</span>
                  </div>
                  <div className="border-t border-gray-200 pt-2 print:border-black print:pt-1">
                    <div className="flex justify-between items-center py-2 text-xl font-bold text-gray-900 print:text-lg print:text-black print:py-1">
                      <span>Total:</span>
                      <span>{formatCurrency(invoice.total_amount)}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="border-t border-gray-200 pt-6 mt-8 text-center text-gray-600 print:border-black print:pt-4 print:mt-6 print:text-black">
              <p className="mb-2">Terima kasih atas pembelian Anda!</p>
              <p className="text-sm">Invoice ini dibuat secara otomatis dan sah tanpa tanda tangan.</p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}