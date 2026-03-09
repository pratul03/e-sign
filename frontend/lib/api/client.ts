import axios, { AxiosInstance, AxiosError } from 'axios';
import { clearAuthCookies, decodeToken } from '@/lib/utils/cookies';

// Use relative /api path in browser - Next.js rewrites will proxy to backend
// In server context (build time), use full URL
const API_BASE_URL = typeof window !== 'undefined' 
  ? '/api/v1'
  : process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/api/v1';

class ApiClient {
  private instance: AxiosInstance;
  private isRefreshing = false;
  private token: string | null = null;
  private failedQueue: Array<{
    resolve: (token: string) => void;
    reject: (error: any) => void;
  }> = [];

  constructor() {
    this.instance = axios.create({
      baseURL: API_BASE_URL,
      withCredentials: true, // Automatically send cookies with requests
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Request interceptor - add auth token from memory if available
    this.instance.interceptors.request.use(
      (config) => {
        // Use token from memory (set during login) OR rely on httpOnly cookies
        // httpOnly cookies are ALWAYS sent with withCredentials: true
        if (this.token) {
          config.headers.Authorization = `Bearer ${this.token}`;
        }

        return config;
      },
      (error) => Promise.reject(error)
    );

    // Response interceptor - handle token refresh and errors
    this.instance.interceptors.response.use(
      (response) => response,
      async (error: AxiosError) => {
        const originalRequest = error.config as any;

        // Handle 401 Unauthorized (token expired or invalid)
        if (error.response?.status === 401 && !originalRequest._retry) {
          if (!this.token) {
            return Promise.reject(error);
          }

          originalRequest._retry = true;

          // Prevent multiple simultaneous refresh attempts
          if (this.isRefreshing) {
            return new Promise((resolve, reject) => {
              this.failedQueue.push({ resolve, reject });
            })
              .then((token) => {
                originalRequest.headers.Authorization = `Bearer ${token}`;
                return this.instance(originalRequest);
              })
              .catch(() => {
                this.handleAuthFailure();
                return Promise.reject(error);
              });
          }

          this.isRefreshing = true;

          try {
            // Attempt to refresh token using refresh token from cookies
            const response = await axios.post(
              `${API_BASE_URL}/auth/refresh`,
              {},
              {
                withCredentials: true,
              }
            );

            const { accessToken } = response.data;

            // Store the new token in memory
            this.setToken(accessToken);

            // Process queued requests
            this.failedQueue.forEach(({ resolve }) => resolve(accessToken));
            this.failedQueue = [];

            // Retry original request with new token
            originalRequest.headers.Authorization = `Bearer ${accessToken}`;
            return this.instance(originalRequest);
          } catch (refreshError) {
            // Refresh failed - clear auth and redirect to login
            this.failedQueue.forEach(({ reject }) => reject(refreshError));
            this.failedQueue = [];

            this.handleAuthFailure();
            return Promise.reject(refreshError);
          } finally {
            this.isRefreshing = false;
          }
        }

        return Promise.reject(error);
      }
    );
  }

  /**
   * Handle authentication failure
   * Clear cookies and redirect to login
   */
  private handleAuthFailure(): void {
    clearAuthCookies();

    // Redirect to login page
    if (typeof window !== 'undefined') {
      window.location.href = '/login';
    }
  }//Set the access token in memory
  setToken(token: string): void {
    this.token = token;
  }

  /**
   * Get the access token from memory
   */
  getToken(): string | null {
    return this.token;
  }

  /**
   * Clear authentication (called during logout)
   */
  clearAuth(): void {
    this.token = null;
    clearAuthCookies();
  }

  /**
   * Get the axios instance
   */
  getClient(): AxiosInstance {
    return this.instance;
  }

  /**
   * Check if user is authenticated
   */
  isAuthenticated(): boolean {
    if (!this.token) {
      return false;
    }
    
    try {
      const payload = decodeToken(this.token);
      if (!payload) return false;
      
      // Check if token is expired
      const expiresAt = payload.exp * 1000; // Convert to milliseconds
      return Date.now() < expiresAt;
    } catch {
      return false;
    }
  }
}

export const apiClient = new ApiClient();
export const api = apiClient.getClient();
