import {
  Controller,
  Post,
  Get,
  Put,
  Delete,
  UseGuards,
  Body,
  Param,
  Query,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiParam, ApiQuery, ApiBody } from '@nestjs/swagger';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { MembershipsService } from './memberships.service';
import { InviteMemberDto, UpdateMemberDto } from './dto/membership.dto';

@ApiTags('Memberships')
@Controller({ path: 'memberships', version: '1' })
@UseGuards(JwtAuthGuard)
@ApiBearerAuth('JWT')
export class MembershipsController {
  constructor(private membershipsService: MembershipsService) {}

  @Post('invite')
  @ApiOperation({ summary: 'Invite member', description: 'Invite a user to join the organization' })
  @ApiQuery({ name: 'organizationId', description: 'ID of the organization', required: true })
  @ApiBody({ type: InviteMemberDto })
  @ApiResponse({ status: 201, description: 'Invitation sent successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async inviteMember(
    @Body() inviteDto: InviteMemberDto,
    @Query('organizationId') organizationId: string,
    @CurrentUser() user: any,
  ) {
    return this.membershipsService.inviteMember(organizationId, user.sub, inviteDto);
  }

  @Get()
  @ApiOperation({ summary: 'List members', description: 'Retrieve all members of an organization' })
  @ApiQuery({ name: 'organizationId', description: 'ID of the organization', required: true })
  @ApiQuery({ name: 'limit', description: 'Number of members to return', required: false, type: Number })
  @ApiQuery({ name: 'offset', description: 'Number of members to skip', required: false, type: Number })
  @ApiResponse({ status: 200, description: 'Members retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getMembers(
    @Query('organizationId') organizationId: string,
    @Query('limit') limit: number = 10,
    @Query('offset') offset: number = 0,
  ) {
    return this.membershipsService.getMembers(organizationId, limit, offset);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get member details', description: 'Retrieve details of a specific member' })
  @ApiParam({ name: 'id', description: 'Membership ID' })
  @ApiQuery({ name: 'organizationId', description: 'ID of the organization', required: true })
  @ApiResponse({ status: 200, description: 'Member retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Member not found' })
  async getMember(
    @Param('id') membershipId: string,
    @Query('organizationId') organizationId: string,
  ) {
    return this.membershipsService.getMember(membershipId, organizationId);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update member role', description: 'Update the role of a team member' })
  @ApiParam({ name: 'id', description: 'Membership ID' })
  @ApiQuery({ name: 'organizationId', description: 'ID of the organization', required: true })
  @ApiBody({ type: UpdateMemberDto })
  @ApiResponse({ status: 200, description: 'Member role updated successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async updateRole(
    @Param('id') membershipId: string,
    @Body() updateDto: UpdateMemberDto,
    @Query('organizationId') organizationId: string,
    @CurrentUser() user: any,
  ) {
    return this.membershipsService.updateMemberRole(
      membershipId,
      organizationId,
      user.sub,
      updateDto,
    );
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Remove member', description: 'Remove a member from the organization' })
  @ApiParam({ name: 'id', description: 'Membership ID' })
  @ApiQuery({ name: 'organizationId', description: 'ID of the organization', required: true })
  @ApiResponse({ status: 200, description: 'Member removed successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async removeMember(
    @Param('id') membershipId: string,
    @Query('organizationId') organizationId: string,
    @CurrentUser() user: any,
  ) {
    return this.membershipsService.removeMember(membershipId, organizationId, user.sub);
  }
}
