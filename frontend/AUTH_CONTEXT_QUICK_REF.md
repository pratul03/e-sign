# AuthContextProvider - Quick Reference

## TL;DR

The app now has **AuthContextProvider** that keeps users authenticated across the entire app until logout.

### Key Points
- ✅ Auth data accessible **everywhere** via `useAuth()` hook
- ✅ User stays logged in across **all pages/navigation**
- ✅ Automatic session restoration on app load
- ✅ Works with existing Zustand store
- ✅ Type-safe with full TypeScript support

## 5-Minute Setup

### 1. Protect a Page
```tsx
'use client';
import { ProtectedRoute } from '@/components/protected-route';

export default function Page() {
  return <ProtectedRoute><YourContent /></ProtectedRoute>;
}
```

### 2. Protect Login/Signup
```tsx
'use client';
import { AuthGuard } from '@/components/auth-guard';

export default function LoginPage() {
  return <AuthGuard><LoginForm /></AuthGuard>;
}
```

### 3. Use Auth Data in Components
```tsx
'use client';
import { useAuth } from '@/components/auth-context-provider';

export function Header() {
  const { user, logout, isAuthenticated } = useAuth();

  if (!isAuthenticated) return <div>Not logged in</div>;

  return (
    <div>
      Welcome {user?.firstName}!
      <button onClick={() => logout()}>Logout</button>
    </div>
  );
}
```

## All Available Hooks

| Hook | Returns | Use Case |
|------|---------|----------|
| `useAuth()` | Full context | Get/set any auth data |
| `useIsAuthenticated()` | boolean | Quick logged-in check |
| `useAuthLoading()` | boolean | Check if auth is initializing |
| `useCurrentUser()` | User | Get user (unsafe - throws if not auth) |
| `useCurrentUserWithRole()` | UserWithRole | Get user + role + permissions |

## All Available Components

| Component | Purpose |
|-----------|---------|
| `<AuthContextProvider>` | Root wrapper (already in layout) |
| `<ProtectedRoute>` | Protect pages from non-auth users |
| `<AuthGuard>` | Prevent auth users from viewing login page |

## Common Patterns

### Pattern: Only show if logged in
```tsx
const { isAuthenticated, user } = useAuth();

if (!isAuthenticated) return <div>Please log in</div>;
return <div>Hello {user?.firstName}</div>;
```

### Pattern: Show loading while auth initializes
```tsx
const { isLoading } = useAuth();

if (isLoading) return <div>Loading...</div>;
// Safe to access user data here
```

### Pattern: Enforce role
```tsx
<ProtectedRoute requiredRole={UserRole.ORG_ADMIN}>
  <AdminContent />
</ProtectedRoute>
```

### Pattern: Enforce permission
```tsx
<ProtectedRoute requiredPermission="manage_billing">
  <BillingContent />
</ProtectedRoute>
```

## Login/Logout Flow

```tsx
// Login
const { login } = useAuth();
await login(email, password);
// User is now logged in everywhere in the app

// Logout
const { logout } = useAuth();
await logout();
// User is logged out everywhere in the app
```

## Important Notes

- 🔒 Auth context wraps **entire app** in `app/layout.tsx`
- 📍 Always use `'use client'` in components that use auth hooks
- ⏳ Check `isLoading` before accessing user data
- 🔄 Session persists across page reloads (via cookies)
- 🚪 Auth guard on login/signup prevents double-login
- 📦 Works with existing Zustand store (no conflicts)

## File Locations

- `/components/auth-context-provider.tsx` - The context provider & hooks
- `/components/protected-route.tsx` - Page protection component
- `/components/auth-guard.tsx` - Login page protection component
- `/app/layout.tsx` - Root layout (provider wrapper)
- `AUTH_CONTEXT_SETUP.md` - Full documentation

## Troubleshooting

**"Can't login"** → Check that login form calls `useAuth().login()`  
**"User data not available"** → Make sure component is under `ProtectedRoute`  
**"useAuth throws error"** → Use `'use client'` at top of file  
**"Logged out after refresh"** → Cookie expired, user needs to login again  

## Next Steps

1. ✅ Wrap pages with `<ProtectedRoute>`
2. ✅ Wrap login/signup with `<AuthGuard>`
3. ✅ Update components to use `useAuth()`
4. ✅ Test login/logout flow
5. ✅ Test protected page access control
