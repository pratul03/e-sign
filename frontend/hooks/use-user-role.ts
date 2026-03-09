/**
 * useUserRole Hook
 * Provides easy access to user role, permissions, and accessible routes
 */

'use client';

import { useAuthStore } from '@/lib/stores/authStore';
import { UserRole, hasPermission, hasHigherOrEqualRole, canAccessRoute } from '@/lib/constants/roles';

export function useUserRole() {
  const { userWithRole, user } = useAuthStore();

  return {
    // User data
    user,
    role: userWithRole?.role || UserRole.GUEST,
    permissions: userWithRole?.permissions || {},
    accessibleRoutes: userWithRole?.accessibleRoutes || {},
    currentOrganization: userWithRole?.currentOrganization || null,
    memberships: userWithRole?.memberships || [],

    // Permission checks
    hasPermission: (permission: string) =>
      hasPermission(userWithRole?.role || UserRole.GUEST, permission),

    // Role checks
    isSuperAdmin: userWithRole?.role === UserRole.SUPER_ADMIN,
    isOrgAdmin: userWithRole?.role === UserRole.ORG_ADMIN,
    isOrgManager: userWithRole?.role === UserRole.ORG_MANAGER,
    isOrgMember: userWithRole?.role === UserRole.ORG_MEMBER,
    isGuest: userWithRole?.role === UserRole.GUEST,

    // Role hierarchy checks
    hasHigherOrEqualRole: (requiredRole: UserRole) =>
      hasHigherOrEqualRole(userWithRole?.role || UserRole.GUEST, requiredRole),

    // Route access checks
    canAccessRoute: (route: string) =>
      canAccessRoute(userWithRole?.role || UserRole.GUEST, route),
  };
}

export function usePermission() {
  const { permissions, role } = useUserRole();

  return {
    permissions,
    role,
    can: (permission: string) => hasPermission(role, permission),
    cannot: (permission: string) => !hasPermission(role, permission),
  };
}
