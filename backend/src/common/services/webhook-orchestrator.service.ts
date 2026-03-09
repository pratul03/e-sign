import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { PrismaService } from '@modules/prisma';
import { WebhookEventPayload, WebhookEventType, INTERNAL_WEBHOOK_ROUTES } from '../events/webhook.events';
import * as crypto from 'crypto';
import { AxiosError } from 'axios';

/**
 * WebhookOrchestratorService
 * 
 * Central event dispatcher that:
 * 1. Triggers internal webhooks (inter-process communication)
 * 2. Dispatches external webhooks (customer integrations)
 * 3. Maintains event log for auditability
 * 4. Handles retry logic for failed deliveries
 */
@Injectable()
export class WebhookOrchestratorService {
  private readonly logger = new Logger(WebhookOrchestratorService.name);

  constructor(
    private httpService: HttpService,
    private prisma: PrismaService,
  ) {}

  /**
   * Main event dispatcher - triggers both internal and external webhooks
   * Should be called whenever an important event occurs in the system
   */
  async dispatchEvent(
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
    const eventPayload: WebhookEventPayload = {
      eventType,
      organizationId,
      userId,
      timestamp: new Date(),
      data,
      ...relatedIds,
    };

    this.logger.debug(`Dispatching event: ${eventType} for org: ${organizationId}`);

    try {
      // 1. Trigger internal webhooks (immediate, synchronous)
      await this.dispatchInternalWebhooks(eventPayload);

      // 2. Dispatch to external webhooks (async, can fail gracefully)
      await this.dispatchExternalWebhooks(eventPayload);

      // 3. Log the event
      await this.logWebhookEvent(eventPayload, 'SUCCESS');
    } catch (error) {
      this.logger.error(`Error dispatching event ${eventType}:`, error);
      await this.logWebhookEvent(eventPayload, 'FAILED');
    }
  }

  /**
   * Internal webhooks - for inter-process communication within the system
   * These are called synchronously and are critical to system function
   */
  private async dispatchInternalWebhooks(payload: WebhookEventPayload): Promise<void> {
    const handlers: Promise<void>[] = [];

    switch (payload.eventType) {
      // When envelope is sent, notify recipients
      case WebhookEventType.ENVELOPE_SENT:
        handlers.push(this.invokeInternalHandler(INTERNAL_WEBHOOK_ROUTES.SEND_ENVELOPE_REQUEST, payload));
        break;

      // When recipient signs, update envelope and log audit
      case WebhookEventType.RECIPIENT_SIGNED:
        handlers.push(this.invokeInternalHandler(INTERNAL_WEBHOOK_ROUTES.LOG_AUDIT_EVENT, payload));
        handlers.push(this.invokeInternalHandler(INTERNAL_WEBHOOK_ROUTES.TRACK_EVENT, payload));
        break;

      // When envelope completes, generate audit and notify
      case WebhookEventType.ENVELOPE_COMPLETED:
        handlers.push(this.invokeInternalHandler(INTERNAL_WEBHOOK_ROUTES.LOG_AUDIT_EVENT, payload));
        handlers.push(this.invokeInternalHandler(INTERNAL_WEBHOOK_ROUTES.SEND_COMPLETION_EMAIL, payload));
        handlers.push(this.invokeInternalHandler(INTERNAL_WEBHOOK_ROUTES.TRACK_EVENT, payload));
        break;

      // When member invited, notify and log
      case WebhookEventType.MEMBER_INVITED:
        handlers.push(this.invokeInternalHandler(INTERNAL_WEBHOOK_ROUTES.SEND_INVITATION_EMAIL, payload));
        handlers.push(this.invokeInternalHandler(INTERNAL_WEBHOOK_ROUTES.LOG_AUDIT_EVENT, payload));
        break;

      // When document uploaded, try to extract metadata
      case WebhookEventType.DOCUMENT_UPLOADED:
        handlers.push(this.invokeInternalHandler(INTERNAL_WEBHOOK_ROUTES.LOG_AUDIT_EVENT, payload));
        handlers.push(this.invokeInternalHandler(INTERNAL_WEBHOOK_ROUTES.EXTRACT_PDF_METADATA, payload));
        break;

      // When subscription created, log and send confirmation
      case WebhookEventType.SUBSCRIPTION_CREATED:
        handlers.push(this.invokeInternalHandler(INTERNAL_WEBHOOK_ROUTES.LOG_AUDIT_EVENT, payload));
        handlers.push(this.invokeInternalHandler(INTERNAL_WEBHOOK_ROUTES.GENERATE_INVOICE, payload));
        break;

      // Default logging for all events
      default:
        handlers.push(this.invokeInternalHandler(INTERNAL_WEBHOOK_ROUTES.LOG_AUDIT_EVENT, payload));
    }

    // Execute all internal handlers in parallel
    await Promise.allSettled(handlers);
  }

