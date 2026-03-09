# Webhook System - Real-World Examples

## 📧 Example 1: Sending Envelope Triggers Emails

### What Happens

```
Frontend: User clicks "Send"
         ↓
Backend: POST /api/v1/envelopes/{id}/send
         ↓
Controller forwards to Service
         ↓
Service:
  1. Validates user can send
  2. Updates DB: status DRAFT → SENT
  3. Updates recipients: status SENT
  4. Emits: eventEmitter.envelopeSent()
         ↓
Webhook Orchestrator:
  1. Internal: Send emails
     ├─ For each recipient:
     │  ├─ Get signing URL (valid 30 days)
     │  ├─ Build HTML email
     │  └─ Send via Gmail SMTP
     └─ Result: All recipients get email
  
  2. Internal: Log audit
     ├─ Record event type
     ├─ Record org, user, timestamp
     └─ Save to AuditLog table
  
  3. External: Notify webhooks
     └─ Call any registered webhook endpoints
         ↓
Returns to user: 200 OK (emails sending in background)
```

### Code Implementation

**In EnvelopesService:**
```typescript
async sendEnvelope(envelopeId: string, organizationId: string, userId: string) {
  // ... validation...
  
  const updatedEnvelope = await this.prisma.envelope.update({
    where: { id: envelopeId },
    data: { status: 'SENT' },
  });

  await this.prisma.recipient.updateMany({
    where: { envelopeId },
    data: { status: 'SENT' },
  });

  // 🔥 This single line triggers emails!
  await this.eventEmitter.envelopeSent(organizationId, userId, {
    id: updatedEnvelope.id,
    title: updatedEnvelope.title,
    recipientCount: recipients.length,
    recipients: recipients.map(r => ({ 
      email: r.email, 
      name: r.fullName 
    })),
  });

  return updatedEnvelope; // Response sent immediately
}
```

**Email Handler (Internal Webhook):**
```typescript
// NotificationsService - receives the event automatically
async handleEnvelopeSent(payload: WebhookEventPayload) {
  const { envelopeId, organizationId, data } = payload;
  
  // Get envelope
  const envelope = await this.prisma.envelope.findUnique({
    where: { id: envelopeId },
    include: { document: true },
  });

  // Send to each recipient
  for (const recipient of data.recipients) {
    const signingUrl = `https://app.example.com/sign/${envelopeId}/${recipient.email}`;
    
    await this.sendCustomEmail({
      to: recipient.email,
      subject: `Sign: ${envelope.title}`,
      template: 'envelope-request',
      variables: {
        recipientName: recipient.name,
        envelopeName: envelope.title,
        signingUrl,
        expiryDays: 30,
      },
    });
  }
}
```

### Result

✅ Recipients receive emails
✅ Audit log created
✅ User gets response immediately
✅ All without WebSocket overhead

---

## ✍️ Example 2: Recipient Signs - Auto-Completes Envelope

### What Happens

```
Frontend: Recipient submits signature
         ↓
Backend: POST /api/v1/envelopes/{id}/sign
         ↓
Service:
  1. Validates recipient exists
  2. Creates Signature record
  3. Updates Recipient: status SIGNED
  4. Counts remaining signers
  5. If 0 remaining:
     a. Update Envelope: SENT → COMPLETED
     b. Emit: eventEmitter.envelopeCompleted()
         ↓
Webhook Orchestrator detects ENVELOPE_COMPLETED:
  1. Internal: Send completion email
     ├─ Email to all recipients
     ├─ Email to envelope creator
     └─ Include download link
  
  2. Internal: Generate invoice
     └─ If subscription exists
  
  3. Internal: Log audit
     └─ Record completion event
  
  4. External: Notify webhooks
     └─ Call customer webhooks
         ↓
