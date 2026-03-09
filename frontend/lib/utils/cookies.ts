/**
 * Cookie Management Utilities
 * Handles reading and clearing auth-related cookies
 */

/**
 * Get a cookie value by name
 * Note: We can only READ cookies from document.cookie on the client side
 * Setting cookies is handled by the backend via response headers
 */
export function getCookie(name: string): string | null {
  if (typeof window === 'undefined') {
    return null;
  }

  const nameEQ = name + '=';
  const cookies = document.cookie.split(';');

  for (let cookie of cookies) {
    cookie = cookie.trim();
    if (cookie.indexOf(nameEQ) === 0) {
      return decodeURIComponent(cookie.substring(nameEQ.length));
    }
  }

  return null;
}

/**
 * Get all auth tokens from cookies
 */
export function getAuthTokens(): {
  accessToken: string | null;
  refreshToken: string | null;
} {
  return {
    accessToken: getCookie('accessToken'),
    refreshToken: getCookie('refreshToken'),
  };
}

/**
 * Check if user is authenticated (has valid access token)
 */
export function isAuthenticated(): boolean {
  const { accessToken } = getAuthTokens();
  return !!accessToken;
}

/**
 * Clear auth cookies (client-side deletion)
 * Note: Backend should handle clearing httpOnly cookies via /auth/logout
 */
export function clearAuthCookies(): void {
  if (typeof window === 'undefined') {
    return;
  }

  // Clear by setting maxAge to 0
  document.cookie = 'accessToken=; path=/; maxAge=0;';
  document.cookie = 'refreshToken=; path=/; maxAge=0;';
}

/**
 * Extract and validate token payload (without verification)
 * This is only for reading the payload, not for security validation
 * Security validation should be done by the backend
 */
export function decodeToken(token: string): Record<string, any> | null {
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch (error) {
    return null;
  }
}

/**
 * Check if token is expired
 */
export function isTokenExpired(token: string): boolean {
  const decoded = decodeToken(token);
  if (!decoded || !decoded.exp) {
    return true;
  }

  // exp is in seconds, convert to milliseconds
  const expirationTime = decoded.exp * 1000;
  const currentTime = Date.now();

  return currentTime >= expirationTime;
}
