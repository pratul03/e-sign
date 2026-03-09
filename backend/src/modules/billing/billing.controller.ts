import { Controller, Get, Post, Put, UseGuards, Query, Body, Param } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery, ApiBody, ApiParam } from '@nestjs/swagger';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { Roles } from '@common/decorators/roles.decorator';
import { BillingService } from './billing.service';

@ApiTags('Billing')
@Controller({ path: 'billing', version: '1' })
@UseGuards(JwtAuthGuard)
@ApiBearerAuth('JWT')
export class BillingController {
  constructor(private billingService: BillingService) {}

  @Get('subscription')
  @ApiOperation({ summary: 'Get subscription', description: 'Retrieve subscription details for an organization' })
  @ApiQuery({ name: 'organizationId', description: 'ID of the organization', required: true })
  @ApiResponse({ status: 200, description: 'Subscription retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getSubscription(@Query('organizationId') organizationId: string) {
    return this.billingService.getSubscription(organizationId);
  }

  @Post('subscription')
  @Roles('OWNER', 'ADMIN')
  @ApiOperation({ summary: 'Create subscription', description: 'Create a new subscription for an organization' })
  @ApiQuery({ name: 'organizationId', description: 'ID of the organization', required: true })
  @ApiBody({ schema: { type: 'object', properties: { planType: { type: 'string', enum: ['BASIC', 'PROFESSIONAL', 'ENTERPRISE'] } } } })
  @ApiResponse({ status: 201, description: 'Subscription created successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async createSubscription(
    @Query('organizationId') organizationId: string,
    @Body('planType') planType: string,
  ) {
    return this.billingService.createSubscription(organizationId, planType as any);
  }

  @Put('subscription/plan')
  @Roles('OWNER', 'ADMIN')
  @ApiOperation({ summary: 'Update subscription plan', description: 'Change the subscription plan' })
  @ApiQuery({ name: 'organizationId', description: 'ID of the organization', required: true })
  @ApiBody({ schema: { type: 'object', properties: { planType: { type: 'string', enum: ['BASIC', 'PROFESSIONAL', 'ENTERPRISE'] } } } })
  @ApiResponse({ status: 200, description: 'Plan updated successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async updatePlan(
    @Query('organizationId') organizationId: string,
    @Body('planType') planType: string,
  ) {
    return this.billingService.updateSubscriptionPlan(organizationId, planType as any);
  }

  @Post('subscription/cancel')
  @Roles('OWNER')
  @ApiOperation({ summary: 'Cancel subscription', description: 'Cancel the subscription for an organization' })
  @ApiQuery({ name: 'organizationId', description: 'ID of the organization', required: true })
  @ApiResponse({ status: 200, description: 'Subscription cancelled successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async cancelSubscription(@Query('organizationId') organizationId: string) {
    return this.billingService.cancelSubscription(organizationId);
  }

  @Get('payments')
  @Roles('OWNER', 'ADMIN')
  @ApiOperation({ summary: 'Get payments', description: 'Retrieve payment history for an organization' })
  @ApiQuery({ name: 'organizationId', description: 'ID of the organization', required: true })
  @ApiQuery({ name: 'limit', description: 'Number of payments to return', required: false, type: Number })
  @ApiQuery({ name: 'offset', description: 'Number of payments to skip', required: false, type: Number })
  @ApiResponse({ status: 200, description: 'Payments retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getPayments(
    @Query('organizationId') organizationId: string,
    @Query('limit') limit: number = 10,
    @Query('offset') offset: number = 0,
  ) {
    return this.billingService.getPayments(organizationId, limit, offset);
  }
}