Returns: { signature: {...}, status: "COMPLETED" }
```

### Code Implementation

**In EnvelopesService.signDocument():**
```typescript
async signDocument(
  envelopeId: string,
  organizationId: string,
  signatureDto: SignDocumentDto,
  userId: string,
) {
  // ... validation ...

  // Create signature
  const signature = await this.prisma.signature.create({
    data: {
      organizationId,
      envelopeId,
      documentId: envelope.documentId,
      recipientEmail: signatureDto.recipientEmail,
      signatureData: signatureDto.signatureData,
      signatureType: signatureDto.signatureType,
      pageNumber: signatureDto.pageNumber,
      positionX: signatureDto.positionX,
      positionY: signatureDto.positionY,
      signedAt: new Date(),
    },
  });

  // Update recipient as signed
  await this.prisma.recipient.update({
    where: { id: recipient.id },
    data: {
      status: 'SIGNED',
      signedAt: new Date(),
    },
  });

  // 🔥 Emit: Someone signed!
  await this.eventEmitter.recipientSigned(organizationId, userId, {
    envelopeId,
    documentId: envelope.documentId,
    recipientEmail: signatureDto.recipientEmail,
    signatureType: signatureDto.signatureType,
  });

  // Check if all signed
  const remainingRecipients = await this.prisma.recipient.count({
    where: {
      envelopeId,
      status: { not: 'SIGNED' },
    },
  });

  if (remainingRecipients === 0) {
    // All signed! Complete the envelope
    const completedEnvelope = await this.prisma.envelope.update({
      where: { id: envelopeId },
      data: {
        status: 'COMPLETED',
        completedAt: new Date(),
      },
    });

    // 🔥 Emit: Sign workflow complete!
    await this.eventEmitter.envelopeCompleted(organizationId, userId, {
      id: completedEnvelope.id,
      title: completedEnvelope.title,
      completedAt: completedEnvelope.completedAt,
      signatureCount: await this.prisma.signature.count({
        where: { envelopeId },
      }),
    });
  }

  return signature;
}
```

**Completion Handler:**
```typescript
// NotificationsService
async handleEnvelopeCompleted(payload: WebhookEventPayload) {
  const { envelopeId, organizationId, data } = payload;
  
  // Get full envelope
  const envelope = await this.prisma.envelope.findUnique({
    where: { id: envelopeId },
    include: {
      creator: true,
      document: true,
      recipients: true,
      signatures: true,
    },
  });

  // Send to creator
  await this.sendCustomEmail({
    to: envelope.creator.email,
    subject: `✅ ${envelope.title} - All Signed`,
    template: 'envelope-completed',
    variables: {
      envelopeName: envelope.title,
      signatureCount: envelope.signatures.length,
      downloadUrl: this.generateDownloadUrl(envelope.id),
      completedAt: data.completedAt,
    },
  });

  // Send to all recipients
  for (const signature of envelope.signatures) {
    await this.sendCustomEmail({
      to: signature.recipientEmail,
      subject: `✅ ${envelope.title} - Complete`,
      template: 'envelope-completion-notice',
      variables: {
        envelopeName: envelope.title,
        completedAt: data.completedAt,
      },
    });
  }
}

// BillingService (generates invoice)
async handlePaymentOrCompletion(payload: WebhookEventPayload) {
  if (payload.eventType === 'ENVELOPE_COMPLETED') {
    // Check if we should generate invoice
    const subscription = await this.prisma.subscription.findUnique({
      where: { organizationId: payload.organizationId },
    });

    if (subscription?.plan === 'PAY_PER_USE') {
      // Generate invoice for this signing
      await this.generateInvoice({
        organizationId: payload.organizationId,
        type: 'ENVELOPE_COMPLETED',
        amount: 0.50, // $0.50 per completed envelope
        reference: payload.envelopeId,
      });
    }
  }
}
```

### Result

✅ All recipients and sender get emails
✅ Workflow auto-completes
✅ Invoice generated if pay-per-use
✅ Audit logged
✅ No manual intervention needed

---

## 👥 Example 3: Invite Member Sends Email

### What Happens

```
Admin: POST /api/v1/memberships/invite
Body: { email: "john@company.com", role: "MEMBER" }
         ↓
Service:
  1. Check if user exists
  2. If not exist: Create user
  3. Create Membership record (role: MEMBER)
  4. Emit: eventEmitter.memberInvited()
         ↓
Webhook Orchestrator:
  1. Internal: Send invitation
     ├─ Generate acceptance token (7-day expiry)
     ├─ Build invitation email
     └─ Send email with link
  
  2. Internal: Log audit
     └─ Record invitation event
         ↓
Returns: 201 Created { membership: {...} }
         ↓
Result: john@company.com receives invitation email
```

### Code Implementation

**MembershipsService:**
```typescript
async inviteMember(
  organizationId: string,
  userId: string, // admin doing invite
  inviteDto: InviteMemberDto
) {
  // Check if user exists
  let invitedUser = await this.prisma.user.findUnique({
    where: { email: inviteDto.email },
  });

  // Create user if not exists
  if (!invitedUser) {
    invitedUser = await this.prisma.user.create({
      data: {
        email: inviteDto.email,
        password: '', // Will be set on first login
        status: 'INVITED',
      },
    });
  }

  // Create membership
  const membership = await this.prisma.membership.create({
    data: {
      organizationId,
      userId: invitedUser.id,
      role: inviteDto.role,
      invitedBy: userId,
      invitedAt: new Date(),
    },
  });

  // 🔥 Emit: Member invited!
  await this.eventEmitter.memberInvited(organizationId, userId, {
    memberId: membership.id,
    email: invitedUser.email,
    role: inviteDto.role,
  });

  return membership;
}
```

**Invitation Handler:**
```typescript
// NotificationsService
async handleMemberInvited(payload: WebhookEventPayload) {
  const { organizationId, data } = payload;
  
  // Get org details
  const org = await this.prisma.organization.findUnique({
    where: { id: organizationId },
  });

  // Generate 7-day invite link
  const inviteToken = this.utilsService.generateInviteToken(
    organizationId,
    data.email,
    7 // 7 days
  );

  const acceptLink = `https://app.example.com/invite/${inviteToken}`;

  // Send invitation
  await this.sendCustomEmail({
    to: data.email,
    subject: `Join ${org.name} on E-Sign`,
    template: 'member-invitation',
    variables: {
      senderName: payload.userId, // Could look up sender name
      orgName: org.name,
      role: data.role,
      acceptLink,
      expiryDays: 7,
    },
  });
}
```

### Result

✅ john@company.com receives invitation
✅ Link is time-limited (7 days)
✅ User can click to accept and set password
✅ Admin has audit trail
✅ No manual email sending needed

---

## 📊 Example 4: Customer Webhook Integration

### What Happens

```
Customer: Registers webhook
POST /api/v1/webhooks
{
  "url": "https://customer.com/esign-events",
  "secret": "secret_key_123",
  "eventTypes": ["ENVELOPE_COMPLETED", "RECIPIENT_SIGNED"]
}
         ↓
