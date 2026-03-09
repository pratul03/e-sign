import { create } from 'zustand';
import { api } from '@/lib/api/client';
import { AxiosError } from 'axios';

export interface Organization {
  id: string;
  name: string;
  description?: string;
  logo?: string;
  website?: string;
  createdAt: string;
  updatedAt: string;
}

export interface OrganizationState {
  organizations: Organization[];
  currentOrganization: Organization | null;
  loading: boolean;
  error: string | null;
  
  // Actions
  fetchOrganizations: () => Promise<void>;
  setCurrentOrganization: (org: Organization) => void;
  createOrganization: (data: { name: string; description?: string }) => Promise<Organization>;
  clearError: () => void;
}

export const useOrganizationStore = create<OrganizationState>((set, get) => ({
  organizations: [],
  currentOrganization: null,
  loading: false,
  error: null,

  fetchOrganizations: async () => {
    set({ loading: true, error: null });
    try {
      const response = await api.get('/organizations');
      const organizations = response.data;
      
      // Auto-select first organization if none selected
      const currentOrganization =
        get().currentOrganization ||
        (organizations.length > 0 ? organizations[0] : null);
      
      set({ organizations, currentOrganization, loading: false });
    } catch (err) {
      const error = err as AxiosError<{ message: string }>;
      const errorMessage = error.response?.data?.message || 'Failed to fetch organizations';
      set({ error: errorMessage, loading: false });
    }
  },

  setCurrentOrganization: (org: Organization) => {
    set({ currentOrganization: org });
    // Store in localStorage for persistence
    if (typeof window !== 'undefined') {
      localStorage.setItem('currentOrganizationId', org.id);
    }
  },

  createOrganization: async (data: { name: string; description?: string }) => {
    set({ loading: true, error: null });
    try {
      const response = await api.post('/organizations', data);
      const newOrg = response.data;
      
      const { organizations } = get();
      set({ 
        organizations: [...organizations, newOrg],
        currentOrganization: newOrg,
        loading: false 
      });
      
      return newOrg;
    } catch (err) {
      const error = err as AxiosError<{ message: string }>;
      const errorMessage = error.response?.data?.message || 'Failed to create organization';
      set({ error: errorMessage, loading: false });
      throw err;
    }
  },

  clearError: () => set({ error: null }),
}));
