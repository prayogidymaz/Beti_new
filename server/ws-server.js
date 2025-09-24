const WebSocket = require('ws');
const http = require('http');
const url = require('url');

/**
 * Simple WebSocket server for testing notifications
 * Run with: node server/ws-server.js
 * Test with: wscat -c ws://localhost:8080/ws/notifications?token=test123
 */

// Create HTTP server
const server = http.createServer();

// Create WebSocket server
const wss = new WebSocket.Server({
  server,
  path: '/ws/notifications',
  verifyClient: (info) => {
    // Simple token verification (replace with your auth logic)
    const query = url.parse(info.req.url, true).query;
    const token = query.token || info.req.headers.authorization?.replace('Bearer ', '');
    
    console.log(`[WS] Connection attempt with token: ${token}`);
    
    // For testing, accept any token or no token
    // In production, verify against your auth system
    return true;
  }
});

// Store connected clients
const clients = new Map();
let notificationId = 1;

// Sample notifications for testing
const sampleNotifications = [
  {
    id: 1,
    title: 'Welcome!',
    message: 'Your notification system is working correctly.',
    type: 'info',
    read: false,
    timestamp: new Date().toISOString()
  },
  {
    id: 2,
    title: 'Test Notification',
    message: 'This is a test notification to verify the system.',
    type: 'success',
    read: false,
    timestamp: new Date(Date.now() - 300000).toISOString() // 5 minutes ago
  }
];

// Handle WebSocket connections
wss.on('connection', (ws, req) => {
  const query = url.parse(req.url, true).query;
  const token = query.token || 'anonymous';
  const clientId = `client_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  
  console.log(`[WS] Client connected: ${clientId} (token: ${token})`);
  
  // Store client info
  clients.set(clientId, {
    ws,
    token,
    connectedAt: new Date(),
    lastPing: new Date()
  });

  // Send initial notifications
  ws.send(JSON.stringify({
    type: 'notifications_list',
    data: sampleNotifications,
    timestamp: new Date().toISOString()
  }));

  // Send welcome message
  setTimeout(() => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({
        type: 'notification',
        data: {
          id: ++notificationId,
          title: 'Connection Established',
          message: `Successfully connected to notification server (ID: ${clientId})`,
          type: 'success',
          read: false,
          timestamp: new Date().toISOString()
        }
      }));
    }
  }, 1000);

  // Handle incoming messages
  ws.on('message', (data) => {
    try {
      const message = JSON.parse(data.toString());
      console.log(`[WS] Message from ${clientId}:`, message);
      
      switch (message.type) {
        case 'ping':
          clients.get(clientId).lastPing = new Date();
          ws.send(JSON.stringify({
            type: 'pong',
            timestamp: new Date().toISOString()
          }));
          break;
          
        case 'mark_read':
          ws.send(JSON.stringify({
            type: 'notification_updated',
            data: {
              id: message.notificationId,
              read: true
            },
            timestamp: new Date().toISOString()
          }));
          break;
          
        case 'mark_all_read':
          ws.send(JSON.stringify({
            type: 'all_notifications_read',
            timestamp: new Date().toISOString()
          }));
          break;
          
        case 'get_notifications':
          ws.send(JSON.stringify({
            type: 'notifications_list',
            data: sampleNotifications,
            timestamp: new Date().toISOString()
          }));
          break;
          
        default:
          console.log(`[WS] Unknown message type: ${message.type}`);
      }
    } catch (error) {
      console.error(`[WS] Error parsing message from ${clientId}:`, error);
      ws.send(JSON.stringify({
        type: 'error',
        message: 'Invalid message format',
        timestamp: new Date().toISOString()
      }));
    }
  });

  // Handle connection close
  ws.on('close', (code, reason) => {
    console.log(`[WS] Client disconnected: ${clientId} (code: ${code}, reason: ${reason})`);
    clients.delete(clientId);
  });

  // Handle errors
  ws.on('error', (error) => {
    console.error(`[WS] Error for client ${clientId}:`, error);
    clients.delete(clientId);
  });
});

// Broadcast test notifications every 30 seconds
setInterval(() => {
  if (clients.size > 0) {
    const testNotification = {
      id: ++notificationId,
      title: 'Periodic Test',
      message: `Test notification sent at ${new Date().toLocaleTimeString()}`,
      type: 'info',
      read: false,
      timestamp: new Date().toISOString()
    };

    const message = JSON.stringify({
      type: 'notification',
      data: testNotification
    });

    clients.forEach((client, clientId) => {
      if (client.ws.readyState === WebSocket.OPEN) {
        client.ws.send(message);
      } else {
        console.log(`[WS] Removing dead client: ${clientId}`);
        clients.delete(clientId);
      }
    });

    console.log(`[WS] Broadcast test notification to ${clients.size} clients`);
  }
}, 30000);

// Health check endpoint
server.on('request', (req, res) => {
  if (req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      status: 'ok',
      clients: clients.size,
      uptime: process.uptime(),
      timestamp: new Date().toISOString()
    }));
  } else {
    res.writeHead(404);
    res.end('Not Found');
  }
});

// Start server
const PORT = process.env.WS_PORT || 8080;
server.listen(PORT, () => {
  console.log(`[WS] WebSocket server running on ws://localhost:${PORT}/ws/notifications`);
  console.log(`[WS] Health check available at http://localhost:${PORT}/health`);
  console.log(`[WS] Test with: wscat -c "ws://localhost:${PORT}/ws/notifications?token=test123"`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('[WS] Shutting down gracefully...');
  
  clients.forEach((client, clientId) => {
    client.ws.close(1001, 'Server shutting down');
  });
  
  server.close(() => {
    console.log('[WS] Server closed');
    process.exit(0);
  });
});

module.exports = { server, wss };