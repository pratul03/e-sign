/**
 * Token Validation Utilities
 * Validates tokens before making API requests
 */

import { getAuthTokens, isTokenExpired, isAuthenticated } from './cookies';

export interface TokenValidationResult {
  isValid: boolean;
  accessToken: string | null;
  refreshToken: string | null;
  error?: string;
}

/**
 * Validate token before making an API request
 */
export function validateTokenBeforeRequest(): TokenValidationResult {
  const { accessToken, refreshToken } = getAuthTokens();

  // No token at all
  if (!accessToken && !refreshToken) {
    return {
      isValid: false,
      accessToken: null,
      refreshToken: null,
      error: 'No authentication token found',
    };
  }

  // Access token exists
  if (accessToken) {
    // Check if it's expired
    if (isTokenExpired(accessToken)) {
      return {
        isValid: false,
        accessToken,
        refreshToken,
        error: 'Access token expired, refresh required',
      };
    }

    return {
      isValid: true,
      accessToken,
      refreshToken,
    };
  }

  // Access token missing but refresh token exists
  if (refreshToken && !accessToken) {
    return {
      isValid: false,
      accessToken: null,
      refreshToken,
      error: 'Access token missing, refresh required',
    };
  }

  return {
    isValid: false,
    accessToken: null,
    refreshToken: null,
    error: 'Invalid token state',
  };
}

/**
 * Check if user is properly authenticated
 */
export function isProperlyAuthenticated(): boolean {
  const validation = validateTokenBeforeRequest();
  return validation.isValid && isAuthenticated();
}

/**
 * Format request with validated token
 */
export function formatAuthHeader(): Record<string, string> {
  const { accessToken } = getAuthTokens();

  if (!accessToken) {
    return {};
  }

  return {
    Authorization: `Bearer ${accessToken}`,
  };
}
