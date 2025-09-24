import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import { ToastContainer } from '@/components/ui/Toast'
import { CartProvider } from '@/contexts/CartContext'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'BETI Seller Dashboard - Electronics Store',
  description: 'Seller dashboard for BETI electronics marketplace',
}

export default function SellerLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <CartProvider>
      <div className="min-h-screen bg-gray-50">
        {children}
      </div>
      <ToastContainer />
    </CartProvider>
  )
}