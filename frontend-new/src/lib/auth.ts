import React from 'react';
import { useRouter } from 'next/navigation';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { api, endpoints, loginUser } from './api';
import { getValidToken, clearTokens, setTokens, isTokenValid } from './token-utils';
import type { User, LoginCredentials, RegisterData, AuthStore } from '@/types';

// Auth utilities
export const authUtils = {
  // Get token from localStorage
  getToken: (): string | null => {
    return getValidToken();
  },

  // Set token to localStorage
  setToken: (token: string, refreshToken?: string): void => {
    setTokens(token, refreshToken);
  },

  // Remove token from localStorage
  removeToken: (): void => {
    clearTokens();
  },

  // Get user from localStorage
  getUser: (): User | null => {
    if (typeof window === 'undefined') return null;
    const userStr = localStorage.getItem('user');
    return userStr ? JSON.parse(userStr) : null;
  },

  // Set user to localStorage
  setUser: (user: User): void => {
    if (typeof window === 'undefined') return;
    localStorage.setItem('user', JSON.stringify(user));
  },

  // Check if user is authenticated
  isAuthenticated: (): boolean => {
    const token = getValidToken();
    return token !== null && isTokenValid(token);
  },
};

// Auth store using Zustand
export const useAuthStore = create<AuthStore>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isAuthenticated: false,

      login: async (credentials: LoginCredentials) => {
        try {
          const response = await loginUser(credentials);
          const { access, refresh, user } = response;

          // Set tokens and user
          authUtils.setToken(access, refresh);
          if (user) {
            authUtils.setUser(user);
          }

          set({
            user: user || null,
            token: access,
            isAuthenticated: true,
          });

          return response;
        } catch (error: any) {
          throw new Error(error.message || 'Login failed');
        }
      },

      register: async (data: RegisterData) => {
        try {
          const response = await api.post(endpoints.register, data);
          const { access, user } = response.data;

          // Set token and user
          authUtils.setToken(access);
          authUtils.setUser(user);

          set({
            user,
            token: access,
            isAuthenticated: true,
          });

          return response.data;
        } catch (error: any) {
          throw new Error(error.response?.data?.message || 'Registration failed');
        }
      },

      logout: () => {
        authUtils.removeToken();
        set({
          user: null,
          token: null,
          isAuthenticated: false,
        });
      },

      setUser: (user: User) => {
        authUtils.setUser(user);
        set({ user });
      },

      setToken: (token: string, refreshToken?: string) => {
        authUtils.setToken(token, refreshToken);
        set({ token, isAuthenticated: true });
      },

      // Initialize auth state from localStorage
      initialize: () => {
        const token = authUtils.getToken();
        const user = authUtils.getUser();

        if (token && isTokenValid(token)) {
          set({
            user,
            token,
            isAuthenticated: true,
          });
        } else {
          // Clear invalid tokens
          authUtils.removeToken();
          set({
            user: null,
            token: null,
            isAuthenticated: false,
          });
        }
      },
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);

// Auth hook for components
export const useAuth = () => {
  const store = useAuthStore();
  
  // Initialize on first load
  React.useEffect(() => {
    store.initialize();
  }, []);

  return store;
};

// Protected route HOC
export function withAuth<P extends object>(
  Component: React.ComponentType<P>
) {
  return function AuthenticatedComponent(props: P) {
    const { isAuthenticated } = useAuth();
    const router = useRouter();

    React.useEffect(() => {
      if (!isAuthenticated) {
        router.push('/login');
      }
    }, [isAuthenticated, router]);

    if (!isAuthenticated) {
      return React.createElement('div', null, 'Loading...');
    }

    return React.createElement(Component, props);
  };
}