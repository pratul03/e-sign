/**
 * API Request Utilities
 * Examples of how to make authenticated API requests with proper token validation
 */

import { api } from '@/lib/api/client';
import { validateTokenBeforeRequest, isProperlyAuthenticated } from '@/lib/utils/token-validation';
import { AxiosRequestConfig } from 'axios';

/**
 * Make an authenticated GET request with token validation
 */
export async function authenticatedGet<T = any>(
  url: string,
  config?: AxiosRequestConfig
): Promise<T> {
  // Validate token before request
  const validation = validateTokenBeforeRequest();

  if (!validation.isValid) {
    throw new Error(validation.error || 'Authentication token validation failed');
  }

  try {
    const response = await api.get<T>(url, config);
    return response.data;
  } catch (error) {
    throw error;
  }
}

/**
 * Make an authenticated POST request with token validation
 */
export async function authenticatedPost<T = any>(
  url: string,
  data?: any,
  config?: AxiosRequestConfig
): Promise<T> {
  // Validate token before request
  const validation = validateTokenBeforeRequest();

  if (!validation.isValid) {
    throw new Error(validation.error || 'Authentication token validation failed');
  }

  try {
    const response = await api.post<T>(url, data, config);
    return response.data;
  } catch (error) {
    throw error;
  }
}

/**
 * Make an authenticated PUT request with token validation
 */
export async function authenticatedPut<T = any>(
  url: string,
  data?: any,
  config?: AxiosRequestConfig
): Promise<T> {
  // Validate token before request
  const validation = validateTokenBeforeRequest();

  if (!validation.isValid) {
    throw new Error(validation.error || 'Authentication token validation failed');
  }

  try {
    const response = await api.put<T>(url, data, config);
    return response.data;
  } catch (error) {
    throw error;
  }
}

/**
 * Make an authenticated DELETE request with token validation
 */
export async function authenticatedDelete<T = any>(
  url: string,
  config?: AxiosRequestConfig
): Promise<T> {
  // Validate token before request
  const validation = validateTokenBeforeRequest();

  if (!validation.isValid) {
    throw new Error(validation.error || 'Authentication token validation failed');
  }

  try {
    const response = await api.delete<T>(url, config);
    return response.data;
  } catch (error) {
    throw error;
  }
}

/**
 * Check if user is properly authenticated before making requests
 */
export function ensureAuthenticated(): boolean {
  return isProperlyAuthenticated();
}

/**
 * Example usage in a component:
 *
 * import { authenticatedGet } from '@/lib/api/requests';
 *
 * export async function fetchUserDocuments() {
 *   try {
 *     const documents = await authenticatedGet('/documents');
 *     return documents;
 *   } catch (error) {
 *     console.error('Failed to fetch documents:', error);
 *     throw error;
 *   }
 * }
 */
