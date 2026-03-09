import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '@modules/prisma';
import * as crypto from 'crypto';
import axios, { AxiosError } from 'axios';
import { WebhookEventType } from '@prisma/client';

@Injectable()
export class WebhooksService {
  constructor(private prisma: PrismaService) {}

  async createWebhook(
    organizationId: string,
    url: string,
    eventType: WebhookEventType,
  ) {
    const secret = crypto.randomBytes(32).toString('hex');

    return this.prisma.webhook.create({
      data: {
        organizationId,
        url,
        eventType: eventType as WebhookEventType,
        secret,
      },
    });
  }

  async getWebhooks(organizationId: string) {
    return this.prisma.webhook.findMany({
      where: { organizationId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getWebhook(webhookId: string, organizationId: string) {
    const webhook = await this.prisma.webhook.findFirst({
      where: { id: webhookId, organizationId },
    });

    if (!webhook) {
      throw new NotFoundException('Webhook not found');
    }

    return webhook;
  }

  async updateWebhook(webhookId: string, organizationId: string, data: any) {
    const webhook = await this.getWebhook(webhookId, organizationId);

    return this.prisma.webhook.update({
      where: { id: webhookId },
      data,
    });
  }

  async deleteWebhook(webhookId: string, organizationId: string) {
    const webhook = await this.getWebhook(webhookId, organizationId);

    await this.prisma.webhook.delete({ where: { id: webhookId } });

    return { message: 'Webhook deleted successfully' };
  }

  async dispatchWebhook(eventType: WebhookEventType, organizationId: string, payload: any) {
    const webhooks = await this.prisma.webhook.findMany({
      where: { organizationId, eventType, isActive: true },
    });

    for (const webhook of webhooks) {
      // Create signature
      const signature = crypto
        .createHmac('sha256', webhook.secret || '')
        .update(JSON.stringify(payload))
        .digest('hex');

      try {
        await axios.post(webhook.url, payload, {
          headers: {
            'X-E-Sign-Signature': signature,
            'X-E-Sign-Event': eventType,
          },
          timeout: 10000,
        });
      } catch (error) {
        // Log failed attempt and schedule retry
        const axiosError = error as AxiosError;
        await this.prisma.webhookLog.create({
          data: {
            webhookId: webhook.id,
            eventType,
            payload,
            statusCode: axiosError.response?.status || 0,
            error: axiosError.message,
            nextRetryAt: new Date(Date.now() + 60000), // Retry in 1 minute
          },
        });
      }
    }
  }

  async getWebhookLogs(webhookId: string, organizationId: string) {
    // Verify webhook belongs to org
    await this.getWebhook(webhookId, organizationId);

    return this.prisma.webhookLog.findMany({
      where: { webhookId },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }
}
