# Next Steps: Complete Backend Integration

Now that state management is set up, here's how to integrate the rest of your application with the backend APIs.

## 1. LOGIN PAGE (Priority: HIGH)

Currently the signup page is integrated. Login page needs the same treatment.

**File:** `frontend/app/login/page.tsx`

**Steps:**
```typescript
'use client'

import { useRouter } from 'next/navigation'
import { useAuth } from '@/lib/hooks'
import { useState, useEffect } from 'react'

export default function LoginPage() {
  const router = useRouter()
  const { login, isAuthenticated, error } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    if (isAuthenticated) {
      router.push('/dashboard')
    }
  }, [isAuthenticated, router])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    try {
      await login(email, password)
      router.push('/dashboard')
    } catch (err) {
      // Error is already in state
    } finally {
      setIsLoading(false)
    }
  }

  return (
    // Copy layout from signup page, but simpler form
    // Show email + password fields
    // Show error if exists
    // Show loading state
  )
}
```

## 2. DASHBOARD LAYOUT (Priority: HIGH)

The dashboard needs to fetch and display user data, organizations, and provide navigation.

**File:** `frontend/app/dashboard/layout.tsx`

**Components needed:**
- Sidebar with user profile
- Navigation menu
- Breadcrumbs
- Organization selector

**Code:**
```typescript
'use client'

import { useAuth, useCurrentOrganizationId } from '@/lib/hooks'
import { useOrganizationStore } from '@/lib/stores'

export default function DashboardLayout({ children }) {
  const { user, isAuthenticated } = useAuth()
  const { organizations, currentOrganization, setCurrentOrganization } = useOrganizationStore()

  if (!isAuthenticated) {
    return <div>Redirecting to login...</div>
  }

  return (
    <div className="flex h-screen">
      <Sidebar user={user} orgs={organizations} currentOrg={currentOrganization} />
      <main className="flex-1">
        {children}
      </main>
    </div>
  )
}
```

## 3. DOCUMENTS PAGE (Priority: HIGH)

Display list of documents with upload functionality.

**File:** `frontend/app/dashboard/documents/page.tsx`

**Features needed:**
- Document list with pagination
- Upload button
- Delete button
- Filter by status
- Sorting

**Code:**
```typescript
'use client'

import { useDocuments } from '@/lib/hooks'
import { useDocumentStore } from '@/lib/stores'
import { useState } from 'react'

export default function DocumentsPage() {
  const { documents, loading, error, currentPage, totalPages } = useDocuments()
  const { uploadDocument, deleteDocument } = useDocumentStore()
  const [page, setPage] = useState(1)

  const handleUpload = async (file: File) => {
    try {
      const doc = await uploadDocument(file, organizationId)
      // Refresh list
    } catch (err) {
      // Show error
    }
  }

  return (
    <div>
      <h1>My Documents</h1>
      <UploadButton onUpload={handleUpload} />
      <DocumentTable documents={documents} onDelete={deleteDocument} />
      <Pagination current={currentPage} total={totalPages} onChange={setPage} />
    </div>
  )
}
```

## 4. ENVELOPES PAGE (Priority: HIGH)

Display signing workflows/envelopes.

**File:** `frontend/app/dashboard/envelopes/page.tsx` (new)

**Features:**
- List envelopes with status badges
- Create envelope button
- Filter by status
- View envelope details
- See recipient signatures

## 5. PROTECTION: MIDDLEWARE (Priority: MEDIUM)

Protect dashboard routes from unauthenticated users.

**File:** `frontend/middleware.ts` (new)

```typescript
import { NextRequest, NextResponse } from 'next/server'

const protectedRoutes = ['/dashboard']

export function middleware(request: NextRequest) {
  const token = request.cookies.get('auth-token')?.value
  const isProtectedRoute = protectedRoutes.some(route => 
    request.nextUrl.pathname.startsWith(route)
  )

  if (isProtectedRoute && !token) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!_next|public).*)']
}
```

Note: This uses cookies. For localStorage-based auth, use client-side protection instead.

## 6. LOADING SKELETONS & ERROR STATES (Priority: MEDIUM)

Improve UX by showing skeleton screens and error boundaries.

**File:** `frontend/components/document-skeleton.tsx` (new)

```typescript
export function DocumentSkeleton() {
  return (
    <div className="space-y-2 animate-pulse">
      <div className="h-12 bg-gray-200 rounded" />
      <div className="h-12 bg-gray-200 rounded" />
      <div className="h-12 bg-gray-200 rounded" />
    </div>
  )
}
```

## 7. TEMPLATES MANAGEMENT (Priority: MEDIUM)

Add support for document templates.

**File:** `frontend/lib/stores/templateStore.ts` (new)

```typescript
import { create } from 'zustand'

export interface DocumentTemplate {
  id: string
  name: string
  description?: string
  fields: TemplateField[]
  organizationId: string
}

export interface TemplateField {
  id: string
  name: string
  type: 'text' | 'signature' | 'date' | 'checkbox'
  required: boolean
  position: { x: number; y: number }
}

// Create store following the same pattern as documentStore.ts
```

