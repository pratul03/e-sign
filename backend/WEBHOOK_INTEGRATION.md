# Webhook Event System - Complete Integration Guide

## 🎯 Overview

The webhook system in this e-signing platform enables **inter-process communication** (IPC) between different modules without WebSocket overhead. This is cost-efficient and follows event-driven architecture patterns.

**Two Types of Webhooks:**
1. **Internal Webhooks** - System-to-system communication (notifications, audit logging, etc.)
2. **External Webhooks** - Customer integrations (third-party services)

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     Event Source                             │
│                  (e.g., EnvelopesService)                    │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ├─ eventEmitter.envelopeSent()
                         │
┌────────────────────────▼────────────────────────────────────┐
│             EventEmitterService (Facade)                     │
│         Simplifies event emission for developers             │
└────────────────────────┬────────────────────────────────────┘
                         │
┌────────────────────────▼────────────────────────────────────┐
│        WebhookOrchestratorService (Dispatcher)               │
│    Routes to internal and external webhooks                  │
└────┬───────────────────────────────────────────┬────────────┘
     │                                           │
     ▼                                           ▼
┌──────────────────────┐          ┌──────────────────────┐
│  Internal Handlers   │          │  External Webhooks   │
│  (Notifications,     │          │  (Customer intents)  │
│   Audit, Analytics)  │          │                      │
└──────────────────────┘          └──────────────────────┘
```

---

## 📋 Event Types

### Authentication & Users
```typescript
USER_REGISTERED    // New user created
USER_SIGNED_IN     // User logged in
USER_PASSWORD_RESET // Password reset requested
USER_PROFILE_UPDATED // User profile changed
```

### Organizations
```typescript
ORGANIZATION_CREATED    // New org created
ORGANIZATION_UPDATED    // Org settings changed
ORGANIZATION_DELETED    // Org deleted
```

### Documents
```typescript
DOCUMENT_UPLOADED  // PDF uploaded to storage
DOCUMENT_VERSIONED // New version created
DOCUMENT_DELETED   // Document removed
DOCUMENT_SHARED    // Document shared with users
```

### Templates
```typescript
TEMPLATE_CREATED  // Reusable template created
TEMPLATE_UPDATED  // Template modified
TEMPLATE_DELETED  // Template removed
```

### Envelopes & Signing (Most Important)
```typescript
ENVELOPE_CREATED      // New signing workflow created
ENVELOPE_SENT         // Envelope sent to recipients → SENDS EMAILS
ENVELOPE_VIEWED       // Recipient opened envelope
RECIPIENT_SIGNED      // Individual recipient signed
ENVELOPE_COMPLETED    // All recipients signed → SENDS COMPLETION EMAIL
ENVELOPE_DECLINED     // Recipient declined to sign
ENVELOPE_EXPIRED      // Envelope expiry reached
ENVELOPE_VOIDED       // Envelope was voided
```

### Memberships
```typescript
MEMBER_INVITED       // User invited to org
MEMBER_ACCEPTED      // Invitation accepted
MEMBER_ROLE_UPDATED  // Role changed
MEMBER_REMOVED       // Member removed
```

### Billing
```typescript
SUBSCRIPTION_CREATED   // Subscription created
SUBSCRIPTION_UPDATED   // Plan changed
SUBSCRIPTION_CANCELLED // Subscription cancelled
PAYMENT_RECEIVED       // Payment processed
```

---

## 🔧 How to Emit Events

### From Any Service

**Inject EventEmitterService:**
```typescript
import { EventEmitterService } from '@common/services/event-emitter.service';
import { WebhookEventType } from '@common/events/webhook.events';

@Injectable()
export class YourService {
  constructor(
    private eventEmitter: EventEmitterService,
  ) {}

  async someAction() {
    // Do your business logic...
    
    // Emit an event
    await this.eventEmitter.emit(
      WebhookEventType.DOCUMENT_UPLOADED,
      organizationId,
      userId,
      {
        documentId: 'doc-123',
        fileName: 'invoice.pdf',
        size: 1024,
      },
      { documentId: 'doc-123' }
    );
  }
}
```

### Use Convenience Methods

```typescript
// Much easier - type-safe convenience methods
await this.eventEmitter.documentUploaded(organizationId, userId, {
  id: 'doc-123',
  fileName: 'invoice.pdf',
  size: 1024,
});

await this.eventEmitter.envelopeSent(organizationId, userId, {
  id: 'env-456',
  recipientCount: 2,
});

await this.eventEmitter.recipientSigned(organizationId, userId, {
  envelopeId: 'env-456',
  recipientEmail: 'john@example.com',
});

