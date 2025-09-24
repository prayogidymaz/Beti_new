# State Management Design - BETI E-commerce Platform

## Overview
Dokumentasi ini menjelaskan desain state management untuk data sharing antar komponen dalam aplikasi BETI, mencakup cart management, user session, product updates, dan real-time synchronization.

## Current State Management Architecture

### 1. Authentication State (AuthContext)
**Location**: `frontend/src/contexts/AuthContext.tsx`

**Managed Data**:
- User authentication status
- User profile information
- Access tokens
- Login/logout functionality

**Key Features**:
- Centralized authentication state
- Automatic token refresh
- Protected route handling
- Social authentication integration

### 2. Theme & Language State (ThemeContext)
**Location**: `frontend/src/contexts/ThemeContext.tsx`

**Managed Data**:
- Theme preferences (light/dark)
- Language settings (ID/EN/MS)
- Localized text translations

**Key Features**:
- Multi-language support
- Theme persistence
- Responsive design integration

### 3. Cart State Management
**Current Implementation**: Event-driven with localStorage

**Components Involved**:
- `ProductCard.tsx` - Add to cart functionality
- `Navbar.tsx` - Cart count display
- `MobileNavigation.tsx` - Mobile cart badge
- `cart/page.tsx` - Cart management

**Data Flow**:
```
ProductCard → addCartItem() → emitCartUpdated() → Navbar/Mobile updates
```

**Current Limitations**:
- No centralized cart state
- Relies on localStorage and events
- Manual synchronization required

## Recommended State Management Improvements

### 1. Cart Context Implementation

**Create**: `frontend/src/contexts/CartContext.tsx`

```typescript
interface CartContextType {
  cart: CartDTO | null;
  loading: boolean;
  error: string | null;
  
  // Actions
  addItem: (productId: number, quantity: number) => Promise<void>;
  updateQuantity: (itemId: number, quantity: number) => Promise<void>;
  removeItem: (itemId: number) => Promise<void>;
  clearCart: () => Promise<void>;
  refreshCart: () => Promise<void>;
  
  // Computed values
  totalItems: number;
  totalPrice: number;
}
```

**Benefits**:
- Centralized cart state management
- Automatic UI synchronization
- Optimistic updates with rollback
- Error handling consistency

### 2. Product Updates State

**Current Flow**:
```
Seller Dashboard → Product Update → Custom Event → Homepage Refresh
```

**Improvement**: Product Context

```typescript
interface ProductContextType {
  products: ProductDTO[];
  loading: boolean;
  
  // Actions
  refreshProducts: () => Promise<void>;
  updateProductStatus: (productId: number, status: boolean) => void;
  addProduct: (product: ProductDTO) => void;
  
  // Real-time updates
  subscribeToUpdates: () => void;
  unsubscribeFromUpdates: () => void;
}
```

### 3. Order Tracking State

**Create**: `frontend/src/contexts/OrderContext.tsx`

```typescript
interface OrderContextType {
  orders: OrderDTO[];
  loading: boolean;
  
  // Actions
  fetchOrders: () => Promise<void>;
  updateOrderStatus: (orderId: number, status: string) => void;
  
  // Real-time tracking
  subscribeToOrderUpdates: (orderId: number) => void;
}
```

## Data Sharing Patterns

### 1. Cross-Component Communication

**Current Pattern**: Custom Events
```javascript
// Emit
window.dispatchEvent(new CustomEvent('product-status-changed', { detail: { productId } }));

// Listen
window.addEventListener('product-status-changed', handleProductChange);
```

**Recommended Pattern**: Context + Custom Hooks
```typescript
// Custom hook
const useCart = () => {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used within CartProvider');
  return context;
};

// Usage in components
const { addItem, totalItems } = useCart();
```

### 2. Seller ↔ Buyer Data Flow

**Seller Dashboard → Buyer Interface**:
```
Seller updates product → ProductContext → Homepage refresh → Real-time UI update
```

