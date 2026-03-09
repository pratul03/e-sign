import { create } from 'zustand';
import { api } from '@/lib/api/client';
import { AxiosError } from 'axios';

export interface Document {
  id: string;
  name: string;
  fileName: string;
  mimeType: string;
  size: number;
  status: 'draft' | 'sent' | 'signed' | 'completed' | 'expired';
  organizationId: string;
  uploadedBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface DocumentVersion {
  id: string;
  documentId: string;
  versionNumber: number;
  fileName: string;
  createdAt: string;
}

export interface DocumentState {
  documents: Document[];
  selectedDocument: Document | null;
  documentVersions: DocumentVersion[];
  loading: boolean;
  error: string | null;
  currentPage: number;
  totalPages: number;
  sortBy: 'createdAt' | 'name' | 'status';
  
  // Actions
  fetchDocuments: (organizationId: string, page?: number, limit?: number) => Promise<void>;
  fetchDocumentById: (documentId: string, organizationId: string) => Promise<void>;
  fetchDocumentVersions: (documentId: string, organizationId: string) => Promise<void>;
  uploadDocument: (file: File, organizationId: string, metadata?: Record<string, any>) => Promise<Document>;
  deleteDocument: (documentId: string, organizationId: string) => Promise<void>;
  getSignedUrl: (documentId: string, organizationId: string) => Promise<string>;
  setSortBy: (sortBy: 'createdAt' | 'name' | 'status') => void;
  setSelectedDocument: (doc: Document | null) => void;
  clearError: () => void;
}

export const useDocumentStore = create<DocumentState>((set, get) => ({
  documents: [],
  selectedDocument: null,
  documentVersions: [],
  loading: false,
  error: null,
  currentPage: 1,
  totalPages: 1,
  sortBy: 'createdAt',

  fetchDocuments: async (organizationId: string, page = 1, limit = 10) => {
    set({ loading: true, error: null });
    try {
      const response = await api.get('/documents', {
        params: {
          organizationId,
          page,
          limit,
          sortBy: get().sortBy,
        },
      });
      
      const { data, pagination } = response.data;
      set({ 
        documents: data,
        currentPage: pagination.page,
        totalPages: pagination.pages,
        loading: false 
      });
    } catch (err) {
      const error = err as AxiosError<{ message: string }>;
      const errorMessage = error.response?.data?.message || 'Failed to fetch documents';
      set({ error: errorMessage, loading: false });
    }
  },

  fetchDocumentById: async (documentId: string, organizationId: string) => {
    set({ loading: true, error: null });
    try {
      const response = await api.get(`/documents/${documentId}`, {
        params: { organizationId },
      });
      
      const document = response.data;
      set({ selectedDocument: document, loading: false });
    } catch (err) {
      const error = err as AxiosError<{ message: string }>;
      const errorMessage = error.response?.data?.message || 'Failed to fetch document';
      set({ error: errorMessage, loading: false });
      throw err;
    }
  },

  fetchDocumentVersions: async (documentId: string, organizationId: string) => {
    set({ loading: true, error: null });
    try {
      const response = await api.get(`/documents/${documentId}/versions`, {
        params: { organizationId },
      });
      
      set({ documentVersions: response.data, loading: false });
    } catch (err) {
      const error = err as AxiosError<{ message: string }>;
      const errorMessage = error.response?.data?.message || 'Failed to fetch document versions';
      set({ error: errorMessage, loading: false });
    }
  },

  uploadDocument: async (file: File, organizationId: string, metadata?: Record<string, any>) => {
    set({ loading: true, error: null });
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('organizationId', organizationId);
      
      if (metadata) {
        formData.append('metadata', JSON.stringify(metadata));
      }

      const response = await api.post('/documents/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      
      const newDocument = response.data;
      const { documents } = get();
      set({ 
        documents: [newDocument, ...documents],
        loading: false 
      });
      
      return newDocument;
    } catch (err) {
      const error = err as AxiosError<{ message: string }>;
      const errorMessage = error.response?.data?.message || 'Failed to upload document';
      set({ error: errorMessage, loading: false });
      throw err;
    }
  },

  deleteDocument: async (documentId: string, organizationId: string) => {
    set({ loading: true, error: null });
    try {
      await api.delete(`/documents/${documentId}`, {
        params: { organizationId },
      });
      
      const { documents } = get();
      set({ 
        documents: documents.filter(doc => doc.id !== documentId),
        selectedDocument: null,
        loading: false 
      });
    } catch (err) {
      const error = err as AxiosError<{ message: string }>;
      const errorMessage = error.response?.data?.message || 'Failed to delete document';
      set({ error: errorMessage, loading: false });
      throw err;
    }
  },

  getSignedUrl: async (documentId: string, organizationId: string) => {
    try {
      const response = await api.get(`/documents/${documentId}/signed-url`, {
        params: { organizationId },
      });
      
      return response.data.signedUrl;
    } catch (err) {
      const error = err as AxiosError<{ message: string }>;
      const errorMessage = error.response?.data?.message || 'Failed to get signed URL';
      set({ error: errorMessage });
      throw err;
    }
  },

  setSortBy: (sortBy: 'createdAt' | 'name' | 'status') => {
    set({ sortBy, currentPage: 1 });
  },

  setSelectedDocument: (doc: Document | null) => set({ selectedDocument: doc }),
  clearError: () => set({ error: null }),
}));
