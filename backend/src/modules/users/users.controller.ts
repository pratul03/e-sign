import { Controller, Get, Put, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { UsersService } from './users.service';
import { UpdateUserProfileDto, ChangePasswordDto, UpdateUserResponseDto } from './dto';

@ApiTags('Users')
@Controller({ path: 'users', version: '1' })
@UseGuards(JwtAuthGuard)
@ApiBearerAuth('JWT')
export class UsersController {
  constructor(private usersService: UsersService) {}

  @Get('profile')
  @ApiOperation({ summary: 'Get user profile', description: 'Retrieve the profile information of the authenticated user' })
  @ApiResponse({ status: 200, description: 'User profile retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getProfile(@CurrentUser() user: any) {
    return this.usersService.getUserById(user.sub);
  }

  @Put('profile')
  @ApiOperation({ summary: 'Update user profile', description: 'Update the profile information of the authenticated user' })
  @ApiResponse({ status: 200, description: 'User profile updated successfully', type: UpdateUserResponseDto })
  @ApiResponse({ status: 400, description: 'Invalid input' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async updateProfile(@CurrentUser() user: any, @Body() updateUserProfileDto: UpdateUserProfileDto) {
    return this.usersService.updateUserProfile(user.sub, updateUserProfileDto);
  }

  @Put('change-password')
  @ApiOperation({ summary: 'Change user password', description: 'Change the password of the authenticated user' })
  @ApiResponse({ status: 200, description: 'Password changed successfully' })
  @ApiResponse({ status: 400, description: 'Invalid input or password validation failed' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async changePassword(@CurrentUser() user: any, @Body() changePasswordDto: ChangePasswordDto) {
    return this.usersService.changePassword(user.sub, changePasswordDto);
  }

  @Get('organizations')
  @ApiOperation({ summary: 'Get user organizations', description: 'Retrieve all organizations the user belongs to' })
  @ApiResponse({ status: 200, description: 'Organizations retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getOrganizations(@CurrentUser() user: any) {
    return this.usersService.getUserOrganizations(user.sub);
  }
}
