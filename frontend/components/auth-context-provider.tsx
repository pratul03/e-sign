'use client';

import React, { createContext, useContext, useEffect, ReactNode, useState, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { useAuthStore, User, UserWithRole, Organization, Membership } from '@/lib/stores/authStore';
import { apiClient } from '@/lib/api/client';

/**
 * Public pages that don't require session restoration
 */
const PUBLIC_PAGES = ['/login', '/signup', '/pricing', '/'];

/**
 * Auth Context Interface
 * Provides authenticated user data and auth methods to the entire app
 */
interface AuthContextType {
  // User data
  user: User | null;
  userWithRole: UserWithRole | null;
  organizations: Organization[];
  currentOrganization: Organization | null;
  memberships: Membership[];

  // Auth state
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;

  // Auth actions
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string, firstName: string, lastName: string) => Promise<void>;
  signupWithOrg: (
    email: string,
    password: string,
    firstName: string,
    lastName: string,
    organizationName: string,
    description?: string,
    website?: string
  ) => Promise<void>;
  logout: () => Promise<void>;
  setCurrentOrganization: (organization: Organization | null) => void;
  clearError: () => void;
  refreshSession: () => Promise<void>;
}

// Create Auth Context
const AuthContext = createContext<AuthContextType | undefined>(undefined);

/**
 * AuthContextProvider Component
 * Wraps the entire app and provides authentication context
 * Handles session restoration on mount and keeps user authenticated until logout
 * 
 * Usage:
 * <AuthContextProvider>
 *   <YourApp />
 * </AuthContextProvider>
 */
export function AuthContextProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const authStore = useAuthStore();
  const [isInitialized, setIsInitialized] = useState(false);
  const initializingRef = useRef(false);

  // Check if current page is public
  const isPublicPage = PUBLIC_PAGES.includes(pathname);

  // Initialize auth state on mount - only run once (and only on protected pages)
  useEffect(() => {
    // Skip initialization on public pages (login, signup, etc.)
    if (isPublicPage) {
      setIsInitialized(true);
      return;
    }

    // Prevent multiple simultaneous initialization attempts
    if (initializingRef.current || isInitialized) {
      return;
    }
    initializingRef.current = true;

    const initializeAuth = async () => {
      try {
        // Try to restore session from httpOnly cookies by fetching current user
        try {
          // Fetch current user - this will use httpOnly cookies automatically
          await authStore.fetchCurrentUser();
        } catch (error) {
          // If fetch fails (401), no valid session exists
          // Clear any partial state
          apiClient.clearAuth();
        }
      } finally {
        // Mark initialization as complete
        setIsInitialized(true);
      }
    };

    initializeAuth();
  }, [isPublicPage]); // Re-run if pathname changes

  const contextValue: AuthContextType = {
    // User data
    user: authStore.user,
    userWithRole: authStore.userWithRole,
    organizations: authStore.organizations,
    currentOrganization: authStore.currentOrganization,
    memberships: authStore.memberships,

    // Auth state
    isAuthenticated: authStore.isAuthenticated,
    isLoading: authStore.loading,
    error: authStore.error,

    // Auth actions
    login: authStore.login,
    signup: authStore.signup,
    signupWithOrg: authStore.signupWithOrg,
    logout: authStore.logout,
    setCurrentOrganization: authStore.setCurrentOrganization,
    clearError: authStore.clearError,
    refreshSession: async () => {
      try {
        await authStore.fetchCurrentUser();
      } catch (error) {
        console.error('Failed to refresh session:', error);
        throw error;
      }
    },
  };

  return (
    <AuthContext.Provider value={contextValue}>
      {/* Show loading screen while initializing session (only on protected pages) */}
      {!isInitialized && !isPublicPage ? (
        <div className="flex items-center justify-center min-h-screen bg-background">
          <div className="text-center space-y-4">
            <div className="inline-flex items-center justify-center w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
            <p className="text-muted-foreground">Initializing authentication...</p>
          </div>
        </div>
      ) : (
        children
      )}
    </AuthContext.Provider>
  );
}

/**
 * Hook to access Auth Context
 * Must be used within AuthContextProvider
 * 
 * Usage:
 * const { user, isAuthenticated, login, logout } = useAuth();
 */
export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);

  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthContextProvider');
  }

  return context;
}

/**
 * Hook to check if user is authenticated
 * Returns true only when auth state is initialized and user exists
 */
export function useIsAuthenticated(): boolean {
  const { isAuthenticated, isLoading } = useAuth();
  return isAuthenticated && !isLoading;
}

/**
 * Hook to check if auth is still loading
 */
export function useAuthLoading(): boolean {
  const { isLoading } = useAuth();
  return isLoading;
}

/**
 * Hook to get current authenticated user
 * Throws error if not authenticated
 */
export function useCurrentUser(): User {
  const { user } = useAuth();

  if (!user) {
    throw new Error('User is not authenticated. Use useAuth() to check isAuthenticated first.');
  }

  return user;
}

/**
 * Hook to get current user with role information
 * Throws error if not authenticated
 */
export function useCurrentUserWithRole(): UserWithRole {
  const { userWithRole } = useAuth();

  if (!userWithRole) {
    throw new Error('User role information is not available. Make sure user is authenticated.');
  }

  return userWithRole;
}
