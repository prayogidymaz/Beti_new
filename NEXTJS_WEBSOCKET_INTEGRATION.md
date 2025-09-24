# 🚀 Next.js WebSocket Integration Guide

## 📋 Saran Perubahan untuk Project Anda

### 1. Update Layout.tsx untuk WebSocket Provider

Tambahkan WebSocket provider ke dalam layout untuk global state management:

```tsx
// src/app/layout.tsx
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

// ✅ Provider untuk toast (notifikasi kecil)
import ToastProvider from "@/components/ui/ToastProvider";

// 🎨 Theme dan Language Provider
import { ThemeProvider } from "@/contexts/ThemeContext";

// 🔐 Auth Provider
import { AuthProvider } from "@/contexts/AuthContext";

// 🔔 WebSocket Notification Provider (NEW)
import { NotificationProvider } from "@/contexts/NotificationContext";

// 🎯 Conditional navbar component
import ConditionalNavbar from "@/components/ConditionalNavbar";

// ✅ Keep-alive token JWT (refresh berkala)
import AuthKeeper from "@/components/auth/AuthKeeper";

// 🛡️ Error boundary untuk menangkap error rendering
import ErrorBoundary from "@/components/ErrorBoundary";

// 🔔 Notification Center Component (NEW)
import NotificationCenter from "@/components/NotificationCenter";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "BETI",
  description: "Beli Titip",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased bg-white text-gray-900`}>
        <AuthProvider>
          <ThemeProvider>
            <NotificationProvider> {/* NEW: WebSocket provider */}
              <ToastProvider>
                <ErrorBoundary>
                  {/* 🎯 Conditional navbar - hides on seller dashboard */}
                  <ConditionalNavbar />

                  {/* 🔔 Notification Center - Global component */}
                  <div className="fixed top-4 right-4 z-50">
                    <NotificationCenter />
                  </div>

                  {/* 🔐 Jaga sesi tetap hidup (auto refresh token) */}
                  <AuthKeeper />

                  {/* Main content with mobile navigation spacing */}
                  <main className="pb-16 md:pb-0">
                    {children}
                  </main>
                </ErrorBoundary>
              </ToastProvider>
            </NotificationProvider>
          </ThemeProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
```

### 2. Buat Notification Context Provider

```tsx
// src/contexts/NotificationContext.tsx
"use client";

import React, { createContext, useContext, ReactNode } from 'react';
import { useNotifications, NotificationHook } from '@/hooks/useNotifications';
import { useAuth } from './AuthContext';

