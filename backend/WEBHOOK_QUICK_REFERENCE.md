# Webhook Quick Reference

## 🚀 Quick Start

### Emit an Event

```typescript
import { EventEmitterService } from '@common/services/event-emitter.service';

@Injectable()
export class MyService {
  constructor(private eventEmitter: EventEmitterService) {}

  async myMethod() {
    // Use convenience methods (recommended)
    await this.eventEmitter.envelopeSent(organizationId, userId, {
      id: envelope.id,
      recipientCount: recipients.length,
    });
  }
}
```

### Full Event Emission

```typescript
await this.eventEmitter.emit(
  WebhookEventType.DOCUMENT_UPLOADED,
  organizationId,
  userId,
  { fileName: 'contract.pdf', size: 1024 },
  { documentId: 'doc-123' }
);
```

---

## 📌 Most Common Events

### Envelope Signing Workflow

```typescript
// 1. Envelope is sent
await this.eventEmitter.envelopeSent(organizationId, userId, {
  id: envelope.id,
  recipientCount: 2,
});
// → Triggers: Send emails to recipients

// 2. Recipient signs
await this.eventEmitter.recipientSigned(organizationId, userId, {
  envelopeId: envelope.id,
  recipientEmail: 'john@example.com',
});
// → Triggers: Log audit, check if complete

// 3. All signed - completion
await this.eventEmitter.envelopeCompleted(organizationId, userId, {
  id: envelope.id,
  signatureCount: 2,
});
// → Triggers: Send completion email
```

### Document Upload

```typescript
await this.eventEmitter.documentUploaded(organizationId, userId, {
  id: document.id,
  fileName: 'invoice.pdf',
});
// → Triggers: Extract metadata, log audit
```

### Member Invitation

```typescript
await this.eventEmitter.memberInvited(organizationId, userId, {
  memberId: membership.id,
  email: 'jane@example.com',
});
// → Triggers: Send invitation email, log audit
```

---

## 🎯 Available Convenience Methods

```typescript
this.eventEmitter.userRegistered(orgId, userId, data)
this.eventEmitter.documentUploaded(orgId, userId, data)
this.eventEmitter.envelopeSent(orgId, userId, data)
this.eventEmitter.recipientSigned(orgId, userId, data)
this.eventEmitter.envelopeCompleted(orgId, userId, data)
this.eventEmitter.envelopeDeclined(orgId, userId, data)
this.eventEmitter.memberInvited(orgId, userId, data)
this.eventEmitter.memberAccepted(orgId, userId, data)
this.eventEmitter.subscriptionCreated(orgId, userId, data)
this.eventEmitter.templateCreated(orgId, userId, data)
this.eventEmitter.organizationCreated(orgId, userId, data)
this.eventEmitter.userProfileUpdated(orgId, userId, data)
this.eventEmitter.documentDeleted(orgId, userId, data)
this.eventEmitter.paymentReceived(orgId, userId, data)
```

---

## 🔄 What Happens Automatically

When you emit an event:

1. **Immediate (Sync)**
   - Internal webhook handlers execute
   - Audit log created
   - Notifications sent

2. **Async (Fire & Forget)**
   - External webhooks dispatched
   - Retries scheduled if failed

3. **No Exception Bubbling**
   - Webhook dispatch won't fail your business logic
   - Errors logged but not thrown

---

## 💾 Event Payload Structure

```typescript
{
  eventType: "ENVELOPE_COMPLETED",
  organizationId: "org-123",
  userId: "user-456",
  timestamp: "2026-02-22T10:30:00Z",
  documentId?: "doc-789",
  envelopeId?: "env-789",
  templateId?: "tpl-789",
  memberId?: "mem-789",
  subscriptionId?: "sub-789",
  data: {
    // Event-specific data
  }
}
```

---

## 📊 Event Types

```typescript
// Auth & Users
USER_REGISTERED
USER_SIGNED_IN
USER_PASSWORD_RESET
USER_PROFILE_UPDATED

// Organizations
ORGANIZATION_CREATED
ORGANIZATION_UPDATED
ORGANIZATION_DELETED

// Documents
DOCUMENT_UPLOADED
DOCUMENT_VERSIONED
DOCUMENT_DELETED
DOCUMENT_SHARED

// Templates
TEMPLATE_CREATED
TEMPLATE_UPDATED
TEMPLATE_DELETED

// Envelopes (Most Important)
ENVELOPE_CREATED
ENVELOPE_SENT          ← Sends emails
ENVELOPE_VIEWED
RECIPIENT_SIGNED
ENVELOPE_COMPLETED     ← Sends completion email
ENVELOPE_DECLINED
ENVELOPE_EXPIRED
ENVELOPE_VOIDED

// Memberships
MEMBER_INVITED
MEMBER_ACCEPTED
MEMBER_ROLE_UPDATED
MEMBER_REMOVED

// Billing
SUBSCRIPTION_CREATED
SUBSCRIPTION_UPDATED
SUBSCRIPTION_CANCELLED
PAYMENT_RECEIVED
```

---

## 🔌 Internal Handler Routes

```typescript
// Notifications
SEND_INVITATION_EMAIL → Send invite
SEND_ENVELOPE_REQUEST → Send signing request
SEND_REMINDER → Send follow-up
SEND_COMPLETION_EMAIL → Send all-signed
SEND_PASSWORD_RESET → Send password reset

// Analytics
TRACK_EVENT → Log metrics

// Audit
LOG_AUDIT_EVENT → Create audit log

// Future
EXTRACT_PDF_METADATA → Get page count, etc.
GENERATE_INVOICE → Create invoice
PROCESS_SIGNATURE → Digital signature ops
```

---

## ✅ Integration Checklist

When adding webhook support to a service:

- [ ] Import `EventEmitterService`
- [ ] Add to module `imports: [EventModule]`
- [ ] Inject in constructor
- [ ] Call `eventEmitter.eventName()` after state change
- [ ] Use try-catch to prevent webhook errors breaking logic
- [ ] Test that event is emitted and logged

---

## 🧪 Testing Events

```typescript
// In your test
const mockEventEmitter = {
  envelopeSent: jest.fn(),
};

const service = new EnvelopesService(
  mockPrisma,
  mockEventEmitter as any,
);

await service.sendEnvelope(...);

expect(mockEventEmitter.envelopeSent).toHaveBeenCalledWith(
  organizationId,
  userId,
  expect.any(Object),
);
```

---

## 📝 Example: Emails on Envelope Sent

```typescript
// envelopes.service.ts
async sendEnvelope(envelopeId, orgId, userId) {
  // ... validation ...
  
  const envelope = await this.prisma.envelope.update({
    where: { id: envelopeId },
    data: { status: 'SENT' },
  });

  // Emit event → triggers email
  await this.eventEmitter.envelopeSent(orgId, userId, {
    id: envelope.id,
    recipientCount: recipients.length,
  });

  return envelope;
}
```

When `envelopeSent` is emitted:
1. NotificationsService.handleEnvelopeSent() runs
2. Emails sent to all recipients
3. Audit log created
4. External webhooks notified

---

## 🚫 Error Handling

```typescript
// Webhooks won't fail your business logic
await this.eventEmitter.envelopeSent(orgId, userId, data)
  .catch((error) => {
    // Log error but don't throw
    console.error('Webhook dispatch error:', error);
  });

// Your sendEnvelope() still completes successfully
return updatedEnvelope;
```

---

## 📚 Full Documentation

See [WEBHOOK_INTEGRATION.md](WEBHOOK_INTEGRATION.md) for:
- Complete event flows
- Internal handler implementation
- External webhook setup
- Customer integration guide
