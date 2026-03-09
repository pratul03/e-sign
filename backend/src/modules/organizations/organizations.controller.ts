import { Controller, Get, Post, Body, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiParam } from '@nestjs/swagger';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { OrganizationsService } from './organizations.service';

@ApiTags('Organizations')
@Controller({ path: 'organizations', version: '1' })
@UseGuards(JwtAuthGuard)
@ApiBearerAuth('JWT')
export class OrganizationsController {
  constructor(private organizationsService: OrganizationsService) {}

  @Get()
  @ApiOperation({ summary: 'List organizations', description: 'Retrieve all organizations for the current user' })
  @ApiResponse({ status: 200, description: 'Organizations retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getOrganizations(@CurrentUser() user: any) {
    return this.organizationsService.getOrganizations(user.sub);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get organization details', description: 'Retrieve details of a specific organization' })
  @ApiParam({ name: 'id', description: 'Organization ID' })
  @ApiResponse({ status: 200, description: 'Organization retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Organization not found' })
  async getOrganization(@Param('id') id: string, @CurrentUser() user: any) {
    return this.organizationsService.getOrganizationById(id, user.sub);
  }
}