Backend: Any event in eventTypes is dispatched
         ↓
When envelope completes:
  1. WebhookOrchestratorService detects event
  2. Finds all webhooks for this org
  3. For each webhook:
     a. Generate HMAC-SHA256 signature
     b. POST to webhook URL
     c. Include signature header
     d. Log attempt (success/failure)
     e. Schedule retry if failed
         ↓
Customer receives:
POST https://customer.com/esign-events
Headers:
  X-Webhook-Signature: sha256=abcd1234...
  X-Webhook-Event: ENVELOPE_COMPLETED
  Content-Type: application/json

Body: {
  "eventType": "ENVELOPE_COMPLETED",
  "organizationId": "org-123",
  "userId": "user-456",
  "timestamp": "2026-02-22T10:30:00Z",
  "envelopeId": "env-789",
  "data": {
    "id": "env-789",
    "title": "Partnership Agreement",
    "completedAt": "2026-02-22T10:30:00Z",
    "signatureCount": 3
  }
}
         ↓
Customer verifies: crypto.createHmac('sha256', their_secret)...
         ↓
Customer triggers: Integration with their system
├─ CRM: Update deal status to "Signed"
├─ Accounting: Create revenue record
└─ Notification: Slack message to team
```

### Customer-Side Implementation

**Node.js Example:**
```javascript
// Customer's webhook endpoint
const express = require('express');
const crypto = require('crypto');
const app = express();

app.post('/webhooks/esign', (req, res) => {
  // 1. Verify signature
  const signature = req.headers['x-webhook-signature'];
  const payload = JSON.stringify(req.body);
  const secret = process.env.ESIGN_WEBHOOK_SECRET;

  const expected = crypto
    .createHmac('sha256', secret)
    .update(payload)
    .digest('hex');

  if (signature !== `sha256=${expected}`) {
    return res.status(401).send('Invalid signature');
  }

  // 2. Handle event
  const { eventType, data } = req.body;

  if (eventType === 'ENVELOPE_COMPLETED') {
    console.log(`✅ ${data.title} completed!`);
    
    // Update CRM
    crm.deals.update(data.dealId, {
      status: 'SIGNED',
      completedAt: data.completedAt,
    });

    // Notify team
    slack.send(`#deals`, 
      `Great news! ${data.title} has been signed by all parties!`);
  }

  return res.status(200).send({ ok: true });
});

app.listen(3000);
```

---

## 🔄 Example 5: Retry Logic in Action

### What Happens

```
Event: ENVELOPE_COMPLETED
       ↓
Webhook registered: https://customer.com/webhook
       ↓
1st attempt: POST → Timeout (customer server slow)
  └─ Schedule retry in 5 minutes
     ↓
5 minutes later:
2nd attempt: POST → 503 Service Unavailable
  └─ Schedule retry in 10 minutes
     ↓
10 minutes later:
3rd attempt: POST → 404 Not Found
  └─ Schedule retry in 20 minutes
     ↓
20 minutes later:
4th attempt: POST → 200 OK ✅
  └─ Webhook delivered successfully!
```

### Database Records

```
webhooks table:
├─ id: webhook_123
├─ organizationId: org_456
├─ url: https://customer.com/webhook
├─ isActive: true
├─ retryCount: 3
├─ nextRetryAt: NULL (delivered!)
└─ lastError: NULL

webhook_logs table:
├─ id: 1, status: FAILED, statusCode: 408, error: Timeout
├─ id: 2, status: FAILED, statusCode: 503, error: Service Unavailable
├─ id: 3, status: FAILED, statusCode: 404, error: Not Found
└─ id: 4, status: DELIVERED, statusCode: 200, error: NULL
```

---

## 🎯 Summary

These examples show how the webhook system:

✅ **Eliminates manual email sending**
✅ **Automatically completes workflows**
✅ **Provides customer integrations**
✅ **Handles failures gracefully**
✅ **Creates audit trails**
✅ **Works asynchronously**
✅ **Scales without WebSocket overhead**

**All without any WebSocket complexity!** 🚀
