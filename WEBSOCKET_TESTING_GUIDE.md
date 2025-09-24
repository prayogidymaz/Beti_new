# WebSocket Testing & Debugging Guide

## 🧪 Testing Commands

### 1. Test dengan wscat (Command Line)
```bash
# Install wscat globally
npm install -g wscat

# Test local development server
wscat -c "ws://localhost:8000/ws/notifications/?token=your_jwt_token_here"

# Test with Node.js test server
wscat -c "ws://localhost:3001/ws/notifications?token=test123"

# Test with SSL (production)
wscat -c "wss://your-domain.com/ws/notifications/?token=your_jwt_token_here"

# Test with custom headers (if supported by server)
wscat -c "ws://localhost:8000/ws/notifications/" -H "Authorization: Bearer your_jwt_token_here"
```

### 2. Test dengan Browser DevTools
1. Buka browser DevTools (F12)
2. Pergi ke tab **Network**
3. Filter by **WS** (WebSocket)
4. Refresh halaman atau trigger koneksi WebSocket
5. Klik pada WebSocket connection untuk melihat:
   - **Headers**: Request/response headers
   - **Messages**: Real-time message flow
   - **Timing**: Connection timing information

### 3. Test dengan curl (HTTP endpoints)
```bash
# Test health check
curl http://localhost:3001/health

# Send test notification (Node.js server)
curl http://localhost:3001/send-test-notification

# Test Django API
curl -H "Authorization: Bearer your_jwt_token" http://localhost:8000/api/notifications/
```

## 🔍 Debugging Checklist

### ✅ Client-Side Checks

1. **Browser Console Logs**
   - [ ] Cek error messages di console
   - [ ] Pastikan tidak ada JavaScript errors
   - [ ] Verifikasi WebSocket connection logs

2. **Network Tab (DevTools)**
   - [ ] WebSocket connection berhasil (status 101 Switching Protocols)
   - [ ] Tidak ada 4xx/5xx errors
   - [ ] Headers Upgrade dan Connection benar

3. **Component Checks**
   - [ ] File menggunakan `"use client";` directive
   - [ ] Hook dipanggil dalam client component
   - [ ] `typeof window !== 'undefined'` guard ada

4. **Token Authentication**
   - [ ] JWT token valid dan tidak expired
   - [ ] Token format benar (Bearer token)
   - [ ] Token dikirim dengan method yang benar (query/header)

### ✅ Server-Side Checks

1. **Server Logs**
   - [ ] WebSocket connection attempts tercatat
   - [ ] Authentication berhasil
   - [ ] Tidak ada server errors

2. **Port & URL**
   - [ ] Server berjalan di port yang benar
   - [ ] WebSocket path benar (`/ws/notifications/`)
   - [ ] Protocol benar (`ws://` untuk HTTP, `wss://` untuk HTTPS)

3. **CORS & Headers**
   - [ ] CORS policy mengizinkan WebSocket connections
   - [ ] Upgrade dan Connection headers di-handle dengan benar

### ✅ Network & Infrastructure

1. **Firewall & Proxy**
   - [ ] Port tidak diblokir firewall
   - [ ] Proxy/load balancer support WebSocket
   - [ ] Nginx configuration benar (jika menggunakan)

