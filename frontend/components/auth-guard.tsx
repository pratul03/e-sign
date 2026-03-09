'use client';

import React, { ReactNode, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth, useIsAuthenticated } from '@/components/auth-context-provider';

/**
 * AuthGuard Component
 * Prevents authenticated users from accessing public auth pages (login, signup)
 * Redirects already-logged-in users to dashboard
 * 
 * Usage:
 * <AuthGuard>
 *   <LoginPage />
 * </AuthGuard>
 */
export function AuthGuard({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { isLoading } = useAuth();
  const isAuthenticated = useIsAuthenticated();

  useEffect(() => {
    // Don't redirect while auth is loading
    if (isLoading) {
      return;
    }

    // Redirect authenticated users away from auth pages
    if (isAuthenticated) {
      router.push('/dashboard');
    }
  }, [isAuthenticated, isLoading, router]);

  // Show nothing while loading
  if (isLoading) {
    return <div className="flex items-center justify-center min-h-screen">Loading...</div>;
  }

  // Show children only if not authenticated
  if (!isAuthenticated) {
    return children;
  }

  // Authenticated users will be redirected
  return <div className="flex items-center justify-center min-h-screen">Redirecting...</div>;
}
