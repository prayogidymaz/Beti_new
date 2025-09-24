'use client';

import React, { useState, useEffect } from 'react';
import { useAuthStore } from '@/lib/auth';
import Button from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';

const DevAuth: React.FC = () => {
  const [isVisible, setIsVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const { isAuthenticated, login, logout } = useAuthStore();

  useEffect(() => {
    // Show dev auth panel if not authenticated and in development
    if (!isAuthenticated && process.env.NODE_ENV === 'development') {
      setIsVisible(true);
    } else {
      setIsVisible(false);
    }
  }, [isAuthenticated]);

  const handleDevLogin = async () => {
    setLoading(true);
    try {
      await login({
        login: 'testuser',
        password: 'testpass123'
      });
      setIsVisible(false);
    } catch (error) {
      console.error('Dev login failed:', error);
      alert('Dev login failed. Make sure backend is running and testuser exists.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    setIsVisible(true);
  };

  if (!isVisible && !isAuthenticated) return null;

  return (
    <div className="fixed top-4 right-4 z-50">
      <Card className="w-64 bg-yellow-50 border-yellow-200">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm text-yellow-800">
            🔧 Dev Authentication
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          {isAuthenticated ? (
            <div className="space-y-2">
              <p className="text-xs text-green-600">✅ Authenticated</p>
              <Button
                onClick={handleLogout}
                variant="outline"
                size="sm"
                className="w-full text-xs"
              >
                Logout
              </Button>
            </div>
          ) : (
            <div className="space-y-2">
              <p className="text-xs text-yellow-700">
                Click to login as test user for development
              </p>
              <Button
                onClick={handleDevLogin}
                disabled={loading}
                size="sm"
                className="w-full text-xs"
              >
                {loading ? 'Logging in...' : 'Dev Login'}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default DevAuth;