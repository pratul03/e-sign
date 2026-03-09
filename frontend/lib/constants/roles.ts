/**
 * Role-Based Access Control Constants
 * Defines what different user roles can access and see
 */

export enum UserRole {
  SUPER_ADMIN = 'SUPER_ADMIN',
  ORG_ADMIN = 'ORG_ADMIN',
  ORG_MANAGER = 'ORG_MANAGER',
  ORG_MEMBER = 'ORG_MEMBER',
  GUEST = 'GUEST',
}

/**
 * Role hierarchy - higher numbers have more permissions
 */
export const ROLE_HIERARCHY: Record<UserRole, number> = {
  [UserRole.SUPER_ADMIN]: 5,
  [UserRole.ORG_ADMIN]: 4,
  [UserRole.ORG_MANAGER]: 3,
  [UserRole.ORG_MEMBER]: 2,
  [UserRole.GUEST]: 1,
};

/**
 * SUPER_ADMIN Access - Full system-wide access
 */
export const SUPER_ADMIN_ROUTES = {
  dashboard: '/dashboard',
  users: '/dashboard/users',
  organizations: '/dashboard/organizations',
  billing: '/dashboard/billing',
  settings: '/dashboard/settings',
  audit: '/dashboard/audit',
  system: '/dashboard/system',
  reports: '/dashboard/reports',
};

export const SUPER_ADMIN_PERMISSIONS = {
  // User Management
  manageAllUsers: true,
  deleteUsers: true,
  editUserRoles: true,
  viewUserActivity: true,

  // Organization Management
  manageAllOrganizations: true,
  deleteOrganizations: true,
  editOrganizationSettings: true,

  // Billing & Subscription
  manageBilling: true,
  viewBillingReports: true,
  manageSubscriptions: true,

  // System
  viewSystemLogs: true,
  manageSystemSettings: true,
  viewAuditLogs: true,

  // Templates & Documents
  manageGlobalTemplates: true,
  viewAllDocuments: true,
  deleteAnyDocument: true,
};

/**
 * ORG_ADMIN Access - Full control within organization
 */
export const ORG_ADMIN_ROUTES = {
  dashboard: '/dashboard',
  documents: '/dashboard/documents',
  templates: '/dashboard/templates',
  team: '/dashboard/team',
  settings: '/dashboard/settings',
  billing: '/dashboard/billing',
  reports: '/dashboard/reports',
};

export const ORG_ADMIN_PERMISSIONS = {
  // Team Management
  manageTeam: true,
  inviteMembers: true,
  editMemberRoles: true,
  removeMembers: true,

  // Document Management
  createDocuments: true,
  uploadDocuments: true,
  editDocuments: true,
  deleteDocuments: true,
  shareDocuments: true,
  sendForSignature: true,
  downloadDocuments: true,

  // Template Management
  createTemplates: true,
  editTemplates: true,
  deleteTemplates: true,
  shareTemplates: true,

  // Organization Settings
  editOrgSettings: true,
  editBillingInfo: true,
  viewBillingReports: true,

  // Audit & Reports
  viewTeamActivity: true,
  generateReports: true,
};

/**
 * ORG_MANAGER Access - Limited management within organization
 */
export const ORG_MANAGER_ROUTES = {
  dashboard: '/dashboard',
  documents: '/dashboard/documents',
  templates: '/dashboard/templates',
  team: '/dashboard/team',
};

export const ORG_MANAGER_PERMISSIONS = {
  // Team Management (limited)
  inviteMembers: true,
  viewTeamMembers: true,
  removeMembers: false,
  editMemberRoles: false,

  // Document Management
  createDocuments: true,
  uploadDocuments: true,
  editDocuments: true,
  deleteDocuments: true,
  shareDocuments: true,
  sendForSignature: true,
  downloadDocuments: true,

  // Template Management (limited)
  createTemplates: true,
  editTemplates: true,
  deleteTemplates: true,
  shareTemplates: true,

  // Settings
  editOrgSettings: false,
  viewTeamActivity: true,
};

/**
 * ORG_MEMBER Access - Basic document operations within organization
 */
export const ORG_MEMBER_ROUTES = {
  dashboard: '/dashboard',
  documents: '/dashboard/documents',
};

export const ORG_MEMBER_PERMISSIONS = {
  // Team Management
  inviteMembers: false,
  viewTeamMembers: true,
  removeMembers: false,
  editMemberRoles: false,

  // Document Management
  createDocuments: true,
  uploadDocuments: true,
  editDocuments: false, // Can only edit own documents
  deleteDocuments: false, // Can only delete own documents
  shareDocuments: true,
  sendForSignature: true,
  downloadDocuments: true,

  // Templates
  createTemplates: false,
  viewSharedTemplates: true,

  // Settings
  editOrgSettings: false,
  viewTeamActivity: false,
};

/**
 * GUEST Access - No access (redirect to login)
 */
export const GUEST_ROUTES = {
  login: '/login',
  signup: '/signup',
  pricing: '/pricing',
  landing: '/',
};

/**
 * Get routes for a specific role
 */
export function getRoutesByRole(role: UserRole): Record<string, string> {
  switch (role) {
    case UserRole.SUPER_ADMIN:
      return SUPER_ADMIN_ROUTES;
    case UserRole.ORG_ADMIN:
      return ORG_ADMIN_ROUTES;
    case UserRole.ORG_MANAGER:
      return ORG_MANAGER_ROUTES;
    case UserRole.ORG_MEMBER:
      return ORG_MEMBER_ROUTES;
    case UserRole.GUEST:
      return GUEST_ROUTES;
    default:
      return GUEST_ROUTES;
  }
}

/**
 * Get permissions for a specific role
 */
export function getPermissionsByRole(role: UserRole): Record<string, boolean> {
  switch (role) {
    case UserRole.SUPER_ADMIN:
      return SUPER_ADMIN_PERMISSIONS;
    case UserRole.ORG_ADMIN:
      return ORG_ADMIN_PERMISSIONS;
    case UserRole.ORG_MANAGER:
      return ORG_MANAGER_PERMISSIONS;
    case UserRole.ORG_MEMBER:
      return ORG_MEMBER_PERMISSIONS;
    case UserRole.GUEST:
      return {};
    default:
      return {};
  }
}

/**
 * Check if user has a specific permission
 */
export function hasPermission(userRole: UserRole, permission: string): boolean {
  const permissions = getPermissionsByRole(userRole);
  return permissions[permission] === true;
}

/**
 * Check if user can access a specific route
 */
export function canAccessRoute(userRole: UserRole, route: string): boolean {
  const routes = getRoutesByRole(userRole);
  return Object.values(routes).includes(route);
}

/**
 * Check if a role has higher or equal privilege than another role
 */
export function hasHigherOrEqualRole(userRole: UserRole, requiredRole: UserRole): boolean {
  return ROLE_HIERARCHY[userRole] >= ROLE_HIERARCHY[requiredRole];
}
