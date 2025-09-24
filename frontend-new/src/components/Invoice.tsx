'use client';

import React from 'react';

interface OrderItem {
  id: number;
  product_name: string;
  quantity: number;
  price: number;
  subtotal: number;
  image?: string;
}

interface Order {
  id: number;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  shipping_address: string;
  status: string;
  total_amount: number;
  total_price: number;
  total_quantity: number;
  items: OrderItem[];
  order_date: string;
  created_at: string;
  payment_status: 'pending' | 'paid' | 'failed';
  payment_method?: string;
  shipping_method?: string;
  payment_id?: string;
  trackingNumber?: string;
}

interface InvoiceProps {
  order: Order;
  onClose: () => void;
}

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(amount);
};

const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleDateString('id-ID', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

const Invoice: React.FC<InvoiceProps> = ({ order, onClose }) => {
  const handlePrint = () => {
    window.print();
  };

  const handleDownload = () => {
    // Create a new window with the invoice content
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      const invoiceContent = document.getElementById('invoice-content')?.innerHTML;
      printWindow.document.write(`
        <html>
          <head>
            <title>Invoice #${order.id}</title>
            <style>
              body { font-family: Arial, sans-serif; margin: 20px; }
              .invoice-header { text-align: center; margin-bottom: 30px; }
              .invoice-details { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 30px; }
              .invoice-table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
              .invoice-table th, .invoice-table td { border: 1px solid #ddd; padding: 8px; text-align: left; }
              .invoice-table th { background-color: #f5f5f5; }
              .total-section { text-align: right; margin-top: 20px; }
              @media print { .no-print { display: none; } }
            </style>
          </head>
          <body>
            ${invoiceContent}
          </body>
        </html>
      `);
      printWindow.document.close();
      printWindow.print();
    }
  };

  return (
    <div className="fixed inset-0 bg-white flex items-center justify-center z-50 p-4">
      <div className="bg-white w-full h-full overflow-y-auto">
        {/* Header dengan tombol aksi */}
        <div className="flex justify-between items-center p-6 border-b border-gray-200 bg-gray-50 no-print">
          <h2 className="text-2xl font-bold text-gray-800">Invoice #{order.id}</h2>
          <div className="flex space-x-3">
            <button
              onClick={handlePrint}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              🖨️ Print
            </button>
            <button
              onClick={handleDownload}
              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
            >
              📄 Download
            </button>
            <button
              onClick={onClose}
              className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
            >
              ✕ Tutup
            </button>
          </div>
        </div>

        {/* Konten Invoice */}
        <div id="invoice-content" className="p-12 min-h-screen bg-white">
          {/* Header Invoice */}
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-gray-800 mb-2">INVOICE</h1>
            <div className="text-lg text-gray-600">
              <p className="font-semibold">BETI MARKETPLACE</p>
              <p className="text-sm">Jl. Teknologi No. 123, Jakarta Selatan</p>
              <p className="text-sm">Email: admin@beti.com | Phone: +62 21 1234 5678</p>
            </div>
          </div>

          {/* Informasi Invoice */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
            <div>
              <h3 className="text-lg font-semibold text-gray-800 mb-3">Informasi Invoice</h3>
              <div className="space-y-2 text-sm">
                <p><span className="font-medium">Nomor Invoice:</span> INV-{String(order.id).padStart(6, '0')}</p>
                <p><span className="font-medium">Tanggal Invoice:</span> {formatDate(order.created_at)}</p>
                <p><span className="font-medium">Status Pembayaran:</span> 
                  <span className={`ml-1 px-2 py-1 rounded text-xs ${
                    order.payment_status === 'paid' ? 'bg-green-100 text-green-800' : 
                    order.payment_status === 'pending' ? 'bg-yellow-100 text-yellow-800' : 
                    'bg-red-100 text-red-800'
                  }`}>
                    {order.payment_status === 'paid' ? 'DIBAYAR' : 
                     order.payment_status === 'pending' ? 'MENUNGGU' : 'GAGAL'}
                  </span>
                </p>
                {order.payment_id && (
                  <p><span className="font-medium">ID Pembayaran:</span> {order.payment_id}</p>
                )}
              </div>
            </div>

            <div>
              <h3 className="text-lg font-semibold text-gray-800 mb-3">Tagihan Kepada</h3>
              <div className="space-y-2 text-sm">
                <p className="font-medium text-gray-800">{order.customer_name}</p>
                <p>{order.customer_email}</p>
                <p>{order.customer_phone}</p>
                <div className="mt-3">
                  <p className="font-medium">Alamat Pengiriman:</p>
                  <p className="text-gray-700">{order.shipping_address}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Tabel Item */}
          <div className="mb-8">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">Detail Pesanan</h3>
            <table className="w-full border-collapse border border-gray-300">
              <thead>
                <tr className="bg-gray-50">
                  <th className="border border-gray-300 px-4 py-3 text-left font-semibold">No</th>
                  <th className="border border-gray-300 px-4 py-3 text-left font-semibold">Nama Produk</th>
                  <th className="border border-gray-300 px-4 py-3 text-center font-semibold">Qty</th>
                  <th className="border border-gray-300 px-4 py-3 text-right font-semibold">Harga Satuan</th>
                  <th className="border border-gray-300 px-4 py-3 text-right font-semibold">Subtotal</th>
                </tr>
              </thead>
              <tbody>
                {order.items.map((item, index) => (
                  <tr key={item.id}>
                    <td className="border border-gray-300 px-4 py-3 text-center">{index + 1}</td>
                    <td className="border border-gray-300 px-4 py-3">{item.product_name}</td>
                    <td className="border border-gray-300 px-4 py-3 text-center">{item.quantity}</td>
                    <td className="border border-gray-300 px-4 py-3 text-right">{formatCurrency(item.price)}</td>
                    <td className="border border-gray-300 px-4 py-3 text-right">{formatCurrency(item.price * item.quantity)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Informasi Pembayaran */}
          <div className="mb-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-3">Informasi Pembayaran</h3>
            <div className="bg-gray-50 p-4 rounded-lg">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                <div>
                  <p className="font-medium text-gray-700">Metode Pembayaran</p>
                  <p className="text-gray-600">{order.payment_method || 'Belum dipilih'}</p>
                </div>
                <div>
                  <p className="font-medium text-gray-700">Metode Pengiriman</p>
                  <p className="text-gray-600">{order.shipping_method || 'Belum dipilih'}</p>
                </div>
                <div>
                  <p className="font-medium text-gray-700">Nomor Tracking</p>
                  <p className="text-gray-600">{order.trackingNumber || 'Belum tersedia'}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Total */}
          <div className="border-t border-gray-300 pt-4">
            <div className="flex justify-end">
              <div className="w-64">
                <div className="flex justify-between items-center py-2">
                  <span className="font-medium text-gray-700">Subtotal:</span>
                  <span className="text-gray-800">{formatCurrency(order.total_amount)}</span>
                </div>
                <div className="flex justify-between items-center py-2 border-t border-gray-200">
                  <span className="text-lg font-bold text-gray-800">Total:</span>
                  <span className="text-lg font-bold text-green-600">{formatCurrency(order.total_amount)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="mt-12 pt-8 border-t border-gray-200 text-center text-sm text-gray-600">
            <p>Terima kasih atas kepercayaan Anda berbelanja di BETI Marketplace!</p>
            <p className="mt-2">Untuk pertanyaan lebih lanjut, hubungi customer service kami di admin@beti.com</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Invoice;