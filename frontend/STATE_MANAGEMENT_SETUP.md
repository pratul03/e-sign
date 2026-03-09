# State Management Setup Guide

## Overview
This document explains the state management system built with Zustand for the E-Sign application frontend.

## Installation

Dependencies have been installed:
- `zustand` - State management library
- `axios` - HTTP client for API requests

## File Structure

```
frontend/lib/
├── api/
│   └── client.ts           # Axios setup with auth interceptors
├── stores/
│   ├── authStore.ts        # Auth state (user, login, logout)
│   ├── organizationStore.ts # Organization state
│   ├── documentStore.ts    # Documents state
│   ├── envelopeStore.ts    # Envelopes (signing workflows) state
│   ├── uiStore.ts         # UI state (theme, notifications, sidebar)
│   └── index.ts           # Export all stores
├── hooks.ts               # Custom hooks for easier store usage
└── INTEGRATION_EXAMPLES.ts # Usage examples
```

## Core Concepts

### 1. API Client (`lib/api/client.ts`)

The API client is a singleton Axios instance that:
- Automatically includes the authorization token in request headers
- Handles 401 responses by attempting token refresh
- Redirects to login on auth failure
- Persists tokens in localStorage

**Usage:**
```typescript
import { api, apiClient } from '@/lib/api/client'

// Set token on login
apiClient.setAuthToken(token)

// Clear auth on logout
apiClient.clearAuth()
```

### 2. Zustand Stores

Each store manages a specific domain:

#### Auth Store (`authStore.ts`)
- Manages user authentication
- Actions: `login`, `signup`, `logout`, `fetchCurrentUser`
- State: `user`, `isAuthenticated`, `loading`, `error`

#### Organization Store (`organizationStore.ts`)
- Manages organizations
- Actions: `fetchOrganizations`, `setCurrentOrganization`, `createOrganization`
- State: `organizations`, `currentOrganization`, `loading`, `error`

#### Document Store (`documentStore.ts`)
- Manages documents
- Actions: `fetchDocuments`, `uploadDocument`, `deleteDocument`, `getSignedUrl`
- State: `documents`, `selectedDocument`, `loading`, `pagination`

#### Envelope Store (`envelopeStore.ts`)
- Manages signing workflows (envelopes)
- Actions: `createEnvelope`, `addRecipient`, `sendEnvelope`, `signDocument`
- State: `envelopes`, `selectedEnvelope`, `envelopeRecipients`

#### UI Store (`uiStore.ts`)
- Manages UI state
- Actions: `setTheme`, `toggleSidebar`, `addToast`, `removeToast`
- State: `theme`, `isSidebarOpen`, `toasts`, `isLoading`

### 3. Custom Hooks (`lib/hooks.ts`)

Convenient hooks for common tasks:

```typescript
// Initialize app on startup
useAppInit()

// Get current organization ID (required for API calls)
useCurrentOrganizationId()

// Show toast notifications
const toast = useToast()
toast.success('Success!')
toast.error('Error!')

// Fetch documents with loading state
const { documents, loading } = useDocuments()

// Fetch envelopes with filtering
const { envelopes, loading } = useEnvelopes(page, limit, statusFilter)

// Auth actions
const { user, login, logout } = useAuth()
```

## Setup Instructions

### 1. Environment Variables

Create `frontend/.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:3001/api/v1
```

For production, update the API URL to your deployed backend:

```env
NEXT_PUBLIC_API_URL=https://api.yourdomain.com/api/v1
```

### 2. Root Layout Setup

Update `frontend/app/layout.tsx` to initialize the app:

```typescript
'use client'

import { useAppInit } from '@/lib/hooks'

export default function RootLayout({ children }) {
  useAppInit() // Initialize all stores
  
  return (
    <html>
      <body>{children}</body>
    </html>
  )
}
```

### 3. Create Protected Routes

Create a middleware to ensure authentication:

```typescript
// middleware.ts
import { useAuthStore } from '@/lib/stores'

export function middleware(request: NextRequest) {
  const { isAuthenticated } = useAuthStore()
  
  if (!isAuthenticated && !request.nextUrl.pathname.startsWith('/login')) {
    return NextResponse.redirect(new URL('/login', request.url))
  }
}
```

## Usage Examples

### Authentication

```typescript
import { useAuth } from '@/lib/hooks'

function LoginForm() {
  const { login, error, loading } = useAuth()
  
  const handleLogin = async (email: string, password: string) => {
    try {
      await login(email, password)
      // User is authenticated, redirect to dashboard
    } catch (err) {
      console.error(error)
    }
  }
  
  return (
    // Your login form
  )
}
```

