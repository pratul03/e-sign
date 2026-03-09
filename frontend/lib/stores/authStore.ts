import { create } from 'zustand';
import { api, apiClient } from '@/lib/api/client';
import { AxiosError } from 'axios';
import { UserRole, getRoutesByRole, getPermissionsByRole } from '@/lib/constants/roles';

export interface Organization {
  id: string;
  name: string;
  slug: string;
  description?: string;
  website?: string;
  email?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Membership {
  id: string;
  organizationId: string;
  userId: string;
  role: 'OWNER' | 'ADMIN' | 'MANAGER' | 'MEMBER';
  organization?: Organization;
  createdAt: string;
  updatedAt: string;
}

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  profilePicture?: string;
  isSuperAdmin: boolean;
  createdAt: string;
  updatedAt: string;
  lastLogin?: string;
}

export interface UserWithRole {
  user: User;
  role: UserRole;
  permissions: Record<string, boolean>;
  accessibleRoutes: Record<string, string>;
  currentOrganization?: Organization | null;
  memberships?: Membership[];
}

export interface AuthState {
  // User data
  user: User | null;
  userWithRole: UserWithRole | null;
  organizations: Organization[];
  currentOrganization: Organization | null;
  memberships: Membership[];

  // Auth state
  loading: boolean;
  error: string | null;
  isAuthenticated: boolean;

  // Actions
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
  fetchCurrentUser: () => Promise<void>;
  setCurrentOrganization: (organization: Organization | null) => void;
  setProfile: (user: User) => void;
  clearError: () => void;
  setLoading: (loading: boolean) => void;
}

/**
 * Determine user role based on their status
 */
function determineUserRole(user: User, memberships: Membership[]): UserRole {
  // Super admin has full access everywhere
  if (user.isSuperAdmin) {
    return UserRole.SUPER_ADMIN;
  }

  // Check memberships for org roles
  if (memberships && memberships.length > 0) {
    const highestRole = memberships[0]?.role;
    switch (highestRole) {
      case 'OWNER':
      case 'ADMIN':
        return UserRole.ORG_ADMIN;
      case 'MANAGER':
        return UserRole.ORG_MANAGER;
      case 'MEMBER':
        return UserRole.ORG_MEMBER;
      default:
        return UserRole.ORG_MEMBER;
    }
  }

  // No organization membership defaults to guest-like behavior
  return UserRole.GUEST;
}

const initialState: Omit<
  AuthState,
  'login' | 'signup' | 'signupWithOrg' | 'logout' | 'fetchCurrentUser' | 'setCurrentOrganization' | 'clearError' | 'setLoading'
> = {
  user: null,
  userWithRole: null,
  organizations: [],
  currentOrganization: null,
  memberships: [],
  loading: false,
  error: null,
  isAuthenticated: false,
};

