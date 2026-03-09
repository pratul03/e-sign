import { create } from 'zustand';
import { api } from '@/lib/api/client';
import { AxiosError } from 'axios';

export interface Recipient {
  id: string;
  email: string;
  name: string;
  status: 'pending' | 'viewed' | 'signed' | 'declined';
  signedAt?: string;
  declinedAt?: string;
}

export interface Envelope {
  id: string;
  name: string;
  status: 'draft' | 'sent' | 'viewed' | 'signed' | 'completed' | 'declined' | 'expired';
  organizationId: string;
  templateId?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  expiresAt?: string;
  recipients?: Recipient[];
}

export interface EnvelopeWithDetails extends Envelope {
  documents: Array<{ id: string; name: string; status: string }>;
  signatures: Array<{ id: string; recipientId: string; signedAt: string }>;
}

export interface EnvelopeState {
  envelopes: Envelope[];
  selectedEnvelope: EnvelopeWithDetails | null;
  envelopeRecipients: Recipient[];
  loading: boolean;
  error: string | null;
  currentPage: number;
  totalPages: number;
  statusFilter: string;
  
  // Actions
  fetchEnvelopes: (organizationId: string, page?: number, limit?: number) => Promise<void>;
  fetchEnvelopeById: (envelopeId: string, organizationId: string) => Promise<void>;
  fetchEnvelopeRecipients: (envelopeId: string, organizationId: string) => Promise<void>;
  createEnvelope: (
    data: { name: string; templateId?: string; expiresAt?: string },
    organizationId: string
  ) => Promise<Envelope>;
  addRecipient: (
    envelopeId: string,
    data: { email: string; name: string },
    organizationId: string
  ) => Promise<Recipient>;
  sendEnvelope: (envelopeId: string, organizationId: string) => Promise<void>;
  signDocument: (envelopeId: string, data: any, organizationId: string) => Promise<void>;
  declineEnvelope: (envelopeId: string, organizationId: string) => Promise<void>;
  setStatusFilter: (status: string) => void;
  setSelectedEnvelope: (envelope: EnvelopeWithDetails | null) => void;
  clearError: () => void;
}

