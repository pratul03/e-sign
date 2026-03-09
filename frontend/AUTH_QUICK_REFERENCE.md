# Authentication Quick Reference

## Common Patterns

### 1. Check User Role in Component

```typescript
import { useUserRole } from '@/hooks/use-user-role';

export function MyComponent() {
  const { isSuperAdmin, isOrgAdmin, hasPermission } = useUserRole();

  if (isSuperAdmin) {
    return <SuperAdminView />;
  }

  if (isOrgAdmin) {
    return <OrgAdminView />;
  }

  if (hasPermission('canApproveDocuments')) {
    return <ApprovalView />;
  }

  return <StandardView />;
}
```

### 2. Protect a Page

```typescript
import { ProtectedRoute } from '@/components/protected-route';
import { UserRole } from '@/lib/constants/roles';

export default function ManagementPage() {
  return (
    <ProtectedRoute requiredRole={UserRole.ORG_ADMIN}>
      <ManagementContent />
    </ProtectedRoute>
  );
}
```

### 3. Check Specific Permission

```typescript
import { hasPermission, UserRole } from '@/lib/constants/roles';
import { useUserRole } from '@/hooks/use-user-role';

export function DocumentActions() {
  const { role } = useUserRole();

  if (hasPermission(role, 'deleteDocuments')) {
    return <DeleteButton />;
  }

  return <LockedIcon />;
}
```

### 4. Make Authenticated API Call

```typescript
import { api } from '@/lib/api/client';

export async function fetchUserDocuments() {
  try {
    const response = await api.get('/documents');
    return response.data;
  } catch (error) {
    console.error('Failed to fetch documents:', error);
    throw error;
  }
}
```

### 5. Show Different Navigation Based on Role

```typescript
import { useUserRole } from '@/hooks/use-user-role';

export function Navigation() {
  const { isSuperAdmin, isOrgAdmin, accessibleRoutes } = useUserRole();

  return (
    <nav>
      <NavLink href="/dashboard">Dashboard</NavLink>

      {(isSuperAdmin || isOrgAdmin) && (
        <>
          <NavLink href={accessibleRoutes.team}>Team</NavLink>
          <NavLink href={accessibleRoutes.settings}>Settings</NavLink>
        </>
      )}

      {isSuperAdmin && (
        <NavLink href={accessibleRoutes.system}>System</NavLink>
      )}
    </nav>
  );
}
```

### 6. Conditional Rendering by Permission

```typescript
import { usePermission } from '@/hooks/use-user-role';

export function DocumentCard({ doc }: { doc: Document }) {
  const { can } = usePermission();

  return (
    <div>
      <h3>{doc.name}</h3>

      {can('editDocuments') && <EditButton doc={doc} />}
      {can('deleteDocuments') && <DeleteButton doc={doc} />}
      {can('shareDocuments') && <ShareButton doc={doc} />}
    </div>
  );
}
```

### 7. Get User Info in Component

```typescript
import { useUserRole } from '@/hooks/use-user-role';

export function UserProfile() {
  const { user, role, currentOrganization } = useUserRole();

  return (
    <div>
      <p>Name: {user?.firstName} {user?.lastName}</p>
      <p>Email: {user?.email}</p>
      <p>Role: {role}</p>
      {currentOrganization && (
        <p>Organization: {currentOrganization.name}</p>
      )}
    </div>
  );
}
```

### 8. Login Handler

```typescript
import { useAuthStore } from '@/lib/stores/authStore';
import { useRouter } from 'next/navigation';

export function LoginForm() {
  const { login, error } = useAuthStore();
  const router = useRouter();

  const handleLogin = async (email: string, password: string) => {
    try {
      await login(email, password);
      // User role determined automatically
      // Redirect happens in auth store
      router.push('/dashboard');
    } catch (err) {
      console.error('Login failed:', err);
    }
  };

  return (
    // ... form JSX
  );
}
```

### 9. Logout Handler

```typescript
import { useAuthStore } from '@/lib/stores/authStore';
import { useRouter } from 'next/navigation';

export function LogoutButton() {
  const { logout } = useAuthStore();
  const router = useRouter();

  const handleLogout = async () => {
    try {
      await logout();
      router.push('/login');
    } catch (err) {
      console.error('Logout failed:', err);
    }
  };

  return <button onClick={handleLogout}>Logout</button>;
}
```

### 10. Admin-Only Component

```typescript
import { useUserRole } from '@/hooks/use-user-role';
import { UserRole } from '@/lib/constants/roles';

export function AdminPanel() {
  const { role } = useUserRole();

  if (role !== UserRole.ORG_ADMIN && role !== UserRole.SUPER_ADMIN) {
    return <div>Access Denied</div>;
  }

  return <AdminContent />;
}
```

## Role Quick Reference

| Role | System Access | Org Access | View Users | Manage Team | Manage Docs | Create Docs |
|------|---|---|---|---|---|---|
| Super Admin | ✅ All | ✅ All | ✅ Yes | ✅ Yes | ✅ Yes | ✅ Yes |
| Org Admin | ❌ | ✅ All | ✅ Org | ✅ Yes | ✅ Yes | ✅ Yes |
| Org Manager | ❌ | 🔶 Limited | ✅ Org | 🔶 Invite only | ✅ Yes | ✅ Yes |
| Org Member | ❌ | 🔶 Limited | ✅ Org | ❌ | 🔶 Own only | ✅ Yes |
| Guest | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |

## Cookies Setup

The cookies are automatically handled by the backend. No setup needed on frontend!

**Access Token Cookie:**
- Name: `accessToken`
- Duration: 24 hours
- Secure: Yes (httpOnly)
- Sent with every request automatically

**Refresh Token Cookie:**
- Name: `refreshToken`
- Duration: 7 days
- Secure: Yes (httpOnly)
- Used only when access token expires

## Import Cheat Sheet

```typescript
// Auth Store
import { useAuthStore } from '@/lib/stores/authStore';

// User Role & Permissions
import { useUserRole, usePermission } from '@/hooks/use-user-role';

// Role Constants
import {
  UserRole,
  hasPermission,
  canAccessRoute,
  getPermissionsByRole,
} from '@/lib/constants/roles';

// Cookies
import {
  getCookie,
  getAuthTokens,
  isAuthenticated,
  clearAuthCookies,
} from '@/lib/utils/cookies';

// Token Validation
import {
  validateTokenBeforeRequest,
  isProperlyAuthenticated,
} from '@/lib/utils/token-validation';

// API Client
import { api } from '@/lib/api/client';
import {
  authenticatedGet,
  authenticatedPost,
} from '@/lib/api/requests';

// Components
import { ProtectedRoute } from '@/components/protected-route';
import { SessionInitializer } from '@/components/session-initializer';
```

## Common Mistakes to Avoid

❌ **Don't:** Manually check localStorage for tokens
✅ **Do:** Use `getCookie()` or `useUserRole()` hook

❌ **Don't:** Store tokens in state without backing them up
✅ **Do:** Let cookies handle persistence automatically

❌ **Don't:** Skip permission checks in UI
✅ **Do:** Always show/hide features based on permissions

❌ **Don't:** Trust frontend permissions alone
✅ **Do:** Ensure backend also validates permissions

❌ **Don't:** Make unprotected API calls from sensitive pages
✅ **Do:** Wrap pages with `<ProtectedRoute>` component

## Need Help?

See `AUTH_SYSTEM_GUIDE.md` for detailed documentation and architecture explanations.