export const useAuthStore = create<AuthState>((set) => ({
  ...initialState,

  login: async (email: string, password: string) => {
    set({ loading: true, error: null });
    try {
      const response = await api.post('/auth/sign-in', { email, password });
      // organizations from sign-in already includes `role` per org
      const { user, organizations = [], accessToken } = response.data;

      // Store the access token in the API client
      if (accessToken) {
        apiClient.setToken(accessToken);
      }

      // Convert organizations (which include role) into Membership shape
      const memberships: Membership[] = organizations.map((org: any) => ({
        id: `${user.id}-${org.id}`,
        organizationId: org.id,
        userId: user.id,
        role: org.role,
        organization: {
          id: org.id,
          name: org.name,
          slug: org.slug,
          createdAt: org.createdAt || new Date().toISOString(),
          updatedAt: org.updatedAt || new Date().toISOString(),
        },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }));

      // Determine user's role
      const role = determineUserRole(user, memberships);
      const permissions = getPermissionsByRole(role);
      const accessibleRoutes = getRoutesByRole(role);

      const currentOrg = memberships[0]?.organization || null;

      const userWithRole: UserWithRole = {
        user,
        role,
        permissions,
        accessibleRoutes,
        memberships,
        currentOrganization: currentOrg,
      };

      set({
        user,
        userWithRole,
        organizations: memberships.map((m) => m.organization!),
        currentOrganization: currentOrg,
        memberships,
        isAuthenticated: true,
        loading: false,
      });
    } catch (err) {
      const error = err as AxiosError<{ message: string }>;
      const errorMessage = error.response?.data?.message || 'Login failed';
      set({ error: errorMessage, loading: false });
      throw err;
    }
  },

  signup: async (email: string, password: string, firstName: string, lastName: string) => {
    set({ loading: true, error: null });
    try {
      const response = await api.post('/auth/sign-up', {
        email,
        password,
        firstName,
        lastName,
      });
      const { user, accessToken } = response.data;

      // Store the access token in the API client
      if (accessToken) {
        apiClient.setToken(accessToken);
      }

      // New user without organization
      const role = UserRole.GUEST;
      const permissions = getPermissionsByRole(role);
      const accessibleRoutes = getRoutesByRole(role);

      const userWithRole: UserWithRole = {
        user,
        role,
        permissions,
        accessibleRoutes,
        memberships: [],
      };

      set({
        user,
        userWithRole,
        organizations: [],
        memberships: [],
        isAuthenticated: true,
        loading: false,
      });
    } catch (err) {
      const error = err as AxiosError<{ message: string }>;
      const errorMessage = error.response?.data?.message || 'Signup failed';
      set({ error: errorMessage, loading: false });
      throw err;
    }
  },

  signupWithOrg: async (
    email: string,
    password: string,
    firstName: string,
    lastName: string,
    organizationName: string,
    description?: string,
    website?: string
  ) => {
    set({ loading: true, error: null });
    try {
      const response = await api.post('/auth/sign-up-with-org', {
        signUp: {
          email,
          password,
          firstName,
          lastName,
        },
        organization: {
          name: organizationName,
          description,
          website,
        },
      });
      const { user, organization, accessToken } = response.data;

      // Store the access token in the API client
      if (accessToken) {
        apiClient.setToken(accessToken);
      }

      // User created org, so they're an owner/admin
      const role = UserRole.ORG_ADMIN;
      const permissions = getPermissionsByRole(role);
      const accessibleRoutes = getRoutesByRole(role);

      const membership: Membership = {
        id: 'new',
        organizationId: organization.id,
        userId: user.id,
        role: 'OWNER',
        organization,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      const userWithRole: UserWithRole = {
        user,
        role,
        permissions,
        accessibleRoutes,
        currentOrganization: organization,
        memberships: [membership],
      };

      set({
        user,
        userWithRole,
        organizations: [organization],
        currentOrganization: organization,
        memberships: [membership],
        isAuthenticated: true,
        loading: false,
      });
    } catch (err) {
      const error = err as AxiosError<{ message: string }>;
      const errorMessage = error.response?.data?.message || 'Signup failed';
      set({ error: errorMessage, loading: false });
      throw err;
    }
  },

  logout: async () => {
    set({ loading: true, error: null });
    try {
      // Try to call logout endpoint, but don't fail if it returns 401
      try {
        await api.post('/auth/logout');
      } catch (err) {
        // Only log the error, don't throw - logout should always succeed on frontend
        const error = err as AxiosError;
        console.warn('Logout endpoint error (continuing anyway):', error.response?.status);
      }

      // Clear the token and cookies
      apiClient.clearAuth();

      set({
        user: null,
        userWithRole: null,
        organizations: [],
        currentOrganization: null,
        memberships: [],
        isAuthenticated: false,
        loading: false,
      });
    } catch (err) {
      const error = err as AxiosError<{ message: string }>;
      const errorMessage = error.response?.data?.message || 'Logout failed';
      set({ error: errorMessage, loading: false });
      throw err;
    }
  },

  /**
   * Fetch and restore current user from session
   * Attempts to verify that httpOnly cookies contain valid session
   */
  fetchCurrentUser: async () => {
    set({ loading: true, error: null });
    try {
      // Fetch current user data using httpOnly cookies (sent automatically by browser)
      const response = await api.get('/auth/me');
      const user = response.data;

      // GET /organizations returns membership records with organization included
      const orgsResponse = await api.get('/organizations');
      const membershipRecords: any[] = orgsResponse.data || [];

      // Normalize into Membership shape
      const memberships: Membership[] = membershipRecords.map((record: any) => ({
        id: record.id,
        organizationId: record.organizationId || record.organization?.id,
        userId: record.userId || user.id,
        role: record.role,
        organization: record.organization,
        createdAt: record.createdAt,
        updatedAt: record.updatedAt,
      }));

      const organizations: Organization[] = memberships
        .map((m) => m.organization)
        .filter((org): org is Organization => !!org);

      // Determine user's role
      const role = determineUserRole(user, memberships);
      const permissions = getPermissionsByRole(role);
      const accessibleRoutes = getRoutesByRole(role);
      const currentOrg = memberships[0]?.organization || organizations[0] || null;

      const userWithRole: UserWithRole = {
        user,
        role,
        permissions,
        accessibleRoutes,
        memberships,
        currentOrganization: currentOrg,
      };

      set({
        user,
        userWithRole,
        organizations,
        currentOrganization: currentOrg,
        memberships,
        isAuthenticated: true,
        loading: false,
      });
    } catch (err) {
      const error = err as AxiosError<{ message: string }>;
      const errorMessage = error.response?.data?.message || 'Failed to fetch user';
      set({
        error: errorMessage,
        user: null,
        userWithRole: null,
        isAuthenticated: false,
        loading: false,
      });
    }
  },

  /**
   * Set the current organization context
   */
  setCurrentOrganization: (organization: Organization | null) => {
    set((state) => {
      const newState: any = { currentOrganization: organization };
      
      // Keep userWithRole in sync if it exists
      if (state.userWithRole) {
        newState.userWithRole = {
          ...state.userWithRole,
          currentOrganization: organization,
        };
      }
      
      return newState;
    });
  },

  /**
   * Update user profile in auth store (for real-time UI sync)
   */
  setProfile: (updatedUser: User) => {
    set((state) => {
      const newState: any = { user: updatedUser };

      // Keep userWithRole in sync if it exists
      if (state.userWithRole) {
        newState.userWithRole = {
          ...state.userWithRole,
          user: updatedUser,
        };
      }

      return newState;
    });
  },

  clearError: () => set({ error: null }),
  setLoading: (loading: boolean) => set({ loading }),
}));
