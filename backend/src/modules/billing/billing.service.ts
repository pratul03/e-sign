import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '@modules/prisma';
import Stripe from 'stripe';
import { PlanType, SubscriptionStatus } from '@prisma/client';

@Injectable()
export class BillingService {
  private stripe: Stripe;

  constructor(
    private prisma: PrismaService,
    private configService: ConfigService,
  ) {
    const stripeKey = this.configService.get('STRIPE_SECRET_KEY') || '';
    this.stripe = new Stripe(stripeKey, {
      apiVersion: '2026-01-28.clover' as any,
    });
  }

  async createSubscription(organizationId: string, planType: PlanType) {
    const org = await this.prisma.organization.findUnique({
      where: { id: organizationId },
    });

    if (!org) {
      throw new NotFoundException('Organization not found');
    }

    // Create Stripe customer
    const customer = await this.stripe.customers.create({
      name: org.name || undefined,
      metadata: { organizationId },
    } as any);

    // Map plan types to Stripe price IDs
    const priceIds: Record<PlanType, string | undefined> = {
      FREE: undefined,
      STARTER: process.env.STRIPE_STARTER_PRICE_ID,
      PROFESSIONAL: process.env.STRIPE_PROFESSIONAL_PRICE_ID,
      ENTERPRISE: process.env.STRIPE_ENTERPRISE_PRICE_ID,
    };

    let subscription = null;

    if (priceIds[planType]) {
      subscription = await this.stripe.subscriptions.create({
        customer: customer.id,
        items: [{ price: priceIds[planType]! }],
      });
    }

    return this.prisma.subscription.create({
      data: {
        organizationId,
        planType: planType as PlanType,
        status: 'ACTIVE' as SubscriptionStatus,
        stripeCustomerId: customer.id,
        stripeSubscriptionId: subscription?.id || null,
        currentPeriodStart: new Date(),
        currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      },
    });
  }

  async getSubscription(organizationId: string) {
    const subscription = await this.prisma.subscription.findUnique({
      where: { organizationId },
    });

    if (!subscription) {
      throw new NotFoundException('Subscription not found');
    }

    return subscription;
  }

  async updateSubscriptionPlan(organizationId: string, newPlan: PlanType) {
    const subscription = await this.getSubscription(organizationId);

    // Update in Stripe if active subscription
    if (subscription.stripeSubscriptionId) {
      const priceIds: Record<PlanType, string | undefined> = {
        FREE: undefined,
        STARTER: process.env.STRIPE_STARTER_PRICE_ID,
        PROFESSIONAL: process.env.STRIPE_PROFESSIONAL_PRICE_ID,
        ENTERPRISE: process.env.STRIPE_ENTERPRISE_PRICE_ID,
      };

      await this.stripe.subscriptions.update(subscription.stripeSubscriptionId, {
        items: [
          {
            id: (await this.stripe.subscriptions.retrieve(subscription.stripeSubscriptionId))
              .items.data[0].id,
            price: priceIds[newPlan]!,
          },
        ],
      });
    }

    return this.prisma.subscription.update({
      where: { organizationId },
      data: { planType: newPlan },
    });
  }

  async cancelSubscription(organizationId: string) {
    const subscription = await this.getSubscription(organizationId);

    // Cancel in Stripe
    if (subscription.stripeSubscriptionId) {
      await (this.stripe.subscriptions as any).del(subscription.stripeSubscriptionId);
    }

    return this.prisma.subscription.update({
      where: { organizationId },
      data: {
        status: 'CANCELED' as SubscriptionStatus,
        canceledAt: new Date(),
      },
    });
  }

  async getPayments(organizationId: string, limit = 10, offset = 0) {
    const [payments, total] = await Promise.all([
      this.prisma.payment.findMany({
        where: { organizationId },
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: offset,
      }),
      this.prisma.payment.count({ where: { organizationId } }),
    ]);

    return { payments, total, limit, offset };
  }
}