## 8. TEAM MANAGEMENT (Priority: LOW)

Add the ability to manage team members.

**File:** `frontend/lib/stores/membershipStore.ts` (new)

**Features:**
- Invite team members
- List team members
- Update roles
- Remove members

## 9. ENVELOPE CREATION WIZARD (Priority: MEDIUM)

Create a multi-step wizard for creating signing envelopes.

**File:** `frontend/components/envelope-wizard.tsx` (new)

**Steps:**
1. Select document(s)
2. Add recipients
3. Set expiration
4. Review and send

## 10. SIGNING INTERFACE (Priority: HIGH)

Create the actual signing page where recipients sign documents.

**File:** `frontend/app/sign/[envelopeId]/page.tsx` (new)

**Features:**
- Display document
- Signature capture (mouse, touch, or typed)
- Sign and submit
- Decline option

## Implementation Order (Recommended)

1. ✅ **Week 1** - State management & Signup (DONE)
2. **Week 1** - Login page + Dashboard layout
3. **Week 1** - Documents page with upload
4. **Week 2** - Envelopes list
5. **Week 2** - Envelope creation wizard
6. **Week 2** - Signing interface
7. **Week 3** - Templates management
8. **Week 3** - Team management
9. **Week 3** - Polish & testing

## Common Patterns to Follow

### Fetching Data
```typescript
const { data, loading, error, fetchData } = useStore()

useEffect(() => {
  fetchData(organizationId)
}, [organizationId])

if (loading) return <Skeleton />
if (error) return <ErrorState message={error} />
return <DataTable data={data} />
```

### Handling Mutations
```typescript
const { createData } = useStore()
const toast = useToast()

const handleCreate = async (formData) => {
  try {
    await createData(formData, organizationId)
    toast.success('Created successfully!')
    // Refresh list if needed
  } catch (err) {
    toast.error('Failed to create')
  }
}
```

### Organization ID
```typescript
import { useCurrentOrganizationId } from '@/lib/hooks'

const organizationId = useCurrentOrganizationId()
```

## Files Needed

Create these new files in the following order:

1. `frontend/app/login/page.tsx` - Login page
2. `frontend/app/dashboard/page.tsx` - Dashboard home
3. `frontend/app/dashboard/documents/page.tsx` - Documents management
4. `frontend/app/dashboard/envelopes/page.tsx` - Envelopes list (new folder)
5. `frontend/app/sign/[envelopeId]/page.tsx` - Signing interface
6. `frontend/components/envelope-wizard.tsx` - Envelope creation
7. `frontend/middleware.ts` - Route protection
8. `frontend/lib/stores/templateStore.ts` - Templates state
9. `frontend/lib/stores/membershipStore.ts` - Team state

## API Endpoints Not Yet Used

These are available for use:

```typescript
// Templates
POST   /api/v1/templates
GET    /api/v1/templates
GET    /api/v1/templates/:id
POST   /api/v1/templates/:id/fields
GET    /api/v1/templates/:id/fields
DELETE /api/v1/templates/:id

// Memberships (Team)
POST   /api/v1/memberships/invite
GET    /api/v1/memberships
GET    /api/v1/memberships/:id
PUT    /api/v1/memberships/:id
DELETE /api/v1/memberships/:id

// Signatures
GET    /api/v1/signatures
GET    /api/v1/signatures/:id

// Audit Logs
GET    /api/v1/audit
GET    /api/v1/audit/:id

// Billing
GET    /api/v1/billing/subscription
POST   /api/v1/billing/subscription
PUT    /api/v1/billing/subscription/plan
POST   /api/v1/billing/subscription/cancel
GET    /api/v1/billing/payments

// Webhooks
POST   /api/v1/webhooks
GET    /api/v1/webhooks
GET    /api/v1/webhooks/:id
PUT    /api/v1/webhooks/:id
DELETE /api/v1/webhooks/:id
GET    /api/v1/webhooks/:id/logs
```

## Testing Checklist

Before moving to next component:
- [ ] Component builds without errors
- [ ] Shows loading state correctly
- [ ] Handles and displays errors
- [ ] Fetches data from API
- [ ] Can perform mutations (create/update/delete)
- [ ] Shows success/error toasts
- [ ] Works on mobile
- [ ] Accessible (keyboard nav, screen readers)

## Resources

- [Zustand Docs](https://github.com/pmndrs/zustand)
- [Axios Docs](https://axios-http.com/)
- [Next.js App Router](https://nextjs.org/docs/app)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)

## Questions?

See existing documentation:
- `STATE_MANAGEMENT_SETUP.md` - Complete reference
- `INTEGRATION_EXAMPLES.ts` - Code examples
- Store files in `lib/stores/` - Implementation details