  /**
   * External webhooks - for customer-configured integrations
   * These are async and can be retried if they fail
   */
  private async dispatchExternalWebhooks(payload: WebhookEventPayload): Promise<void> {
    try {
      // Find all external webhooks registered for this organization
      const webhooks = await this.prisma.webhook.findMany({
        where: {
          organizationId: payload.organizationId,
          isActive: true,
          eventType: payload.eventType as any,
        },
      });

      this.logger.debug(`Found ${webhooks.length} webhooks for ${payload.eventType}`);

      // Dispatch to each webhook asynchronously
      for (const webhook of webhooks) {
        this.dispatchToWebhook(webhook.id, webhook.url, webhook.secret || '', payload).catch((error) => {
          this.logger.warn(`Failed to dispatch webhook ${webhook.id}:`, error.message);
          // Don't throw - external webhooks are not critical
        });
      }
    } catch (error) {
      this.logger.error('Error dispatching external webhooks:', error);
    }
  }

  /**
   * Dispatch event to a single external webhook with signature verification
   */
  private async dispatchToWebhook(
    webhookId: string,
    url: string,
    secret: string,
    payload: WebhookEventPayload,
  ): Promise<void> {
    if (!url) return;
    const signature = this.generateSignature(JSON.stringify(payload), secret);

    try {
      const response = await this.httpService.axiosRef.post(url, payload, {
        headers: {
          'X-Webhook-Signature': signature,
          'X-Webhook-Event': payload.eventType,
          'Content-Type': 'application/json',
        },
        timeout: 5000,
      });

      // Log successful dispatch
      await this.logWebhookDispatch(webhookId, payload.eventType, response.status, null);
    } catch (error) {
      const axiosError = error as AxiosError;
      const errorMessage = (axiosError.response?.data as any)?.message || axiosError.message;
      const status = axiosError.response?.status || 0;

      // Log failed dispatch
      await this.logWebhookDispatch(webhookId, payload.eventType, status, errorMessage as string);

      // Schedule retry if this wasn't a client error
      if (!axiosError.response || axiosError.response.status >= 500) {
        await this.scheduleWebhookRetry(webhookId, payload.eventType);
      }
    }
  }

  /**
   * Invoke internal webhook handler
   * In a real system, this could be:
   * 1. Direct function call
   * 2. Message queue (RabbitMQ, Redis)
   * 3. Async HTTP call to internal service
   * For now, we'll use direct handlers
   */
  private async invokeInternalHandler(
    handlerRoute: string,
    payload: WebhookEventPayload,
  ): Promise<void> {
    this.logger.debug(`Invoking internal handler: ${handlerRoute}`);

    // Route to appropriate handler
    if (handlerRoute === INTERNAL_WEBHOOK_ROUTES.SEND_ENVELOPE_REQUEST) {
      // This would be injected from NotificationsService
      // notificationsService.sendEnvelopeInvitation(payload)
    } else if (handlerRoute === INTERNAL_WEBHOOK_ROUTES.LOG_AUDIT_EVENT) {
      // This would be injected from AuditService
      // auditService.logEvent(...)
    } else if (handlerRoute === INTERNAL_WEBHOOK_ROUTES.SEND_COMPLETION_EMAIL) {
      // notificationsService.sendCompletionEmail(payload)
    }

    // Handlers would be implemented based on your architecture
    // For now, just acknowledge the dispatch
  }

  /**
   * Generate HMAC-SHA256 signature for webhook security
   */
  private generateSignature(payload: string, secret: string): string {
    return crypto.createHmac('sha256', secret).update(payload).digest('hex');
  }

  /**
   * Schedule a retry for failed webhook delivery
   */
  private async scheduleWebhookRetry(webhookId: string, eventType: string): Promise<void> {
    const nextRetryAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes from now

    // Get current retry count
    const webhook = await this.prisma.webhook.findUnique({
      where: { id: webhookId },
      select: { retryCount: true },
    });

    // Only retry up to 5 times
    if (!webhook || webhook.retryCount >= 5) {
      await this.prisma.webhook.update({
        where: { id: webhookId },
        data: {
          isActive: false,
          lastError: 'Max retries exceeded',
        },
      });
      return;
    }

    // Update retry info
    await this.prisma.webhook.update({
      where: { id: webhookId },
      data: {
        nextRetryAt,
        retryCount: webhook.retryCount + 1,
      },
    });

    this.logger.debug(`Scheduled retry for webhook ${webhookId} at ${nextRetryAt}`);
  }

  /**
   * Log webhook event for auditing
   */
  private async logWebhookEvent(
    payload: WebhookEventPayload,
    status: 'SUCCESS' | 'FAILED',
  ): Promise<void> {
    try {
      await this.prisma.auditLog.create({
        data: {
          organizationId: payload.organizationId,
          userId: payload.userId,
          eventType: 'WEBHOOK_DISPATCH',
          action: `${payload.eventType} - ${status}`,
          details: {
            eventType: payload.eventType,
            status,
            payload: JSON.stringify(payload),
          },
        },
      });
    } catch (error) {
      this.logger.error('Failed to log webhook event:', error);
    }
  }

  /**
   * Log individual webhook dispatch attempt
   */
  private async logWebhookDispatch(
    webhookId: string,
    eventType: WebhookEventType,
    statusCode: number,
    errorMessage: string | null,
  ): Promise<void> {
    try {
      await this.prisma.webhookLog.create({
        data: {
          webhookId,
          eventType: eventType as any,
          payload: {},
          statusCode,
          error: errorMessage,
        },
      });
    } catch (error) {
      this.logger.error('Failed to log webhook dispatch:', error);
    }
  }
}
