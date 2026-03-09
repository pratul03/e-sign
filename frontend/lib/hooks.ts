import { useEffect } from 'react';
import { useAuthStore, useOrganizationStore, useUIStore, useDocumentStore, useEnvelopeStore } from '@/lib/stores';
import { getCookie } from '@/lib/utils/cookies';

/**
 * Hook to initialize and manage app-wide state
 * Call this once in your root layout
 */
export function useAppInit() {
  const { setTheme } = useUIStore();
  const { fetchOrganizations } = useOrganizationStore();

  useEffect(() => {
    // Load theme preference
    const savedTheme = localStorage.getItem('theme') as any;
    if (savedTheme) {
      setTheme(savedTheme);
    }
  }, [setTheme]);

  // Note: Session restoration is now handled by AuthContextProvider
  // No need to call fetchCurrentUser here anymore

  // Restore sidebar state
  useEffect(() => {
    const savedSidebarState = localStorage.getItem('sidebarOpen');
    // Sidebar state restoration logic here if needed
  }, []);
}

/**
 * Hook to get current organization ID (required for all API calls)
 */
export function useCurrentOrganizationId() {
  const { currentOrganization } = useOrganizationStore();
  
  if (!currentOrganization) {
    throw new Error('No organization selected. Make sure to set a current organization.');
  }
  
  return currentOrganization.id;
}

/**
 * Hook to show toast notifications
 */
export function useToast() {
  const { addToast, removeToast } = useUIStore();

  return {
    success: (title: string, description?: string, duration?: number) =>
      addToast({ type: 'success', title, description, duration }),
    error: (title: string, description?: string, duration?: number) =>
      addToast({ type: 'error', title, description, duration }),
    warning: (title: string, description?: string, duration?: number) =>
      addToast({ type: 'warning', title, description, duration }),
    info: (title: string, description?: string, duration?: number) =>
      addToast({ type: 'info', title, description, duration }),
    remove: removeToast,
  };
}

/**
 * Hook to fetch and list documents
 */
export function useDocuments(page = 1, limit = 10) {
  const { documents, loading, error, fetchDocuments, currentPage, totalPages } = 
    useDocumentStore();
  const organizationId = useCurrentOrganizationId();

  useEffect(() => {
    fetchDocuments(organizationId, page, limit);
  }, [organizationId, page, limit, fetchDocuments]);

  return { documents, loading, error, currentPage, totalPages };
}

/**
 * Hook to fetch and list envelopes
 */
export function useEnvelopes(page = 1, limit = 10, statusFilter = '') {
  const { envelopes, loading, error, fetchEnvelopes, currentPage, totalPages, setStatusFilter } =
    useEnvelopeStore();
  const organizationId = useCurrentOrganizationId();

  useEffect(() => {
    setStatusFilter(statusFilter);
  }, [statusFilter, setStatusFilter]);

  useEffect(() => {
    fetchEnvelopes(organizationId, page, limit);
  }, [organizationId, page, limit, statusFilter, fetchEnvelopes]);

  return { envelopes, loading, error, currentPage, totalPages };
}

/**
 * Hook for authentication actions with error handling
 */
export function useAuth() {
  const {
    user,
    loading,
    error,
    isAuthenticated,
    login,
    signup,
    signupWithOrg,
    logout,
    fetchCurrentUser,
    clearError,
  } = useAuthStore();

  return {
    user,
    loading,
    error,
    isAuthenticated,
    login,
    signup,
    signupWithOrg,
    logout,
    fetchCurrentUser,
    clearError,
  };
}

