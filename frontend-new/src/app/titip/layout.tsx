import { CartProvider } from '@/contexts/CartContext'
import { ProductProvider } from '@/contexts/ProductContext'
import Navbar from '@/components/layout/Navbar'

export default function TitipLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <ProductProvider>
      <CartProvider>
        <div className="min-h-screen flex flex-col">
          <Navbar />
          <main className="flex-1">
            {children}
          </main>
        </div>
      </CartProvider>
    </ProductProvider>
  )
}