**Buyer → Seller Notification**:
```
Buyer places order → OrderContext → Seller dashboard notification → Real-time update
```

### 3. Navigation State Synchronization

**Current Navigation Structure**:
- Main Navbar: Universal navigation
- Mobile Navigation: Bottom tab navigation
- Seller Dashboard Layout: Sidebar navigation

**State Sharing**:
- Cart count: Shared across all navigation components
- User status: Authentication state in navbar
- Active route: Navigation highlighting

## Implementation Roadmap

### Phase 1: Cart Context (High Priority)
1. Create CartContext with full CRUD operations
2. Replace event-driven cart updates
3. Implement optimistic updates
4. Add error handling and retry logic

### Phase 2: Product State Management
1. Create ProductContext for homepage
2. Implement seller dashboard integration
3. Add real-time product status updates
4. Optimize product list performance

### Phase 3: Order Tracking Integration
1. Create OrderContext for order management
2. Implement real-time order status updates
3. Add seller notification system
4. Integrate with payment status tracking

### Phase 4: Performance Optimization
1. Implement state persistence strategies
2. Add caching mechanisms
3. Optimize re-render patterns
4. Add loading states and error boundaries

## API Integration Points

### Cart Management
- `POST /api/cart/items/` - Add item
- `PATCH /api/cart/items/{id}/` - Update quantity
- `DELETE /api/cart/items/{id}/` - Remove item
- `GET /api/cart/` - Fetch cart

### Product Management
- `GET /api/products/` - Fetch products
- `PATCH /api/products/{id}/` - Update product (seller)
- `GET /api/products/seller/` - Seller products

### Order Management
- `POST /api/orders/checkout/` - Create order
- `GET /api/orders/` - Fetch orders
- `PATCH /api/orders/{id}/tracking/` - Update tracking

## Real-time Communication Strategy

### Option 1: WebSocket Implementation
```typescript
// WebSocket connection for real-time updates
const useWebSocket = (url: string) => {
  const [socket, setSocket] = useState<WebSocket | null>(null);
  const [connected, setConnected] = useState(false);
  
  useEffect(() => {
    const ws = new WebSocket(url);
    ws.onopen = () => setConnected(true);
    ws.onclose = () => setConnected(false);
    setSocket(ws);
    
    return () => ws.close();
  }, [url]);
  
  return { socket, connected };
};
```

### Option 2: Polling Strategy
```typescript
// Polling for updates
const usePolling = (fetchFn: () => Promise<void>, interval: number) => {
  useEffect(() => {
    const timer = setInterval(fetchFn, interval);
    return () => clearInterval(timer);
  }, [fetchFn, interval]);
};
```

## Security Considerations

### 1. State Validation
- Validate all state updates
- Sanitize user inputs
- Implement proper error boundaries

### 2. Authentication Integration
- Secure API calls with proper tokens
- Handle token expiration gracefully
- Implement proper logout cleanup

### 3. Data Privacy
- Avoid storing sensitive data in client state
- Implement proper data cleanup on logout
- Use secure storage for persistent data

## Testing Strategy

### 1. Context Testing
```typescript
// Test context providers
const renderWithCartContext = (component: ReactElement) => {
  return render(
    <CartProvider>
      {component}
    </CartProvider>
  );
};
```

### 2. Integration Testing
- Test cross-component communication
- Verify state synchronization
- Test error handling scenarios

### 3. Performance Testing
- Monitor re-render frequency
- Test with large datasets
- Verify memory usage patterns

## Conclusion

Implementasi state management yang terstruktur akan meningkatkan:
- **User Experience**: Sinkronisasi real-time antar komponen
- **Developer Experience**: Code yang lebih maintainable dan testable
- **Performance**: Optimized re-renders dan caching
- **Scalability**: Mudah menambah fitur baru

Prioritas implementasi dimulai dari Cart Context karena memiliki impact terbesar pada user experience dan sudah memiliki foundation yang solid dari implementasi saat ini.