await this.eventEmitter.envelopeCompleted(organizationId, userId, {
  id: 'env-456',
  signatureCount: 2,
});
```

---

## 🔄 Internal Webhook Handlers

Internal handlers are triggered **immediately** when events occur. They handle:

### 1. Email Notifications
```
INTERNAL_WEBHOOK_ROUTES.SEND_INVITATION_EMAIL
├─ Triggered by: MEMBER_INVITED
└─ Action: Send invitation email with accept link

INTERNAL_WEBHOOK_ROUTES.SEND_ENVELOPE_REQUEST
├─ Triggered by: ENVELOPE_SENT
└─ Action: Send signing request to all recipients

INTERNAL_WEBHOOK_ROUTES.SEND_REMINDER
├─ Triggered by: Manual trigger or scheduled
└─ Action: Send reminder to unsigned recipients

INTERNAL_WEBHOOK_ROUTES.SEND_COMPLETION_EMAIL
├─ Triggered by: ENVELOPE_COMPLETED
└─ Action: Send all-signed notification

INTERNAL_WEBHOOK_ROUTES.SEND_PASSWORD_RESET
├─ Triggered by: USER_PASSWORD_RESET
└─ Action: Send password reset link
```

### 2. Audit Logging
```
INTERNAL_WEBHOOK_ROUTES.LOG_AUDIT_EVENT
├─ Triggered by: Any event
└─ Action: Record immutable audit log entry
```

### 3. Analytics Tracking
```
INTERNAL_WEBHOOK_ROUTES.TRACK_EVENT
├─ Triggered by: RECIPIENT_SIGNED, ENVELOPE_COMPLETED
└─ Action: Track metrics for dashboard
```

### 4. Invoice Generation
```
INTERNAL_WEBHOOK_ROUTES.GENERATE_INVOICE
├─ Triggered by: SUBSCRIPTION_CREATED, PAYMENT_RECEIVED
└─ Action: Generate and store invoice
```

### 5. Document Processing
```
INTERNAL_WEBHOOK_ROUTES.EXTRACT_PDF_METADATA
├─ Triggered by: DOCUMENT_UPLOADED
└─ Action: Extract page count, file size, etc.
```

---

## 🌐 External Webhook Integration

### For Customers (Third-party Services)

Customers can register webhooks via API to receive events:

```bash
# Create webhook
POST /api/v1/webhooks
Content-Type: application/json
Authorization: Bearer {token}

{
  "url": "https://yourapp.com/webhooks/esign",
  "secret": "your-secret-key",
  "eventTypes": [
    "ENVELOPE_SENT",
    "ENVELOPE_COMPLETED",
    "RECIPIENT_SIGNED"
  ]
}
```

### Webhook Request Format

```http
POST https://yourapp.com/webhooks/esign
Content-Type: application/json
X-Webhook-Signature: sha256=abcd1234...
X-Webhook-Event: ENVELOPE_COMPLETED

{
  "eventType": "ENVELOPE_COMPLETED",
  "organizationId": "org-123",
  "userId": "user-456",
  "timestamp": "2026-02-22T10:30:00Z",
  "data": {
    "id": "env-789",
    "title": "Contract Review",
    "documentId": "doc-123",
    "completedAt": "2026-02-22T10:30:00Z",
    "signatureCount": 2
  }
}
```

### Verify Webhook Signature

```typescript
import crypto from 'crypto';

// In your webhook handler
const signature = req.headers['x-webhook-signature'];
const payload = JSON.stringify(req.body);
const secret = 'your-secret-key';

const expected = crypto
  .createHmac('sha256', secret)
  .update(payload)
  .digest('hex');

if (signature !== `sha256=${expected}`) {
  throw new UnauthorizedException('Invalid signature');
}
```

---

## 📊 Event Flow Examples

### Example 1: Document Upload
```
1. User uploads PDF
       ↓
2. DocumentsService.uploadDocument()
       ↓
3. File saved to S3/Azure
       ↓
4. Database record created
       ↓
5. eventEmitter.documentUploaded() ← EVENT EMITTED
       ↓
6. Internal: Extract PDF metadata (page count, etc.)
7. Internal: Log audit event
8. External: Notify registered webhooks
```

### Example 2: Complete Signing Flow
```
1. User creates envelope
       ↓
2. User adds recipients
       ↓
3. User clicks "Send"
       ↓
4. EnvelopesService.sendEnvelope()
       ↓
5. Status: DRAFT → SENT
       ↓
6. eventEmitter.envelopeSent() ← EVENT EMITTED
       ↓
7. Internal: Send invitation emails
8. Internal: Log audit events
9. External: Notify webhook subscribers
       ↓
10. Recipient receives email with signing link
       ↓
11. Recipient signs document
       ↓
12. EnvelopesService.signDocument()
       ↓
13. eventEmitter.recipientSigned() ← EVENT EMITTED
       ↓
14. Internal: Log audit
15. Internal: Track analytics
16. External: Notify webhook
       ↓
17. Check if all signed...
       ↓
