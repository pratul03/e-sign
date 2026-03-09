# State Management & Backend Integration - Quick Start

## ✅ What's Been Done

### 1. **Dependencies Installed**
- ✅ `zustand` - Lightweight state management library
- ✅ `axios` - HTTP client with interceptors

### 2. **API Client Created** (`lib/api/client.ts`)
- Axios instance with automatic authentication
- Token refresh on 401 responses
- Auto-redirect to login on auth failure
- localStorage-based token persistence

### 3. **State Management Stores Created** (`lib/stores/`)
- **authStore.ts** - User authentication (login, signup, logout)
- **organizationStore.ts** - Organization management
- **documentStore.ts** - Document upload, list, delete
- **envelopeStore.ts** - Signing workflows
- **uiStore.ts** - Themes, notifications, sidebar state

### 4. **Custom Hooks** (`lib/hooks.ts`)
- `useAppInit()` - Initialize app on startup
- `useAuth()` - Use authentication functions
- `useCurrentOrganizationId()` - Get org ID for API calls
- `useToast()` - Show notifications
- `useDocuments()` - Fetch and manage documents
- `useEnvelopes()` - Fetch and manage envelopes

### 5. **Integration**
- ✅ App initializer component created
- ✅ Root layout updated with app init
- ✅ Signup page integrated with auth store
- ✅ Environment variables configured

### 6. **Documentation**
- ✅ STATE_MANAGEMENT_SETUP.md - Complete guide
- ✅ INTEGRATION_EXAMPLES.ts - Code examples
- ✅ .env.local - Environment setup

## 🚀 Quick Start

### Step 1: Configure Environment
The `.env.local` file is already created. Make sure your backend is running:

```bash
# Backend should be running on:
NEXT_PUBLIC_API_URL=http://localhost:3001/api/v1
```

### Step 2: Test the Setup

Run the frontend:

```bash
cd frontend
pnpm dev
```

Navigate to: `http://localhost:3000/signup`

Try signing up - it should now connect to your backend API!

### Step 3: Use State Management in Components

#### Example 1: Fetch Documents
```typescript
'use client'

import { useDocuments } from '@/lib/hooks'

export function DocumentList() {
  const { documents, loading, error } = useDocuments()
  
  if (loading) return <p>Loading...</p>
  if (error) return <p>Error: {error}</p>
  
  return (
    <ul>
      {documents.map(doc => (
        <li key={doc.id}>{doc.name}</li>
      ))}
    </ul>
  )
}
```

#### Example 2: Upload Document
```typescript
'use client'

import { useDocumentStore } from '@/lib/stores'
import { useToast, useCurrentOrganizationId } from '@/lib/hooks'

export function DocumentUpload() {
  const { uploadDocument } = useDocumentStore()
  const organizationId = useCurrentOrganizationId()
  const toast = useToast()
  
  const handleUpload = async (file: File) => {
    try {
      const doc = await uploadDocument(file, organizationId)
      toast.success('Document uploaded!')
    } catch (err) {
      toast.error('Upload failed')
    }
  }
  
  return (
    <input 
      type="file" 
      onChange={e => handleUpload(e.target.files?.[0]!)}
    />
  )
}
```

#### Example 3: Create Signing Envelope
```typescript
'use client'

import { useEnvelopeStore } from '@/lib/stores'
import { useToast, useCurrentOrganizationId } from '@/lib/hooks'

export function CreateEnvelope() {
  const { createEnvelope, addRecipient, sendEnvelope } = useEnvelopeStore()
  const organizationId = useCurrentOrganizationId()
  const toast = useToast()
  
  const handleSendForSigning = async () => {
    try {
      // 1. Create envelope
      const envelope = await createEnvelope(
        { name: 'Contract for Review' },
        organizationId
      )
      
      // 2. Add recipient
      await addRecipient(
        envelope.id,
        { email: 'john@example.com', name: 'John Doe' },
        organizationId
      )
      
      // 3. Send
      await sendEnvelope(envelope.id, organizationId)
      
      toast.success('Envelope sent for signature!')
    } catch (err) {
      toast.error('Failed to send envelope')
    }
  }
  
  return <button onClick={handleSendForSigning}>Send for Signing</button>
}
```

## 📁 Project Structure

