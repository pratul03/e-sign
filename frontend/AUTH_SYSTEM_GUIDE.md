# Authentication & Authorization System

## Overview

This document explains the new cookie-based authentication system and role-based access control (RBAC) that ensures secure, validated API requests with proper user authorization.

## Key Features

1. **Cookie-Based Authentication**
   - Access tokens stored in httpOnly cookies (set by backend)
   - Refresh tokens for token rotation
   - Automatic token refresh on 401 responses
   - No localStorage token storage (more secure)

2. **Automatic Token Validation**
   - Tokens validated before every API request
   - Expired tokens detected and refreshed automatically
   - Failed authentication redirects to login

3. **Role-Based Access Control (RBAC)**
   - 5 user roles: Super Admin, Org Admin, Org Manager, Org Member, Guest
   - Role-specific permissions and routes
   - Easy permission checking throughout the app

4. **Session Persistence**
   - User session restored from cookies on page reload
   - User data cached in Zustand store
   - Automatic logout on token expiration

## Project Structure

### New Files Created

```
frontend/lib/
├── api/
│   ├── client.ts           # Updated API client with cookie handling
│   └── requests.ts         # Authenticated request utilities
├── utils/
│   ├── cookies.ts          # Cookie management utilities
│   └── token-validation.ts # Token validation before requests
└── constants/
    └── roles.ts            # Role definitions & permissions

frontend/hooks/
└── use-user-role.ts        # Hook for role/permission access

frontend/components/
├── protected-route.tsx     # Route protection component
└── session-initializer.tsx # Session restoration on app load
```

## How It Works

### 1. Login Flow

```
User Login
    ↓
[Backend validates credentials]
    ↓
[Backend sets httpOnly cookies with tokens]
    ↓
Frontend receives user data
    ↓
Auth store updated with user & role info
    ↓
User redirected to dashboard
```

### 2. API Request Flow

```
User makes API request
    ↓
Request interceptor validates token
    ↓
If token expired, attempt refresh
    ↓
Send request with Authorization header
    ↓
If 401 response, refresh token & retry
    ↓
Return response or redirect to login on final failure
```

### 3. Session Restoration Flow

```
App loads / Page refreshes
    ↓
SessionInitializer checks for access token in cookies
    ↓
If exists, fetch current user data
    ↓
Auth store updated with user info
    ↓
User stays logged in
```

## Usage Examples

### Login with Role Tracking

```typescript
// In your login component
import { useAuthStore } from '@/lib/stores/authStore';

export function LoginForm() {
  const { login, error } = useAuthStore();

  const handleSubmit = async (email: string, password: string) => {
    try {
      await login(email, password);
      // User's role automatically determined and stored
      // Redirects to appropriate dashboard
    } catch (err) {
      console.error(err);
    }
  };

  return (
    // Your login form JSX
  );
}
```

### Check User Role/Permissions

```typescript
// In any component
import { useUserRole } from '@/hooks/use-user-role';

export function Dashboard() {
  const {
    user,
    role,
    permissions,
    isSuperAdmin,
    isOrgAdmin,
    hasPermission,
    canAccessRoute,
  } = useUserRole();

  // Check specific permission
  if (hasPermission('manageTeam')) {
    return <TeamManagementSection />;
  }

  // Check role
  if (isSuperAdmin) {
    return <SystemAdminPanel />;
  }

  // Check if can access route
  if (canAccessRoute('/dashboard/billing')) {
    return <BillingPanel />;
  }

  return <StandardDashboard />;
}
```

### Show Different Content by Role

```typescript
import { useUserRole } from '@/hooks/use-user-role';
import { UserRole } from '@/lib/constants/roles';

export function Navigation() {
  const { role, accessibleRoutes } = useUserRole();

  // Only show routes user has access to
  return (
    <nav>
      {Object.entries(accessibleRoutes).map(([key, route]) => (
        <NavLink key={key} href={route}>
          {key}
        </NavLink>
      ))}
    </nav>
  );
}
```

### Protected Route Component

```typescript
import { useRouter } from 'next/navigation';
import { ProtectedRoute } from '@/components/protected-route';
import { UserRole } from '@/lib/constants/roles';

export default function AdminPage() {
  return (
    <ProtectedRoute
      requiredRole={UserRole.ORG_ADMIN}
      fallback={<div>Access Denied</div>}
    >
      <AdminContent />
    </ProtectedRoute>
  );
}
```

### Making Authenticated API Requests

```typescript
// Option 1: Using the authenticated request utilities
import { authenticatedGet, authenticatedPost } from '@/lib/api/requests';

export async function getDocuments() {
  try {
    const documents = await authenticatedGet('/documents');
    return documents;
  } catch (error) {
    console.error('Failed to fetch documents:', error);
  }
}

// Option 2: Using api client directly (already has interceptors)
import { api } from '@/lib/api/client';

export async function createDocument(data: DocumentData) {
  try {
    const response = await api.post('/documents', data);
    return response.data;
  } catch (error) {
    console.error('Failed to create document:', error);
  }
}
```

