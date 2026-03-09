/**
 * Example Integration Guide
 * 
 * This file demonstrates how to use the Zustand stores and hooks
 * for API integration with the backend.
 */

// ============================================================================
// 1. AUTHENTICATION EXAMPLE
// ============================================================================

import { useAuth } from '@/lib/hooks'

export function LoginExample() {
  const { login, error, loading } = useAuth()

  const handleLogin = async () => {
    try {
      await login('user@example.com', 'password123')
      // User is now authenticated
    } catch (err) {
      console.error('Login failed:', error)
    }
  }

  return <div>{/* UI here */}</div>
}

// ============================================================================
// 2. ORGANIZATION MANAGEMENT EXAMPLE
// ============================================================================

import { useOrganizationStore } from '@/lib/stores'

export function OrganizationExample() {
  const {
    organizations,
    currentOrganization,
    loading,
    error,
    fetchOrganizations,
    setCurrentOrganization,
    createOrganization,
  } = useOrganizationStore()

  const handleSelectOrg = async (orgId: string) => {
    const org = organizations.find((o) => o.id === orgId)
    if (org) setCurrentOrganization(org)
  }

  const handleCreateOrg = async () => {
    try {
      const newOrg = await createOrganization({
        name: 'My Company',
        description: 'Company description',
      })
      setCurrentOrganization(newOrg)
    } catch (err) {
      console.error('Failed to create org:', error)
    }
  }

  return <div>{/* UI here */}</div>
}

// ============================================================================
// 3. DOCUMENT MANAGEMENT EXAMPLE
// ============================================================================

import { useDocumentStore } from '@/lib/stores'
import { useCurrentOrganizationId } from '@/lib/hooks'

export function DocumentExample() {
  const {
    documents,
    loading,
    error,
    fetchDocuments,
    uploadDocument,
    deleteDocument,
    getSignedUrl,
  } = useDocumentStore()

  const organizationId = useCurrentOrganizationId()

  const handleUpload = async (file: File) => {
    try {
      const doc = await uploadDocument(file, organizationId, {
        category: 'contracts',
        tags: ['important'],
      })
      console.log('Document uploaded:', doc)
    } catch (err) {
      console.error('Upload failed:', error)
    }
  }

  const handleDownload = async (docId: string) => {
    try {
      const url = await getSignedUrl(docId, organizationId)
      // Download file from URL
      window.open(url, '_blank')
    } catch (err) {
      console.error('Download failed:', error)
    }
  }

  return <div>{/* UI here */}</div>
}

// ============================================================================
// 4. ENVELOPE (SIGNING WORKFLOW) EXAMPLE
// ============================================================================

import { useEnvelopeStore } from '@/lib/stores'

export function EnvelopeExample() {
  const {
    envelopes,
    loading,
    error,
    fetchEnvelopes,
    createEnvelope,
    addRecipient,
    sendEnvelope,
    signDocument,
    setStatusFilter,
  } = useEnvelopeStore()

  const organizationId = useCurrentOrganizationId()

  const handleCreateEnvelope = async () => {
    try {
      const envelope = await createEnvelope(
        {
          name: 'Contract Review',
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        },
        organizationId
      )
      return envelope.id
    } catch (err) {
      console.error('Failed to create envelope:', error)
    }
  }

  const handleAddRecipient = async (envelopeId: string) => {
    try {
      await addRecipient(
        envelopeId,
        {
          email: 'recipient@example.com',
          name: 'John Doe',
        },
        organizationId
      )
    } catch (err) {
      console.error('Failed to add recipient:', error)
    }
  }

  const handleSendEnvelope = async (envelopeId: string) => {
    try {
      await sendEnvelope(envelopeId, organizationId)
      console.log('Envelope sent')
    } catch (err) {
      console.error('Failed to send envelope:', error)
    }
  }

  const handleFilterByStatus = (status: string) => {
    setStatusFilter(status)
  }

  return <div>{/* UI here */}</div>
}

// ============================================================================
// 5. NOTIFICATIONS/TOAST EXAMPLE
// ============================================================================

import { useToast } from '@/lib/hooks'

export function NotificationExample() {
  const toast = useToast()

  const handleShowNotifications = () => {
    toast.success('Document uploaded successfully!')
    toast.error('Failed to send envelope')
    toast.warning('This action cannot be undone')
    toast.info('Envelope expires in 3 days')
  }

  return <div>{/* UI here */}</div>
}

// ============================================================================
// 6. COMPLETE WORKFLOW EXAMPLE
// ============================================================================

/**
 * This example shows a complete workflow:
 * 1. User logs in
 * 2. Organization is selected
 * 3. Document is uploaded
 * 4. Envelope (signing request) is created
 * 5. Recipients are added
 * 6. Envelope is sent
 */

export async function CompleteWorkflow() {
  const { login } = useAuth()
  const { setCurrentOrganization, organizations } = useOrganizationStore()
  const { uploadDocument } = useDocumentStore()
  const {
    createEnvelope,
    addRecipient,
    sendEnvelope,
  } = useEnvelopeStore()
  const toast = useToast()

  const organizationId = useCurrentOrganizationId()

  try {
    // Step 1: Login
    await login('user@example.com', 'password123')
    toast.success('Logged in successfully')

    // Step 2: Select organization
    if (organizations.length > 0) {
      setCurrentOrganization(organizations[0])
    }

    // Step 3: Upload document
    const file = new File(['content'], 'contract.pdf', { type: 'application/pdf' })
    const doc = await uploadDocument(file, organizationId)
    toast.success('Document uploaded')

    // Step 4: Create envelope
    const envelope = await createEnvelope(
      {
        name: 'Contract for Signature',
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      },
      organizationId
    )
    toast.info('Envelope created')

    // Step 5: Add recipients
    await addRecipient(
      envelope.id,
      {
        email: 'recipient@example.com',
        name: 'Jane Smith',
      },
      organizationId
    )
    toast.info('Recipient added')

    // Step 6: Send envelope
    await sendEnvelope(envelope.id, organizationId)
    toast.success('Envelope sent for signature!')

  } catch (err) {
    toast.error('Workflow failed')
    console.error(err)
  }
}

// ============================================================================
// 7. SETUP IN ROOT LAYOUT
// ============================================================================

/**
 * Add this to your root layout component (frontend/app/layout.tsx)
 * to initialize app-wide state and restore previous session
 */

import { useAppInit } from '@/lib/hooks'

// In your layout component:
// function RootLayout({ children }) {
//   useAppInit() // Call once to initialize everything
//   return <>{children}</>
// }

// ============================================================================
// 8. ENVIRONMENT VARIABLES
// ============================================================================

/**
 * Create a .env.local file in the frontend directory:
 * 
 * NEXT_PUBLIC_API_URL=http://localhost:3001/api/v1
 * 
 * For production:
 * NEXT_PUBLIC_API_URL=https://api.yourdomain.com/api/v1
 */

// ============================================================================
// 9. ERROR HANDLING
// ============================================================================

/**
 * All stores include error handling:
 * - Errors are stored in the error state
 * - API interceptors handle 401 (redirect to login)
 * - Each store has a clearError() method
 * - Use try-catch blocks for async operations
 */

export function ErrorHandlingExample() {
  const { documents, error, clearError, fetchDocuments } = useDocumentStore()
  const organizationId = useCurrentOrganizationId()

  const handleWithErrorHandling = async () => {
    clearError() // Clear previous errors

    try {
      await fetchDocuments(organizationId)
    } catch (err) {
      // Error is automatically stored in state
      console.error('Failed to fetch:', error)
    }
  }

  return <div>{/* Show error if exists */}</div>
}
