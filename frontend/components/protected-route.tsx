/**
 * ProtectedRoute Component
 * Wraps components and redirects to login if user is not authenticated
 * or doesn't have required permissions/roles
 */

'use client';

import { ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useAuth, useIsAuthenticated } from '@/components/auth-context-provider';
import { UserRole, hasPermission } from '@/lib/constants/roles';

interface ProtectedRouteProps {
  children: ReactNode;
  requiredRole?: UserRole;
  requiredPermission?: string;
  fallback?: ReactNode;
}

export function ProtectedRoute({
  children,
  requiredRole,
  requiredPermission,
  fallback,
}: ProtectedRouteProps) {
  const router = useRouter();
  const { user, userWithRole, isLoading, isAuthenticated } = useAuth();
  const isAuthenticatedAndReady = useIsAuthenticated();

  useEffect(() => {
    // Wait for auth state to load
    if (isLoading) {
      return;
    }

    // Check if user is authenticated
    if (!isAuthenticated || !user) {
      router.push('/login');
      return;
    }

    // Check required role
    if (requiredRole && userWithRole?.role !== requiredRole) {
      // Check if user has higher role (more privileges)
      const roleHierarchy: Record<UserRole, number> = {
        [UserRole.SUPER_ADMIN]: 5,
        [UserRole.ORG_ADMIN]: 4,
        [UserRole.ORG_MANAGER]: 3,
        [UserRole.ORG_MEMBER]: 2,
        [UserRole.GUEST]: 1,
      };

      if (
        !userWithRole ||
        roleHierarchy[userWithRole.role] < roleHierarchy[requiredRole]
      ) {
        router.push('/dashboard');
        return;
      }
    }

    // Check required permission
    if (
      requiredPermission &&
      userWithRole &&
      !hasPermission(userWithRole.role, requiredPermission)
    ) {
      router.push('/dashboard');
      return;
    }
  }, [user, isAuthenticated, isLoading, requiredRole, requiredPermission, router, userWithRole]);

  // Show loading state
  if (isLoading) {
    return fallback || <div className="flex items-center justify-center min-h-screen">Loading...</div>;
  }

  // Show children if authenticated and authorized
  if (isAuthenticatedAndReady && user) {
    return children;
  }

  // Not authenticated - show fallback or redirect
  return fallback || <div className="flex items-center justify-center min-h-screen">Redirecting...</div>;
}