```
frontend/
├── lib/
│   ├── api/
│   │   └── client.ts           # Axios setup
│   ├── stores/
│   │   ├── authStore.ts        # Auth state
│   │   ├── organizationStore.ts
│   │   ├── documentStore.ts
│   │   ├── envelopeStore.ts
│   │   ├── uiStore.ts
│   │   └── index.ts
│   ├── hooks.ts                # Custom hooks
│   └── INTEGRATION_EXAMPLES.ts # Examples
├── components/
│   └── app-initializer.tsx     # Initialize stores
├── app/
│   ├── layout.tsx              # Updated with app init
│   ├── signup/page.tsx         # Integrated with auth
│   ├── login/page.tsx          # TODO: Integrate
│   └── dashboard/              # TODO: Integrate docs/envelopes
├── .env.local                  # API URL config
└── STATE_MANAGEMENT_SETUP.md   # Full documentation
```

## 🔗 API Integration Status

### ✅ Implemented
- [x] Authentication (login, signup, logout, get current user)
- [x] Organizations (list, create, select)
- [x] Documents (upload, list, delete, get signed URL)
- [x] Envelopes (create, add recipients, send, sign, decline)

### ⏳ To Implement
- [ ] Login page
- [ ] Dashboard document management UI
- [ ] Envelope creation UI
- [ ] Signing interface
- [ ] Templates management
- [ ] Team/memberships management
- [ ] Billing management
- [ ] Audit logs
- [ ] Webhooks

## 🧪 Testing

### Manual Testing Steps:

1. **Test Signup:**
   - Go to `http://localhost:3000/signup`
   - Fill in form and click "Create Account"
   - Should redirect to dashboard if successful

2. **Test Login:**
   - Implement login page (see INTEGRATION_EXAMPLES.ts)
   - Test login flow

3. **Test API Errors:**
   - Try with invalid credentials
   - Should show user-friendly error messages

4. **Test State Persistence:**
   - Login
   - Refresh page
   - Should stay logged in (token in localStorage)

## 📊 Store Structure Reference

Each store follows this pattern:

```typescript
export interface StoreState {
  // Data
  data: DataType[]
  loading: boolean
  error: string | null
  
  // Actions
  fetchData: () => Promise<void>
  createData: (payload) => Promise<DataType>
  updateData: (id, payload) => Promise<void>
  deleteData: (id) => Promise<void>
  clearError: () => void
}
```

## 🔐 Security Features

1. **Automatic Token Management**
   - Tokens stored in localStorage
   - Automatically added to all request headers

2. **Token Refresh**
   - 401 responses trigger token refresh
   - Auto-logout on refresh failure

3. **CORS & Credentials**
   - withCredentials: true for cookies
   - Proper headers for all requests

4. **Error Handling**
   - API errors are stored in state
   - User-friendly error messages
   - Automatic redirect to login on 401

## 🚨 Common Issues & Solutions

### Issue: "No organization selected"
**Solution:** Make sure to call `fetchOrganizations()` and `setCurrentOrganization()` after login

### Issue: API returns 401
**Solution:** Check if token is being set with `apiClient.setAuthToken(token)`

### Issue: CORS errors
**Solution:** Make sure backend is running and CORS is enabled on backend

### Issue: Blank page after login
**Solution:** Check browser console for errors, verify API URL in `.env.local`

## 🎯 Next Steps

1. **Integrate Login Page**
   - Copy pattern from signup page
   - Use same auth store functions

2. **Create Dashboard**
   - Document management UI
   - Envelope management UI
   - Use hooks for data fetching

3. **Build Signing UI**
   - Create signing form component
   - Integrate with envelopeStore

4. **Add Template Management**
   - Create template stores
   - Integrate with document creation

## 📚 Full Documentation

See [STATE_MANAGEMENT_SETUP.md](./STATE_MANAGEMENT_SETUP.md) for complete guide with:
- Detailed API client explanation
- Store architecture
- All available actions
- Error handling patterns
- Best practices
- Production deployment notes

See [INTEGRATION_EXAMPLES.ts](./INTEGRATION_EXAMPLES.ts) for:
- Real code examples
- Complete workflow examples
- Hook usage patterns
- Error handling examples

## ✅ Checklist

- [x] Zustand installed
- [x] Axios installed
- [x] API client created with auth interceptors
- [x] All stores created (auth, org, doc, envelope, ui)
- [x] Custom hooks created
- [x] App initializer created
- [x] Root layout updated
- [x] Signup page integrated
- [x] Environment variables set
- [x] Documentation complete
- [ ] Login page integrated
- [ ] Dashboard created
- [ ] Envelope UI created
- [ ] Signing UI created

## 💬 Questions?

Check the documentation or code examples included in:
- `STATE_MANAGEMENT_SETUP.md` - Complete API reference
- `INTEGRATION_EXAMPLES.ts` - Working code examples
- Store files in `lib/stores/` - Implementation details
