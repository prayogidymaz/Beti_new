const WebSocket = require('ws');

// Connect to the WebSocket server
const ws = new WebSocket('ws://localhost:8080/ws/notifications?token=test123');

ws.on('open', function open() {
  console.log('Connected to WebSocket server');
  
  // Send a test notification after 2 seconds
  setTimeout(() => {
    const testNotification = {
      type: 'notification',
      notification: {
        id: `test_${Date.now()}`,
        title: 'Test Notification',
        message: 'This is a test notification from the WebSocket server!',
        type: 'info',
        timestamp: new Date().toISOString()
      }
    };
    
    console.log('Sending test notification:', testNotification);
    ws.send(JSON.stringify(testNotification));
    
    // Close connection after sending
    setTimeout(() => {
      ws.close();
      console.log('Test completed');
    }, 1000);
  }, 2000);
});

ws.on('message', function message(data) {
  console.log('Received:', data.toString());
});

ws.on('error', function error(err) {
  console.error('WebSocket error:', err);
});

ws.on('close', function close() {
  console.log('Disconnected from WebSocket server');
});