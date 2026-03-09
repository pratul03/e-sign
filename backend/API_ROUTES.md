# API Routes Documentation

## Authentication
- `POST /api/v1/auth/sign-up` - Register new user
- `POST /api/v1/auth/sign-in` - Login
- `POST /api/v1/auth/sign-up-with-org` - Register with organization
- `POST /api/v1/auth/logout` - Logout
- `GET /api/v1/auth/me` - Get current user

## Users
- `GET /api/v1/users/profile` - Get user profile
- `GET /api/v1/users/organizations` - Get user's organizations

## Organizations
- `GET /api/v1/organizations` - List user's organizations
- `GET /api/v1/organizations/:id` - Get organization details

## Documents
- `POST /api/v1/documents/upload` - Upload document
- `GET /api/v1/documents` - List documents
- `GET /api/v1/documents/:id` - Get document details
- `GET /api/v1/documents/:id/signed-url` - Get signed download URL
- `GET /api/v1/documents/:id/versions` - Get document versions
- `DELETE /api/v1/documents/:id` - Delete document

## Templates
- `POST /api/v1/templates` - Create template
- `GET /api/v1/templates` - List templates
- `GET /api/v1/templates/:id` - Get template details
- `POST /api/v1/templates/:id/fields` - Add field to template
- `GET /api/v1/templates/:id/fields` - Get template fields
- `DELETE /api/v1/templates/:id` - Delete template

## Envelopes (Signing Workflows)
- `POST /api/v1/envelopes` - Create envelope
- `GET /api/v1/envelopes` - List envelopes
- `GET /api/v1/envelopes/:id` - Get envelope details
- `POST /api/v1/envelopes/:id/recipients` - Add recipient
- `GET /api/v1/envelopes/:id/recipients` - List envelope recipients
- `POST /api/v1/envelopes/:id/send` - Send envelope
- `POST /api/v1/envelopes/:id/sign` - Sign document
- `POST /api/v1/envelopes/:id/decline` - Decline to sign
- `GET /api/v1/envelopes/:id/signatures` - Get envelope signatures

## Signatures
- `GET /api/v1/signatures` - List signatures
- `GET /api/v1/signatures/:id` - Get signature details

## Memberships
- `POST /api/v1/memberships/invite` - Invite member
- `GET /api/v1/memberships` - List organization members
- `GET /api/v1/memberships/:id` - Get member details
- `PUT /api/v1/memberships/:id` - Update member role
- `DELETE /api/v1/memberships/:id` - Remove member

## Audit Logs (Owner/Admin only)
- `GET /api/v1/audit` - List audit logs
- `GET /api/v1/audit/:id` - Get audit log details

## Billing (Owner/Admin only)
- `GET /api/v1/billing/subscription` - Get subscription details
- `POST /api/v1/billing/subscription` - Create subscription
- `PUT /api/v1/billing/subscription/plan` - Update plan
- `POST /api/v1/billing/subscription/cancel` - Cancel subscription
- `GET /api/v1/billing/payments` - List payments

## Webhooks (Owner/Admin only)
- `POST /api/v1/webhooks` - Create webhook
- `GET /api/v1/webhooks` - List webhooks
- `GET /api/v1/webhooks/:id` - Get webhook details
- `PUT /api/v1/webhooks/:id` - Update webhook
- `DELETE /api/v1/webhooks/:id` - Delete webhook
- `GET /api/v1/webhooks/:id/logs` - Get webhook logs

## Query Parameters
All endpoints require:
- `?organizationId=<org-id>` - Required for tenant isolation

## Headers
- `Authorization: Bearer <access-token>` - Required for all authenticated endpoints
- `Content-Type: application/json` - For JSON requests

## Webhook Events
- `DOCUMENT_UPLOADED`
- `ENVELOPE_SENT`
- `ENVELOPE_VIEWED`
- `RECIPIENT_SIGNED`
- `ENVELOPE_COMPLETED`
- `ENVELOPE_DECLINED`
- `ENVELOPE_EXPIRED`

## Error Responses
All errors return with appropriate HTTP status codes:
- `400` - Bad Request
- `401` - Unauthorized
- `403` - Forbidden
- `404` - Not Found
- `500` - Internal Server Error