18. If YES: Status: SENT → COMPLETED
       ↓
19. eventEmitter.envelopeCompleted() ← EVENT EMITTED
       ↓
20. Internal: Send completion email
21. Internal: Log audit
22. Internal: Generate invoice
23. External: Notify webhook
```

---

## 🛠️ Implementing Internal Handlers

The hook system is designed so you can add handlers in your services:

### Example: Notifications Service Integration

```typescript
// In NotificationsService
@Injectable()
export class NotificationsService {
  constructor(
    private prisma: PrismaService,
    private httpService: HttpService,
    private configService: ConfigService,
  ) {}

  /**
   * Handler for internal webhook: SEND_ENVELOPE_REQUEST
   * Called automatically when ENVELOPE_SENT event fires
   */
  async handleEnvelopeSent(payload: WebhookEventPayload) {
    const { envelopeId, organizationId, data } = payload;
    
    // Get envelope details
    const envelope = await this.prisma.envelope.findUnique({
      where: { id: envelopeId },
      include: { document: true },
    });

    // Get all recipients
    const recipients = await this.prisma.recipient.findMany({
      where: { envelopeId },
    });

    // Send email to each recipient
    for (const recipient of recipients) {
      await this.sendEnvelopeInvitation({
        to: recipient.email,
        envelopeName: envelope.title,
        signingUrl: this.generateSigningUrl(envelope.id, recipient.email),
        documentName: envelope.document.fileName,
      });
    }
  }

  /**
   * Handler for internal webhook: SEND_COMPLETION_EMAIL
   * Called automatically when ENVELOPE_COMPLETED event fires
   */
  async handleEnvelopeCompleted(payload: WebhookEventPayload) {
    const { envelopeId, organizationId } = payload;

    // Get envelope details
    const envelope = await this.prisma.envelope.findUnique({
      where: { id: envelopeId },
      include: { 
        creator: true,
        signatures: true,
      },
    });

    // Send completion email to creator
    await this.sendCompletionEmail({
      to: envelope.creator.email,
      envelopeName: envelope.title,
      signatureCount: envelope.signatures.length,
      downloadUrl: this.generateDownloadUrl(envelope.id),
    });
  }
}
```

### Example: Audit Service Integration

```typescript
// In AuditService
@Injectable()
export class AuditService {
  constructor(private prisma: PrismaService) {}

  /**
   * Handler for internal webhook: LOG_AUDIT_EVENT
   * Called automatically when ANY event fires
   */
  async handleAuditLogging(payload: WebhookEventPayload) {
    const { eventType, organizationId, userId, data } = payload;

    await this.prisma.auditLog.create({
      data: {
        organizationId,
        userId: userId || 'SYSTEM',
        eventType: `WEBHOOK_${eventType}`,
        description: `Event: ${eventType}`,
        metadata: {
          eventType,
          data: JSON.stringify(data),
          timestamp: new Date(),
        },
      },
    });
  }
}
```

---

## 🚀 Activation Checklist

- [ ] EventModule imported in AppModule
- [ ] EventEmitterService injected in services that emit events
- [ ] Event emissions added to key services (Envelopes, Documents, Memberships)
- [ ] Internal handlers implemented in Notifications, Audit, Analytics services
- [ ] External webhook endpoints documented for customers
- [ ] Webhook signature verification implemented
- [ ] Webhook retry logic tested
- [ ] Event logging verified in audit trail
- [ ] Customer webhook registration API working

---

## 💡 Key Benefits

| Feature | Benefit |
|---------|---------|
| **No WebSocket** | Reduces infrastructure costs and complexity |
| **Event-Driven** | Decouples services, enables async processing |
| **Audit Trail** | All events logged for compliance |
| **Extensible** | Easy to add new event types or handlers |
| **Reliable** | Webhook retry logic ensures delivery |
| **Secure** | HMAC-SHA256 signatures for verification |
| **Flexible** | Internal and external webhooks integrated |

---

## 🔗 Integration Points

### When to Emit Events

| Service | Event | Timing |
|---------|-------|--------|
| **EnvelopesService** | ENVELOPE_SENT | After DB update |
| **EnvelopesService** | RECIPIENT_SIGNED | After signature created |
| **EnvelopesService** | ENVELOPE_COMPLETED | When all signed |
| **DocumentsService** | DOCUMENT_UPLOADED | After S3 upload |
| **MembershipsService** | MEMBER_INVITED | After invite created |
| **AuthService** | USER_REGISTERED | After user created |
| **BillingService** | SUBSCRIPTION_CREATED | After sub created |

---

## 📞 Support

For questions or issues:
1. Check webhook logs in audit trail
2. Verify webhook secret matches customer's secret
3. Test signature verification
4. Check event payload format matches docs

---

**Next Step:** Wire up email notification handlers in NotificationsService to respond to internal webhook events!
