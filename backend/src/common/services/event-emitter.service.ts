import { Injectable } from '@nestjs/common';
import { WebhookEventType } from '../events/webhook.events';
import { WebhookOrchestratorService } from './webhook-orchestrator.service';

/**
 * EventEmitterService
 * 
 * Facade/wrapper around WebhookOrchestratorService
 * Makes it easy for any service to emit events
 * 
 * Usage in other services:
 * ```
 * this.eventEmitter.emit(
 *   WebhookEventType.DOCUMENT_UPLOADED,
 *   organizationId,
 *   userId,
 *   { fileName: 'invoice.pdf', size: 1024 }
 * );
 * ```
 */
@Injectable()
export class EventEmitterService {
  constructor(private webhookOrchestrator: WebhookOrchestratorService) {}

  /**
   * Emit an event throughout the system
   * This triggers both internal and external webhooks
   */
  async emit(
    eventType: WebhookEventType,
    organizationId: string,
    userId: string | undefined,
    data: Record<string, any>,
    relatedIds?: {
      documentId?: string;
      envelopeId?: string;
      templateId?: string;
      memberId?: string;
      subscriptionId?: string;
    },
  ): Promise<void> {
    return this.webhookOrchestrator.dispatchEvent(eventType, organizationId, userId, data, relatedIds);
  }

  // Convenience methods for common events

  async userRegistered(organizationId: string, userId: string, userData: any) {
    return this.emit(WebhookEventType.USER_REGISTERED, organizationId, userId, userData);
  }

  async documentUploaded(organizationId: string, userId: string, documentData: any) {
    return this.emit(WebhookEventType.DOCUMENT_UPLOADED, organizationId, userId, documentData, {
      documentId: documentData.id,
    });
  }

  async envelopeSent(organizationId: string, userId: string, envelopeData: any) {
    return this.emit(WebhookEventType.ENVELOPE_SENT, organizationId, userId, envelopeData, {
      envelopeId: envelopeData.id,
    });
  }

  async recipientSigned(organizationId: string, userId: string | undefined, signatureData: any) {
    return this.emit(WebhookEventType.RECIPIENT_SIGNED, organizationId, userId, signatureData, {
      envelopeId: signatureData.envelopeId,
      documentId: signatureData.documentId,
    });
  }

  async envelopeCompleted(organizationId: string, userId: string | undefined, envelopeData: any) {
    return this.emit(WebhookEventType.ENVELOPE_COMPLETED, organizationId, userId, envelopeData, {
      envelopeId: envelopeData.id,
    });
  }

  async memberInvited(organizationId: string, userId: string, inviteData: any) {
    return this.emit(WebhookEventType.MEMBER_INVITED, organizationId, userId, inviteData, {
      memberId: inviteData.memberId,
    });
  }

  async subscriptionCreated(organizationId: string, userId: string, subscriptionData: any) {
    return this.emit(WebhookEventType.SUBSCRIPTION_CREATED, organizationId, userId, subscriptionData, {
      subscriptionId: subscriptionData.id,
    });
  }

  async templateCreated(organizationId: string, userId: string, templateData: any) {
    return this.emit(WebhookEventType.TEMPLATE_CREATED, organizationId, userId, templateData, {
      templateId: templateData.id,
    });
  }

  async organizationCreated(organizationId: string, userId: string, orgData: any) {
    return this.emit(WebhookEventType.ORGANIZATION_CREATED, organizationId, userId, orgData);
  }

  async userProfileUpdated(organizationId: string, userId: string, profileData: any) {
    return this.emit(WebhookEventType.USER_PROFILE_UPDATED, organizationId, userId, profileData);
  }

  async envelopeDeclined(organizationId: string, userId: string | undefined, envelopeData: any) {
    return this.emit(WebhookEventType.ENVELOPE_DECLINED, organizationId, userId, envelopeData, {
      envelopeId: envelopeData.id,
    });
  }

  async documentDeleted(organizationId: string, userId: string, documentData: any) {
    return this.emit(WebhookEventType.DOCUMENT_DELETED, organizationId, userId, documentData);
  }

  async memberAccepted(organizationId: string, userId: string, memberData: any) {
    return this.emit(WebhookEventType.MEMBER_ACCEPTED, organizationId, userId, memberData, {
      memberId: memberData.id,
    });
  }

  async paymentReceived(organizationId: string, userId: string | undefined, paymentData: any) {
    return this.emit(WebhookEventType.PAYMENT_RECEIVED, organizationId, userId, paymentData);
  }
}