## User Roles & Permissions

### SUPER_ADMIN
- System-wide access
- Manage all users and organizations
- Access all billing and audit logs
- Manage system settings

**Routes:**
- `/dashboard`
- `/dashboard/users`
- `/dashboard/organizations`
- `/dashboard/billing`
- `/dashboard/settings`
- `/dashboard/audit`
- `/dashboard/system`
- `/dashboard/reports`

### ORG_ADMIN
- Full control within organization
- Team management
- Document & template management
- Billing management

**Routes:**
- `/dashboard`
- `/dashboard/documents`
- `/dashboard/templates`
- `/dashboard/team`
- `/dashboard/settings`
- `/dashboard/billing`
- `/dashboard/reports`

### ORG_MANAGER
- Limited management within organization
- Can invite members (but not edit roles)
- Document & template creation/editing
- View team activity

**Routes:**
- `/dashboard`
- `/dashboard/documents`
- `/dashboard/templates`
- `/dashboard/team`

### ORG_MEMBER
- Basic document operations
- Can share and send documents
- Cannot edit organization settings
- Cannot edit other users' documents

**Routes:**
- `/dashboard`
- `/dashboard/documents`

### GUEST
- No access (redirected to login)

## Cookie Management

### How Cookies Are Set

1. **Backend Response** (automatic)
   - After login, backend sets `accessToken` cookie (24 hours)
   - Backend sets `refreshToken` cookie (7 days)
   - Both cookies are `httpOnly` (not accessible via JavaScript)

2. **Browser** (automatic)
   - Cookies sent automatically with `withCredentials: true`
   - No manual cookie handling needed

### Reading Cookies

```typescript
import { getCookie, getAuthTokens, isAuthenticated } from '@/lib/utils/cookies';

// Get single cookie
const accessToken = getCookie('accessToken');

// Get both auth tokens
const { accessToken, refreshToken } = getAuthTokens();

// Check if authenticated
const loggedIn = isAuthenticated();
```

### Token Validation

```typescript
import {
  validateTokenBeforeRequest,
  isProperlyAuthenticated,
} from '@/lib/utils/token-validation';

// Validate before making request
const validation = validateTokenBeforeRequest();
if (validation.isValid) {
  // Safe to make API request
}

// Quick check
if (isProperlyAuthenticated()) {
  // User is authenticated and token is valid
}
```

## Important Notes

### For Frontend Developers

1. **Don't manually manage tokens** - Let the API client handle it
2. **Use `useUserRole()` hook** for role/permission checks
3. **Use `authenticatedGet/Post` utilities** for API calls (or just use `api` directly)
4. **Always wrap protected routes** with `<ProtectedRoute>` component
5. **User data is cached** - No need to repeatedly fetch current user

### For Backend Developers

1. **Set cookies in auth responses** - Already implemented in auth controller
2. **Return user role/permissions** - Needed for frontend to determine permissions
3. **Validate tokens on all protected routes** - Use JWT guards (already implemented)
4. **Handle token refresh endpoint** - Return new accessToken in response body
5. **Return user data with isSuperAdmin flag**

### Security Best Practices

1. ✅ Tokens stored in httpOnly cookies (can't be accessed by JavaScript)
2. ✅ Tokens validated before every API request
3. ✅ Expired tokens automatically refreshed
4. ✅ Failed authentication redirects to login
5. ✅ Role-based access enforced on frontend (secondary layer)
6. ✅ Backend must enforce role-based access (primary layer)

## Troubleshooting

### User Gets Logged Out Unexpectedly

**Cause:** Token expired and refresh failed
**Solution:** Check that `/auth/refresh` endpoint is returning new token correctly

### Permissions Not Working

**Cause:** User role not correctly determined
**Solution:** Check that backend is returning `isSuperAdmin` flag and correct role in memberships

### API Requests Failing with 401

**Cause:** Token validation failing before request
**Solution:** Check cookies exist with valid access token

### Session Not Restored on Page Reload

**Cause:** SessionInitializer not included in layout
**Solution:** Make sure `<SessionInitializer />` is in app layout before other components

## Related Files

- **API Client:** `frontend/lib/api/client.ts`
- **Auth Store:** `frontend/lib/stores/authStore.ts`
- **Auth Endpoints:** `backend/src/modules/auth/auth.controller.ts`
- **JWT Strategy:** `backend/src/modules/auth/strategies/jwt.strategy.ts`

## Migration Checklist

- [x] Created cookie utilities
- [x] Created role/permission constants
- [x] Updated API client for cookie handling
- [x] Updated auth store for user role tracking
- [x] Created role/permission hooks
- [x] Created protected route component
- [x] Created session initializer
- [x] Created API request utilities
- [ ] Update all components to use new hooks
- [ ] Test login/logout flow
- [ ] Test token refresh
- [ ] Test permission checks
- [ ] Test page reload with active session
