import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  UseGuards,
  Body,
  Param,
  Query,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiParam, ApiQuery, ApiBody } from '@nestjs/swagger';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { Roles } from '@common/decorators/roles.decorator';
import { WebhooksService } from './webhooks.service';

@ApiTags('Webhooks')
@Controller({ path: 'webhooks', version: '1' })
@UseGuards(JwtAuthGuard)
@Roles('OWNER', 'ADMIN')
@ApiBearerAuth('JWT')
export class WebhooksController {
  constructor(private webhooksService: WebhooksService) {}

  @Post()
  @ApiOperation({ summary: 'Create webhook', description: 'Create a new webhook for event notifications' })
  @ApiQuery({ name: 'organizationId', description: 'ID of the organization', required: true })
  @ApiBody({ schema: { type: 'object', properties: { url: { type: 'string', format: 'uri' }, eventType: { type: 'string' } } } })
  @ApiResponse({ status: 201, description: 'Webhook created successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async createWebhook(
    @Body('url') url: string,
    @Body('eventType') eventType: string,
    @Query('organizationId') organizationId: string,
  ) {
    return this.webhooksService.createWebhook(organizationId, url, eventType as any);
  }

  @Get()
  @ApiOperation({ summary: 'List webhooks', description: 'Retrieve all webhooks for an organization' })
  @ApiQuery({ name: 'organizationId', description: 'ID of the organization', required: true })
  @ApiResponse({ status: 200, description: 'Webhooks retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getWebhooks(@Query('organizationId') organizationId: string) {
    return this.webhooksService.getWebhooks(organizationId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get webhook details', description: 'Retrieve details of a specific webhook' })
  @ApiParam({ name: 'id', description: 'Webhook ID' })
  @ApiQuery({ name: 'organizationId', description: 'ID of the organization', required: true })
  @ApiResponse({ status: 200, description: 'Webhook retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Webhook not found' })
  async getWebhook(
    @Param('id') webhookId: string,
    @Query('organizationId') organizationId: string,
  ) {
    return this.webhooksService.getWebhook(webhookId, organizationId);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update webhook', description: 'Update webhook configuration' })
  @ApiParam({ name: 'id', description: 'Webhook ID' })
  @ApiQuery({ name: 'organizationId', description: 'ID of the organization', required: true })
  @ApiBody({ schema: { type: 'object' } })
  @ApiResponse({ status: 200, description: 'Webhook updated successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async updateWebhook(
    @Param('id') webhookId: string,
    @Body() data: any,
    @Query('organizationId') organizationId: string,
  ) {
    return this.webhooksService.updateWebhook(webhookId, organizationId, data);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete webhook', description: 'Delete a webhook' })
  @ApiParam({ name: 'id', description: 'Webhook ID' })
  @ApiQuery({ name: 'organizationId', description: 'ID of the organization', required: true })
  @ApiResponse({ status: 200, description: 'Webhook deleted successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async deleteWebhook(
    @Param('id') webhookId: string,
    @Query('organizationId') organizationId: string,
  ) {
    return this.webhooksService.deleteWebhook(webhookId, organizationId);
  }

  @Get(':id/logs')
  @ApiOperation({ summary: 'Get webhook logs', description: 'Retrieve logs for a specific webhook' })
  @ApiParam({ name: 'id', description: 'Webhook ID' })
  @ApiQuery({ name: 'organizationId', description: 'ID of the organization', required: true })
  @ApiResponse({ status: 200, description: 'Webhook logs retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getWebhookLogs(
    @Param('id') webhookId: string,
    @Query('organizationId') organizationId: string,
  ) {
    return this.webhooksService.getWebhookLogs(webhookId, organizationId);
  }
}
