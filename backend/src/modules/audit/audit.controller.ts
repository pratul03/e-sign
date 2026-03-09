import { Controller, Get, UseGuards, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiParam, ApiQuery } from '@nestjs/swagger';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { Roles } from '@common/decorators/roles.decorator';
import { AuditService } from './audit.service';

@ApiTags('Audit')
@Controller({ path: 'audit', version: '1' })
@UseGuards(JwtAuthGuard)
@Roles('OWNER', 'ADMIN')
@ApiBearerAuth('JWT')
export class AuditController {
  constructor(private auditService: AuditService) {}

  @Get()
  @ApiOperation({ summary: 'Get audit logs', description: 'Retrieve audit logs with optional filtering' })
  @ApiQuery({ name: 'organizationId', description: 'ID of the organization', required: true })
  @ApiQuery({ name: 'eventType', description: 'Filter by event type', required: false })
  @ApiQuery({ name: 'userId', description: 'Filter by user ID', required: false })
  @ApiQuery({ name: 'limit', description: 'Number of logs to return', required: false, type: Number })
  @ApiQuery({ name: 'offset', description: 'Number of logs to skip', required: false, type: Number })
  @ApiResponse({ status: 200, description: 'Audit logs retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getAuditLogs(
    @Query('organizationId') organizationId: string,
    @Query('eventType') eventType?: string,
    @Query('userId') userId?: string,
    @Query('limit') limit: number = 50,
    @Query('offset') offset: number = 0,
  ) {
    return this.auditService.getAuditLogs(organizationId, limit, offset, {
      eventType,
      userId,
    });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get audit log details', description: 'Retrieve details of a specific audit log' })
  @ApiParam({ name: 'id', description: 'Audit log ID' })
  @ApiQuery({ name: 'organizationId', description: 'ID of the organization', required: true })
  @ApiResponse({ status: 200, description: 'Audit log retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Audit log not found' })
  async getAuditLog(
    @Param('id') logId: string,
    @Query('organizationId') organizationId: string,
  ) {
    return this.auditService.getAuditLog(logId, organizationId);
  }
}