### Document Upload

```typescript
import { useDocumentStore, useToast } from '@/lib/hooks'

function DocumentUpload() {
  const { uploadDocument } = useDocumentStore()
  const { success, error } = useToast()
  const organizationId = useCurrentOrganizationId()
  
  const handleUpload = async (file: File) => {
    try {
      const doc = await uploadDocument(file, organizationId)
      success('Document uploaded successfully!')
    } catch (err) {
      error('Failed to upload document')
    }
  }
  
  return (
    // Your upload form
  )
}
```

### Create Signing Envelope

```typescript
import { useEnvelopeStore } from '@/lib/stores'
import { useToast } from '@/lib/hooks'

async function createSigningRequest() {
  const { createEnvelope, addRecipient, sendEnvelope } = useEnvelopeStore()
  const { success, error } = useToast()
  const organizationId = useCurrentOrganizationId()
  
  try {
    // 1. Create envelope
    const envelope = await createEnvelope(
      {
        name: 'Contract Review',
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      },
      organizationId
    )
    
    // 2. Add recipients
    await addRecipient(
      envelope.id,
      { email: 'recipient@example.com', name: 'John Doe' },
      organizationId
    )
    
    // 3. Send envelope
    await sendEnvelope(envelope.id, organizationId)
    
    success('Envelope sent for signature!')
  } catch (err) {
    error('Failed to create signing request')
  }
}
```

### Get Current User

```typescript
import { useAuth } from '@/lib/hooks'

function UserProfile() {
  const { user, isAuthenticated } = useAuth()
  
  if (!isAuthenticated) {
    return <div>Please log in</div>
  }
  
  return (
    <div>
      <h1>{user?.firstName} {user?.lastName}</h1>
      <p>{user?.email}</p>
    </div>
  )
}
```

## Error Handling

All stores automatically handle API errors:

```typescript
const { documents, error, clearError } = useDocumentStore()

// Error is automatically set on API failure
if (error) {
  console.error('API Error:', error)
}

// Clear error manually
clearError()
```

## Loading States

Every store includes a `loading` state:

```typescript
const { documents, loading } = useDocumentStore()

if (loading) {
  return <div>Loading...</div>
}

return <div>{/* Show documents */}</div>
```

## Accessing Organization ID

The `organizationId` is required for all API calls. Use the hook:

```typescript
import { useCurrentOrganizationId } from '@/lib/hooks'

function MyComponent() {
  const organizationId = useCurrentOrganizationId()
  
  // Use organizationId in API calls
  const { fetchDocuments } = useDocumentStore()
  await fetchDocuments(organizationId)
}
```

## API Endpoints Covered

### Authentication
- ✅ Sign up
- ✅ Login
- ✅ Logout
- ✅ Get current user

### Organizations
- ✅ List user organizations
- ✅ Get organization details
- ✅ Create organization
- ✅ Switch current organization

### Documents
- ✅ Upload documents
- ✅ List documents (with pagination)
- ✅ Get document details
- ✅ Get document versions
- ✅ Get signed download URL
- ✅ Delete documents

### Envelopes (Signing Workflows)
- ✅ Create envelope
- ✅ List envelopes (with status filtering)
- ✅ Get envelope details
- ✅ Add recipients
- ✅ Send envelope
- ✅ Sign documents
- ✅ Decline envelope

### TODO - Future APIs
- ⏳ Templates
- ⏳ Signatures
- ⏳ Memberships
- ⏳ Audit logs
- ⏳ Billing
- ⏳ Webhooks

## Best Practices

1. **Always use the hooks** - They provide convenient wrappers with error handling
2. **Check authentication** - Verify `isAuthenticated` before showing protected content
3. **Handle loading states** - Show spinners or skeleton screens while loading
4. **Display errors** - Use the toast system to show user-friendly error messages
5. **Clean up** - Call `clearError()` before attempting new operations
6. **Persist state** - Auth tokens and preferences are automatically persisted to localStorage

## Debugging

Enable debugging in browser console:

```typescript
// Get store state
import { useDocumentStore } from '@/lib/stores'
const store = useDocumentStore()
console.log(store.getState())
```

## Next Steps

1. ✅ Zustand and Axios installed
2. ✅ All stores and API client created
3. ✅ Custom hooks provided
4. ✅ Signup page integrated
5. ⏳ Integrate login page
6. ⏳ Create dashboard with document management
7. ⏳ Create envelope creation UI
8. ⏳ Create signing interface
9. ⏳ Add templates management
10. ⏳ Add team/memberships management