interface NotificationContextType extends NotificationHook {}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export const NotificationProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { token } = useAuth();
  
  const notificationHook = useNotifications(token, {
    enableReconnect: true,
    maxReconnectAttempts: 5,
    reconnectInterval: 3000,
    enableLogging: process.env.NODE_ENV === 'development',
  });

  return (
    <NotificationContext.Provider value={notificationHook}>
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotificationContext = (): NotificationContextType => {
  const context = useContext(NotificationContext);
  if (context === undefined) {
    throw new Error('useNotificationContext must be used within a NotificationProvider');
  }
  return context;
};
```

### 3. Update ConditionalNavbar untuk Notification Bell

```tsx
// src/components/ConditionalNavbar.tsx (tambahkan notification bell)
"use client";

import { usePathname } from 'next/navigation';
import { useNotificationContext } from '@/contexts/NotificationContext';

const ConditionalNavbar = () => {
  const pathname = usePathname();
  const { unreadCount } = useNotificationContext();
  
  // Hide navbar on seller dashboard
  if (pathname?.startsWith('/seller')) {
    return null;
  }

  return (
    <nav className="bg-white shadow-sm border-b">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          {/* Logo */}
          <div className="flex items-center">
            <h1 className="text-xl font-bold text-blue-600">BETI</h1>
          </div>
          
          {/* Navigation items */}
          <div className="flex items-center space-x-4">
            {/* Notification Bell */}
            <div className="relative">
              <button className="p-2 text-gray-600 hover:text-gray-900">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                </svg>
              </button>
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </div>
            
            {/* Other nav items */}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default ConditionalNavbar;
```

### 4. Environment Variables

Tambahkan ke `.env.local`:

```env
# WebSocket Configuration
NEXT_PUBLIC_WS_URL=ws://localhost:8000
NEXT_PUBLIC_WS_PATH=/ws/notifications/
NEXT_PUBLIC_ENABLE_WS_LOGGING=true

# Production
# NEXT_PUBLIC_WS_URL=wss://your-domain.com
# NEXT_PUBLIC_ENABLE_WS_LOGGING=false
```

### 5. Update next.config.js untuk WebSocket Proxy (Development)

```javascript
// next.config.js
/** @type {import('next').NextConfig} */
const nextConfig = {
  // WebSocket proxy untuk development
  async rewrites() {
    return [
      {
        source: '/ws/:path*',
        destination: 'http://localhost:8000/ws/:path*',
      },
    ];
  },
  
  // Experimental features untuk WebSocket
  experimental: {
    serverComponentsExternalPackages: ['ws'],
  },
  
  // Webpack config untuk client-side WebSocket
  webpack: (config, { isServer }) => {
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        net: false,
        tls: false,
        fs: false,
      };
    }
    return config;
  },
};

module.exports = nextConfig;
```

### 6. TypeScript Declarations

```typescript
// src/types/websocket.d.ts
declare global {
  interface Window {
    WebSocket: typeof WebSocket;
  }
}

export {};
```

### 7. Utility untuk Environment Detection

```typescript
// src/utils/environment.ts
export const isClient = typeof window !== 'undefined';
export const isServer = typeof window === 'undefined';
export const isDevelopment = process.env.NODE_ENV === 'development';
export const isProduction = process.env.NODE_ENV === 'production';

export const getWebSocketUrl = (path: string = '') => {
  if (isServer) return null;
  
  const baseUrl = process.env.NEXT_PUBLIC_WS_URL || 
    (window.location.protocol === 'https:' ? 'wss:' : 'ws:') + '//' + window.location.host;
  
  const wsPath = process.env.NEXT_PUBLIC_WS_PATH || '/ws/notifications/';
  
  return baseUrl + wsPath + path;
};
```

## 🔧 Asumsi & Alternatif

### Asumsi yang Dibuat:
1. **Server berjalan di port 8000** (Django/Uvicorn)
2. **WebSocket path**: `/ws/notifications/`
3. **Auth method**: JWT token via query parameter
4. **Next.js App Router** (bukan Pages Router)

### Alternatif jika Asumsi Salah:

#### Jika menggunakan Pages Router:
```tsx
// pages/_app.tsx
import { NotificationProvider } from '@/contexts/NotificationContext';

function MyApp({ Component, pageProps }) {
  return (
    <AuthProvider>
      <NotificationProvider>
        <Component {...pageProps} />
      </NotificationProvider>
    </AuthProvider>
  );
}
```

#### Jika server di port lain:
```env
NEXT_PUBLIC_WS_URL=ws://localhost:3001
```

#### Jika auth via header:
```typescript
const wsOptions = {
  authToken: token,
  authMethod: 'header', // Catatan: Browser WebSocket tidak support custom headers
};
```

#### Jika hosting di Vercel:
```typescript
// Vercel tidak support WebSocket, gunakan alternative:
// 1. Server-Sent Events (SSE)
// 2. Polling
// 3. External WebSocket service (Pusher, Ably)

const useSSENotifications = (token: string) => {
  useEffect(() => {
    const eventSource = new EventSource(`/api/notifications/stream?token=${token}`);
    
    eventSource.onmessage = (event) => {
      const notification = JSON.parse(event.data);
      // Handle notification
    };
    
    return () => eventSource.close();
  }, [token]);
};
```

## 🚀 Quick Implementation Steps

1. **Copy files** yang sudah dibuat ke project Anda
2. **Install dependencies** jika perlu:
   ```bash
   npm install ws wscat
   ```
3. **Update layout.tsx** dengan NotificationProvider
4. **Buat NotificationContext.tsx**
5. **Test dengan development server**:
   ```bash
   npm run dev
   ```
6. **Verify di browser DevTools** (Network > WS tab)

## 🔍 Debugging Commands

```bash
# Test WebSocket connection
wscat -c "ws://localhost:8000/ws/notifications/?token=your_jwt_token"

# Check if server supports WebSocket
curl -i -N -H "Connection: Upgrade" -H "Upgrade: websocket" -H "Sec-WebSocket-Version: 13" -H "Sec-WebSocket-Key: test" http://localhost:8000/ws/notifications/

# Test with Node.js server
node test-websocket-server.js
wscat -c "ws://localhost:3001/ws/notifications?token=test123"
```