export const useEnvelopeStore = create<EnvelopeState>((set, get) => ({
  envelopes: [],
  selectedEnvelope: null,
  envelopeRecipients: [],
  loading: false,
  error: null,
  currentPage: 1,
  totalPages: 1,
  statusFilter: '',

  fetchEnvelopes: async (organizationId: string, page = 1, limit = 10) => {
    set({ loading: true, error: null });
    try {
      const response = await api.get('/envelopes', {
        params: {
          organizationId,
          page,
          limit,
          status: get().statusFilter || undefined,
        },
      });
      
      const { data, pagination } = response.data;
      set({ 
        envelopes: data,
        currentPage: pagination.page,
        totalPages: pagination.pages,
        loading: false 
      });
    } catch (err) {
      const error = err as AxiosError<{ message: string }>;
      const errorMessage = error.response?.data?.message || 'Failed to fetch envelopes';
      set({ error: errorMessage, loading: false });
    }
  },

  fetchEnvelopeById: async (envelopeId: string, organizationId: string) => {
    set({ loading: true, error: null });
    try {
      const response = await api.get(`/envelopes/${envelopeId}`, {
        params: { organizationId },
      });
      
      set({ selectedEnvelope: response.data, loading: false });
    } catch (err) {
      const error = err as AxiosError<{ message: string }>;
      const errorMessage = error.response?.data?.message || 'Failed to fetch envelope';
      set({ error: errorMessage, loading: false });
      throw err;
    }
  },

  fetchEnvelopeRecipients: async (envelopeId: string, organizationId: string) => {
    set({ loading: true, error: null });
    try {
      const response = await api.get(`/envelopes/${envelopeId}/recipients`, {
        params: { organizationId },
      });
      
      set({ envelopeRecipients: response.data, loading: false });
    } catch (err) {
      const error = err as AxiosError<{ message: string }>;
      const errorMessage = error.response?.data?.message || 'Failed to fetch recipients';
      set({ error: errorMessage, loading: false });
    }
  },

  createEnvelope: async (
    data: { name: string; templateId?: string; expiresAt?: string },
    organizationId: string
  ) => {
    set({ loading: true, error: null });
    try {
      const response = await api.post('/envelopes', {
        ...data,
        organizationId,
      });
      
      const newEnvelope = response.data;
      const { envelopes } = get();
      set({ 
        envelopes: [newEnvelope, ...envelopes],
        loading: false 
      });
      
      return newEnvelope;
    } catch (err) {
      const error = err as AxiosError<{ message: string }>;
      const errorMessage = error.response?.data?.message || 'Failed to create envelope';
      set({ error: errorMessage, loading: false });
      throw err;
    }
  },

  addRecipient: async (
    envelopeId: string,
    data: { email: string; name: string },
    organizationId: string
  ) => {
    set({ loading: true, error: null });
    try {
      const response = await api.post(`/envelopes/${envelopeId}/recipients`, {
        ...data,
        organizationId,
      });
      
      const newRecipient = response.data;
      const { envelopeRecipients } = get();
      set({ 
        envelopeRecipients: [...envelopeRecipients, newRecipient],
        loading: false 
      });
      
      return newRecipient;
    } catch (err) {
      const error = err as AxiosError<{ message: string }>;
      const errorMessage = error.response?.data?.message || 'Failed to add recipient';
      set({ error: errorMessage, loading: false });
      throw err;
    }
  },

  sendEnvelope: async (envelopeId: string, organizationId: string) => {
    set({ loading: true, error: null });
    try {
      const response = await api.post(`/envelopes/${envelopeId}/send`, {
        organizationId,
      });
      
      const updatedEnvelope = response.data;
      const { envelopes } = get();
      
      set({ 
        envelopes: envelopes.map(env => env.id === envelopeId ? updatedEnvelope : env),
        selectedEnvelope: updatedEnvelope,
        loading: false 
      });
    } catch (err) {
      const error = err as AxiosError<{ message: string }>;
      const errorMessage = error.response?.data?.message || 'Failed to send envelope';
      set({ error: errorMessage, loading: false });
      throw err;
    }
  },

  signDocument: async (envelopeId: string, data: any, organizationId: string) => {
    set({ loading: true, error: null });
    try {
      const response = await api.post(`/envelopes/${envelopeId}/sign`, {
        ...data,
        organizationId,
      });
      
      const updatedEnvelope = response.data;
      set({ 
        selectedEnvelope: updatedEnvelope,
        loading: false 
      });
    } catch (err) {
      const error = err as AxiosError<{ message: string }>;
      const errorMessage = error.response?.data?.message || 'Failed to sign document';
      set({ error: errorMessage, loading: false });
      throw err;
    }
  },

  declineEnvelope: async (envelopeId: string, organizationId: string) => {
    set({ loading: true, error: null });
    try {
      const response = await api.post(`/envelopes/${envelopeId}/decline`, {
        organizationId,
      });
      
      const updatedEnvelope = response.data;
      const { envelopes } = get();
      
      set({ 
        envelopes: envelopes.map(env => env.id === envelopeId ? updatedEnvelope : env),
        selectedEnvelope: null,
        loading: false 
      });
    } catch (err) {
      const error = err as AxiosError<{ message: string }>;
      const errorMessage = error.response?.data?.message || 'Failed to decline envelope';
      set({ error: errorMessage, loading: false });
      throw err;
    }
  },

  setStatusFilter: (status: string) => {
    set({ statusFilter: status, currentPage: 1 });
  },

  setSelectedEnvelope: (envelope: EnvelopeWithDetails | null) => set({ selectedEnvelope: envelope }),
  clearError: () => set({ error: null }),
}));
