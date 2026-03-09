/**
 * Webhook Events - All system events that trigger webhooks
 * This is the single source of truth for all internal and external events
 */

export enum WebhookEventType {
  // Authentication & Users
  USER_REGISTERED = 'USER_REGISTERED',
  USER_SIGNED_IN = 'USER_SIGNED_IN',
  USER_PASSWORD_RESET = 'USER_PASSWORD_RESET',
  USER_PROFILE_UPDATED = 'USER_PROFILE_UPDATED',

  // Organizations
  ORGANIZATION_CREATED = 'ORGANIZATION_CREATED',
  ORGANIZATION_UPDATED = 'ORGANIZATION_UPDATED',
  ORGANIZATION_DELETED = 'ORGANIZATION_DELETED',

  // Documents
  DOCUMENT_UPLOADED = 'DOCUMENT_UPLOADED',
  DOCUMENT_VERSIONED = 'DOCUMENT_VERSIONED',
  DOCUMENT_DELETED = 'DOCUMENT_DELETED',
  DOCUMENT_SHARED = 'DOCUMENT_SHARED',

  // Templates
  TEMPLATE_CREATED = 'TEMPLATE_CREATED',
  TEMPLATE_UPDATED = 'TEMPLATE_UPDATED',
  TEMPLATE_DELETED = 'TEMPLATE_DELETED',

  // Envelopes & Signing
  ENVELOPE_CREATED = 'ENVELOPE_CREATED',
  ENVELOPE_SENT = 'ENVELOPE_SENT',
  ENVELOPE_VIEWED = 'ENVELOPE_VIEWED',
  RECIPIENT_SIGNED = 'RECIPIENT_SIGNED',
  ENVELOPE_COMPLETED = 'ENVELOPE_COMPLETED',
  ENVELOPE_DECLINED = 'ENVELOPE_DECLINED',
  ENVELOPE_EXPIRED = 'ENVELOPE_EXPIRED',
  ENVELOPE_VOIDED = 'ENVELOPE_VOIDED',

  // Memberships
  MEMBER_INVITED = 'MEMBER_INVITED',
  MEMBER_ACCEPTED = 'MEMBER_ACCEPTED',
  MEMBER_ROLE_UPDATED = 'MEMBER_ROLE_UPDATED',
  MEMBER_REMOVED = 'MEMBER_REMOVED',

  // Billing
  SUBSCRIPTION_CREATED = 'SUBSCRIPTION_CREATED',
  SUBSCRIPTION_UPDATED = 'SUBSCRIPTION_UPDATED',
  SUBSCRIPTION_CANCELLED = 'SUBSCRIPTION_CANCELLED',
  PAYMENT_RECEIVED = 'PAYMENT_RECEIVED',

  // Notifications & Audit
  AUDIT_EVENT_LOGGED = 'AUDIT_EVENT_LOGGED',
}

export interface WebhookEventPayload {
  eventType: WebhookEventType;
  organizationId: string;
  userId?: string;
  documentId?: string;
  envelopeId?: string;
  templateId?: string;
  memberId?: string;
  subscriptionId?: string;
  timestamp: Date;
  data: Record<string, any>;
}

/**
 * Internal webhook routes for inter-process communication
 * These are called internally when events occur
 */
export const INTERNAL_WEBHOOK_ROUTES = {
  // Email notifications
  SEND_INVITATION_EMAIL: 'notifications:send-invitation',
  SEND_ENVELOPE_REQUEST: 'notifications:send-envelope-request',
  SEND_REMINDER: 'notifications:send-reminder',
  SEND_COMPLETION_EMAIL: 'notifications:send-completion',
  SEND_PASSWORD_RESET: 'notifications:send-password-reset',

  // Audit logging
  LOG_AUDIT_EVENT: 'audit:log-event',

  // Analytics (future)
  TRACK_EVENT: 'analytics:track-event',

  // Invoice generation (future)
  GENERATE_INVOICE: 'billing:generate-invoice',

  // Signature processing (future)
  PROCESS_SIGNATURE: 'signatures:process-signature',
  EXTRACT_PDF_METADATA: 'documents:extract-metadata',
};