2. **SSL/TLS (Production)**
   - [ ] Certificate valid
   - [ ] WebSocket over SSL (wss://) berfungsi
   - [ ] Mixed content policy tidak memblokir

3. **Hosting Platform**
   - [ ] Platform support WebSocket (Vercel tidak support WebSocket)
   - [ ] Resource limits tidak tercapai
   - [ ] Timeout settings sesuai

## 🚨 Common Error Codes & Solutions

### WebSocket Close Codes
- **1000**: Normal closure ✅
- **1001**: Going away (page refresh/navigation)
- **1002**: Protocol error ❌
- **1003**: Unsupported data type ❌
- **1006**: Abnormal closure (network issue) ❌
- **1011**: Server error ❌
- **1015**: TLS handshake failure ❌

### HTTP Status Codes
- **101**: Switching Protocols ✅ (WebSocket upgrade successful)
- **400**: Bad Request ❌ (Invalid WebSocket request)
- **401**: Unauthorized ❌ (Authentication failed)
- **403**: Forbidden ❌ (Access denied)
- **404**: Not Found ❌ (Wrong WebSocket path)
- **426**: Upgrade Required ❌ (Missing Upgrade header)

## 🛠️ Troubleshooting Steps

### 1. Connection Fails Immediately
```javascript
// Check if running on client side
if (typeof window === 'undefined') {
  console.log('❌ WebSocket attempted on server side');
  return;
}

// Check WebSocket support
if (!window.WebSocket) {
  console.log('❌ WebSocket not supported');
  return;
}

// Verify URL format
const wsUrl = 'ws://localhost:8000/ws/notifications/?token=abc123';
console.log('🔗 Connecting to:', wsUrl);
```

### 2. Authentication Issues
```javascript
// Debug token
console.log('🔑 Token:', token ? `${token.substring(0, 20)}...` : 'MISSING');

// Test token validity
fetch('/api/auth/verify', {
  headers: { 'Authorization': `Bearer ${token}` }
})
.then(res => console.log('🔐 Token valid:', res.ok))
.catch(err => console.log('❌ Token invalid:', err));
```

### 3. Connection Drops Frequently
```javascript
// Add connection monitoring
ws.addEventListener('close', (event) => {
  console.log('🔌 Connection closed:', {
    code: event.code,
    reason: event.reason,
    wasClean: event.wasClean,
    timestamp: new Date().toISOString()
  });
});

// Implement heartbeat
setInterval(() => {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify({ type: 'ping' }));
  }
}, 30000);
```

### 4. Messages Not Received
```javascript
// Debug message handler
ws.addEventListener('message', (event) => {
  console.log('📥 Raw message:', event.data);
  
  try {
    const data = JSON.parse(event.data);
    console.log('📦 Parsed data:', data);
  } catch (error) {
    console.error('❌ Parse error:', error);
  }
});
```

## 🔧 Development vs Production

### Development Settings
```javascript
const wsOptions = {
  enableReconnect: true,
  maxReconnectAttempts: 3,
  reconnectInterval: 1000,
  enableLogging: true, // Verbose logging
};
```

### Production Settings
```javascript
const wsOptions = {
  enableReconnect: true,
  maxReconnectAttempts: 5,
  reconnectInterval: 5000,
  maxReconnectInterval: 30000,
  enableLogging: false, // Minimal logging
};
```

## 📊 Performance Monitoring

### Client-Side Metrics
```javascript
// Track connection performance
const connectionStart = performance.now();

ws.addEventListener('open', () => {
  const connectionTime = performance.now() - connectionStart;
  console.log(`⚡ Connection established in ${connectionTime.toFixed(2)}ms`);
});

// Track message latency
const sendMessage = (data) => {
  const timestamp = Date.now();
  ws.send(JSON.stringify({ ...data, clientTimestamp: timestamp }));
};

ws.addEventListener('message', (event) => {
  const data = JSON.parse(event.data);
  if (data.clientTimestamp) {
    const latency = Date.now() - data.clientTimestamp;
    console.log(`📊 Message latency: ${latency}ms`);
  }
});
```

### Server-Side Monitoring
```javascript
// Monitor connection count
console.log(`📈 Active connections: ${wss.clients.size}`);

// Monitor memory usage
setInterval(() => {
  const memUsage = process.memoryUsage();
  console.log(`💾 Memory: ${Math.round(memUsage.heapUsed / 1024 / 1024)}MB`);
}, 60000);
```

## 🚀 Quick Start Testing

1. **Start test server**:
   ```bash
   node test-websocket-server.js
   ```

2. **Test connection**:
   ```bash
   wscat -c "ws://localhost:3001/ws/notifications?token=test123"
   ```

3. **Send test message**:
   ```json
   {"type": "test", "message": "Hello WebSocket!"}
   ```

4. **Trigger test notification**:
   ```bash
   curl http://localhost:3001/send-test-notification
   ```

5. **Check health**:
   ```bash
   curl http://localhost:3001/health
   ```