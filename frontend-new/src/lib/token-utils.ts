/**
 * Token validation and management utilities
 */

export interface DecodedToken {
  exp: number;
  iat: number;
  user_id: string;
  token_type: string;
  jti: string;
}

/**
 * Decode JWT token without verification (client-side only)
 * @param token JWT token string
 * @returns Decoded token payload or null if invalid
 */
export const decodeToken = (token: string): DecodedToken | null => {
  try {
    if (!token || typeof token !== 'string') {
      return null;
    }

    // Remove 'Bearer ' prefix if present
    const cleanToken = token.replace(/^Bearer\s+/, '');
    
    // Split token into parts
    const parts = cleanToken.split('.');
    if (parts.length !== 3) {
      return null;
    }

    // Decode payload (second part)
    const payload = parts[1];
    const decoded = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')));
    
    return decoded as DecodedToken;
  } catch (error) {
    console.warn('Failed to decode token:', error);
    return null;
  }
};

/**
 * Check if token is expired
 * @param token JWT token string
 * @returns true if token is expired or invalid
 */
export const isTokenExpired = (token: string): boolean => {
  const decoded = decodeToken(token);
  if (!decoded || !decoded.exp) {
    return true;
  }

  // Check if token is expired (exp is in seconds, Date.now() is in milliseconds)
  const currentTime = Math.floor(Date.now() / 1000);
  return decoded.exp < currentTime;
};

/**
 * Check if token is valid (exists, properly formatted, and not expired)
 * @param token JWT token string
 * @returns true if token is valid
 */
export const isTokenValid = (token: string | null | undefined): boolean => {
  if (!token || typeof token !== 'string' || token.trim() === '') {
    return false;
  }

  // Check for common invalid values
  if (token === 'null' || token === 'undefined' || token === 'mock-jwt-token') {
    return false;
  }

  // Check if token is expired
  return !isTokenExpired(token);
};

/**
 * Get token from localStorage with validation
 * @returns Valid token or null
 */
export const getValidToken = (): string | null => {
  if (typeof window === 'undefined') {
    return null;
  }

  const token = localStorage.getItem('access_token') || localStorage.getItem('token');
  
  if (isTokenValid(token)) {
    return token;
  }

  return null;
};

/**
 * Get refresh token from localStorage
 * @returns Refresh token or null
 */
export const getRefreshToken = (): string | null => {
  if (typeof window === 'undefined') {
    return null;
  }

  return localStorage.getItem('refresh_token');
};

/**
 * Clear all tokens from localStorage
 */
export const clearTokens = (): void => {
  if (typeof window === 'undefined') {
    return;
  }

  localStorage.removeItem('access_token');
  localStorage.removeItem('refresh_token');
  localStorage.removeItem('token');
  localStorage.removeItem('user');
};

/**
 * Set tokens in localStorage
 * @param accessToken Access token
 * @param refreshToken Refresh token (optional)
 */
export const setTokens = (accessToken: string, refreshToken?: string): void => {
  if (typeof window === 'undefined') {
    return;
  }

  localStorage.setItem('access_token', accessToken);
  localStorage.setItem('token', accessToken); // For backward compatibility
  
  if (refreshToken) {
    localStorage.setItem('refresh_token', refreshToken);
  }
};