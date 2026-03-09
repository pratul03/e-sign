# Authentication Context Provider Setup Guide

## Overview

The new `AuthContextProvider` provides a centralized, context-based authentication system for your entire app. Once a user logs in, their authenticated data is accessible throughout the application until they explicitly log out.

## Architecture

### Components

1. **AuthContextProvider** (`components/auth-context-provider.tsx`)
   - Wraps your entire app with React Context
   - Manages auth state initialization and synchronization
   - Provides multiple utility hooks for accessing auth data

2. **ProtectedRoute** (`components/protected-route.tsx`)
   - Wraps protected pages/components
   - Redirects unauthenticated users to `/login`
   - Enforces role-based and permission-based access control

3. **AuthGuard** (`components/auth-guard.tsx`)
   - Prevents authenticated users from accessing public auth pages
   - Automatically redirects to `/dashboard` if already logged in
   - Use on `/login` and `/signup` pages

## Setup

### 1. Root Layout Configuration ✅ (Already Done)

The `app/layout.tsx` already wraps the entire app:

```tsx
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="font-sans antialiased">
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          <AuthContextProvider>  {/* ← Auth context available everywhere */}
            <AppInitializer />
            <SessionInitializer />
            {children}
            <Analytics />
          </AuthContextProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
```

## Usage Patterns

### Pattern 1: Protect a Page/Component

```tsx
'use client';

import { ProtectedRoute } from '@/components/protected-route';
import { DashboardContent } from '@/components/dashboard-content';

export default function DashboardPage() {
  return (
    <ProtectedRoute>
      <DashboardContent />
    </ProtectedRoute>
  );
}
```

### Pattern 2: Protect with Role Check

```tsx
'use client';

import { ProtectedRoute } from '@/components/protected-route';
import { UserRole } from '@/lib/constants/roles';
import { AdminPanel } from '@/components/admin-panel';

export default function AdminPage() {
  return (
    <ProtectedRoute requiredRole={UserRole.ORG_ADMIN}>
      <AdminPanel />
    </ProtectedRoute>
  );
}
```

### Pattern 3: Protect with Permission Check

```tsx
'use client';

import { ProtectedRoute } from '@/components/protected-route';
import { BillingPanel } from '@/components/billing-panel';

export default function BillingPage() {
  return (
    <ProtectedRoute requiredPermission="manage_billing">
      <BillingPanel />
    </ProtectedRoute>
  );
}
```

### Pattern 4: Wrap Login/Signup Pages

```tsx
'use client';

import { AuthGuard } from '@/components/auth-guard';
import { LoginForm } from '@/components/login-form';

export default function LoginPage() {
  return (
    <AuthGuard>
      <LoginForm />
    </AuthGuard>
  );
}
```

### Pattern 5: Access Auth Data in Components

```tsx
'use client';

import { useAuth } from '@/components/auth-context-provider';

export function MyComponent() {
  const { user, isAuthenticated, login, logout } = useAuth();

  if (!isAuthenticated) {
    return <div>Please log in</div>;
  }

  return (
    <div>
      <h1>Welcome, {user?.firstName}!</h1>
      <button onClick={() => logout()}>Logout</button>
    </div>
  );
}
```

### Pattern 6: Check Loading State

```tsx
'use client';

import { useAuth, useAuthLoading } from '@/components/auth-context-provider';

export function MyComponent() {
  const { user } = useAuth();
  const isLoading = useAuthLoading();

  if (isLoading) {
    return <div>Initializing auth...</div>;
  }

  return <div>User: {user?.email}</div>;
}
```

### Pattern 7: Get Current User (Unsafe)

```tsx
'use client';

import { useCurrentUser } from '@/components/auth-context-provider';

export function UserGreeting() {
  // Throws error if not authenticated - only use when you know user exists
  const user = useCurrentUser();

  return <div>Hello, {user.firstName}!</div>;
}
```

### Pattern 8: Get User With Role Info

```tsx
'use client';

import { useCurrentUserWithRole } from '@/components/auth-context-provider';

export function RoleBasedContent() {
  const { user, role, permissions } = useCurrentUserWithRole();

  return (
    <div>
      <p>User: {user.email}</p>
      <p>Role: {role}</p>
      <p>Permissions: {Object.keys(permissions).join(', ')}</p>
    </div>
  );
}
```

### Pattern 9: Handle Login/Signup

```tsx
'use client';

import { useState } from 'react';
import { useAuth } from '@/components/auth-context-provider';
import { useRouter } from 'next/navigation';

export function LoginForm() {
  const router = useRouter();
  const { login, error, isLoading } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleLogin = async () => {
    try {
      await login(email, password);
      // Login successful - context is updated
      // user data is now accessible throughout the app
      router.push('/dashboard');
    } catch (err) {
      console.error('Login failed:', err);
      // Error is also available via useAuth().error
    }
  };

  return (
    <form onSubmit={(e) => { e.preventDefault(); handleLogin(); }}>
      <input 
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Email"
      />
      <input 
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        type="password"
        placeholder="Password"
      />
      <button disabled={isLoading} type="submit">
        {isLoading ? 'Logging in...' : 'Login'}
      </button>
      {error && <p className="error">{error}</p>}
    </form>
  );
}
```

### Pattern 10: Handle Logout

