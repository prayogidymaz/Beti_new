'use client';

import { useState } from 'react';
import { api, endpoints, loginUser } from '@/lib/api';
import { authUtils } from '@/lib/auth';

export default function TestAxiosPage() {
  const [results, setResults] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  const addResult = (message: string) => {
    setResults(prev => [...prev, `${new Date().toLocaleTimeString()}: ${message}`]);
  };

  const testPublicEndpoint = async () => {
    try {
      addResult('Testing public endpoint (products)...');
      const response = await api.get(endpoints.products);
      addResult(`✅ Public endpoint success: ${response.data.length || 0} products`);
    } catch (error: any) {
      addResult(`❌ Public endpoint failed: ${error.message}`);
    }
  };

  const testProtectedEndpointWithoutToken = async () => {
    try {
      // Clear token first
      authUtils.removeToken();
      addResult('Testing protected endpoint without token (cart)...');
      const response = await api.get(endpoints.cart);
      addResult(`✅ Protected endpoint without token: ${JSON.stringify(response.data)}`);
    } catch (error: any) {
      addResult(`❌ Protected endpoint without token failed: ${error.message}`);
    }
  };

  const testLoginAndProtectedEndpoint = async () => {
    try {
      addResult('Testing login...');
      const loginResponse = await loginUser({
        username: 'seller',
        password: 'password123'
      });
      addResult(`✅ Login success: Token received`);

      addResult('Testing protected endpoint with valid token (cart)...');
      const cartResponse = await api.get(endpoints.cart);
      addResult(`✅ Protected endpoint with token success: ${JSON.stringify(cartResponse.data)}`);
    } catch (error: any) {
      addResult(`❌ Login or protected endpoint failed: ${error.message}`);
    }
  };

  const testInvalidToken = async () => {
    try {
      // Set invalid token
      authUtils.setToken('invalid-token');
      addResult('Testing protected endpoint with invalid token...');
      const response = await api.get(endpoints.cart);
      addResult(`✅ Invalid token test: ${JSON.stringify(response.data)}`);
    } catch (error: any) {
      addResult(`❌ Invalid token test failed: ${error.message}`);
    }
  };

  const runAllTests = async () => {
    setLoading(true);
    setResults([]);
    
    await testPublicEndpoint();
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    await testProtectedEndpointWithoutToken();
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    await testLoginAndProtectedEndpoint();
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    await testInvalidToken();
    
    setLoading(false);
  };

  const clearResults = () => {
    setResults([]);
  };

  return (
    <div className="container mx-auto p-6">
      <h1 className="text-3xl font-bold mb-6">Axios Configuration Test</h1>
      
      <div className="mb-6 space-x-4">
        <button
          onClick={runAllTests}
          disabled={loading}
          className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 disabled:opacity-50"
        >
          {loading ? 'Running Tests...' : 'Run All Tests'}
        </button>
        
        <button
          onClick={testPublicEndpoint}
          disabled={loading}
          className="bg-green-500 text-white px-4 py-2 rounded hover:bg-green-600 disabled:opacity-50"
        >
          Test Public Endpoint
        </button>
        
        <button
          onClick={testProtectedEndpointWithoutToken}
          disabled={loading}
          className="bg-yellow-500 text-white px-4 py-2 rounded hover:bg-yellow-600 disabled:opacity-50"
        >
          Test Protected (No Token)
        </button>
        
        <button
          onClick={testLoginAndProtectedEndpoint}
          disabled={loading}
          className="bg-purple-500 text-white px-4 py-2 rounded hover:bg-purple-600 disabled:opacity-50"
        >
          Test Login + Protected
        </button>
        
        <button
          onClick={testInvalidToken}
          disabled={loading}
          className="bg-red-500 text-white px-4 py-2 rounded hover:bg-red-600 disabled:opacity-50"
        >
          Test Invalid Token
        </button>
        
        <button
          onClick={clearResults}
          className="bg-gray-500 text-white px-4 py-2 rounded hover:bg-gray-600"
        >
          Clear Results
        </button>
      </div>

      <div className="bg-gray-100 p-4 rounded-lg">
        <h2 className="text-xl font-semibold mb-4">Test Results:</h2>
        <div className="space-y-2 max-h-96 overflow-y-auto">
          {results.length === 0 ? (
            <p className="text-gray-500">No tests run yet. Click "Run All Tests" to start.</p>
          ) : (
            results.map((result, index) => (
              <div
                key={index}
                className={`p-2 rounded ${
                  result.includes('✅') 
                    ? 'bg-green-100 text-green-800' 
                    : result.includes('❌')
                    ? 'bg-red-100 text-red-800'
                    : 'bg-blue-100 text-blue-800'
                }`}
              >
                {result}
              </div>
            ))
          )}
        </div>
      </div>

      <div className="mt-6 p-4 bg-yellow-50 rounded-lg">
        <h3 className="font-semibold text-yellow-800 mb-2">Test Expectations:</h3>
        <ul className="text-sm text-yellow-700 space-y-1">
          <li>• Public endpoints should work without token</li>
          <li>• Protected endpoints without token should fail gracefully</li>
          <li>• Login should provide valid token</li>
          <li>• Protected endpoints with valid token should work</li>
          <li>• Invalid tokens should be handled properly</li>
        </ul>
      </div>
    </div>
  );
}