```tsx
'use client';

import { useAuth } from '@/components/auth-context-provider';
import { useRouter } from 'next/navigation';

export function LogoutButton() {
  const router = useRouter();
  const { logout } = useAuth();

  const handleLogout = async () => {
    try {
      await logout();
      // Logout successful - auth context is cleared
      router.push('/login');
    } catch (err) {
      console.error('Logout failed:', err);
    }
  };

  return <button onClick={handleLogout}>Logout</button>;
}
```

## Available Hooks

### `useAuth()`
Returns the complete auth context with all state and actions.

```tsx
const {
  // State
  user: User | null,
  userWithRole: UserWithRole | null,
  organizations: Organization[],
  currentOrganization: Organization | null,
  memberships: Membership[],
  isAuthenticated: boolean,
  isLoading: boolean,
  error: string | null,

  // Actions
  login: (email, password) => Promise<void>,
  signup: (email, password, firstName, lastName) => Promise<void>,
  signupWithOrg: (...) => Promise<void>,
  logout: () => Promise<void>,
  setCurrentOrganization: (org) => void,
  clearError: () => void,
  refreshSession: () => Promise<void>,
} = useAuth();
```

### `useIsAuthenticated()`
Quick boolean check - returns true only when fully authenticated and loaded.

```tsx
const isAuthenticated = useIsAuthenticated();
```

### `useAuthLoading()`
Check if auth is still initializing.

```tsx
const isLoading = useAuthLoading();
```

### `useCurrentUser()`
Get current user - throws error if not authenticated.

```tsx
const user = useCurrentUser();
```

### `useCurrentUserWithRole()`
Get current user with role info - throws error if not authenticated.

```tsx
const { user, role, permissions } = useCurrentUserWithRole();
```

## Components Reference

### `<ProtectedRoute>`
Protects pages from unauthorized access.

**Props:**
- `children: ReactNode` - Content to show if authorized
- `requiredRole?: UserRole` - Minimum required role
- `requiredPermission?: string` - Required permission
- `fallback?: ReactNode` - Show while loading

### `<AuthGuard>`
Prevents authenticated users from accessing public auth pages.

**Props:**
- `children: ReactNode` - Content to show if not authenticated

## Flow Diagram

```
User Opens App
       ↓
[AppInitializer checks for valid access token]
       ↓
   No Token Found        Valid Token Found
           ↓                     ↓
    [Show Public Pages]  [Fetch Current User]
           ↓                     ↓
    [User Logs In] → [AuthContextProvider updates]
           ↓                     ↓
   [AuthContext has user data available everywhere]
           ↓
  [ProtectedRoute allows access to private pages]
           ↓
  [Components use useAuth() to access user data]
           ↓
   [User Logs Out]
           ↓
   [AuthContext cleared, redirected to login]
```

## Key Features

✅ **Automatic Session Restoration** - If user has valid token cookie, session is restored on app load
✅ **Context-Based Access** - Auth data accessible without prop drilling
✅ **Type-Safe** - Full TypeScript support
✅ **Role-Based Access Control** - Enforce roles at component level
✅ **Permission-Based Access Control** - Granular permission checking
✅ **Loading States** - Know when auth is initializing
✅ **Error Handling** - Access errors from auth context
✅ **Session Refresh** - `refreshSession()` method available

## Migration Guide

If you're currently using just the Zustand store directly:

**Before:**
```tsx
import { useAuthStore } from '@/lib/stores/authStore';

export function MyComponent() {
  const { user, isAuthenticated } = useAuthStore();
  // ...
}
```

**After:**
```tsx
import { useAuth } from '@/components/auth-context-provider';

export function MyComponent() {
  const { user, isAuthenticated } = useAuth();
  // ...
}
```

The API is the same, but now you get better context management and integration.

## Best Practices

1. **Always check `isLoading` before rendering auth-dependent content**
2. **Use `ProtectedRoute` for entire pages, not individual components**
3. **Use `useAuth()` inside `ProtectedRoute` components safely**
4. **Use `AuthGuard` on login/signup pages to prevent double login**
5. **Call `logout()` before redirecting to clear auth state**
6. **Store sensitive data in auth context, not props**
7. **Use `useCurrentUser()` only when you're certain user exists**
8. **Call `refreshSession()` when you need fresh user data**

## Troubleshooting

### "useAuth must be used within an AuthContextProvider"
- Make sure your component is wrapped with `<AuthContextProvider>` (it is in root layout)
- Check that you're using `'use client'` in client components

### Auth state not persisting after page reload
- Check that cookies are being sent with requests (`withCredentials: true`)
- Verify `AppInitializer` is running and calling `fetchCurrentUser()`

### User logged out after page reload
- Cookie may have expired - user needs to login again
- Check server logs for session validation errors

### ProtectedRoute not redirecting to login
- Make sure `isLoading` is false before checking authentication
- Verify access token cookie exists

## Related Files

- Auth Context: [auth-context-provider.tsx](../components/auth-context-provider.tsx)
- Protected Route: [protected-route.tsx](../components/protected-route.tsx)
- Auth Guard: [auth-guard.tsx](../components/auth-guard.tsx)
- Auth Store (Zustand): [authStore.ts](../lib/stores/authStore.ts)
- Root Layout: [layout.tsx](../app/layout.tsx)
