import { IsEmail, IsNotEmpty, MinLength, IsString, IsOptional, IsPhoneNumber } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateUserProfileDto {
  @ApiPropertyOptional({ description: 'User first name', example: 'John' })
  @IsOptional()
  @IsNotEmpty()
  @IsString()
  firstName?: string;

  @ApiPropertyOptional({ description: 'User last name', example: 'Doe' })
  @IsOptional()
  @IsNotEmpty()
  @IsString()
  lastName?: string;

  @ApiPropertyOptional({ description: 'User phone number', example: '+1234567890' })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiPropertyOptional({ description: 'User profile picture URL' })
  @IsOptional()
  @IsString()
  profilePicture?: string;
}

export class ChangePasswordDto {
  @ApiProperty({ description: 'Current password', example: 'OldPassword123!' })
  @IsNotEmpty()
  @IsString()
  currentPassword: string = undefined!;

  @ApiProperty({ description: 'New password (minimum 8 characters)', example: 'NewPassword123!' })
  @IsNotEmpty()
  @MinLength(8)
  @IsString()
  newPassword: string = undefined!;

  @ApiProperty({ description: 'Confirm new password', example: 'NewPassword123!' })
  @IsNotEmpty()
  @IsString()
  confirmPassword: string = undefined!;
}

export class UpdateUserResponseDto {
  @ApiProperty({ description: 'User ID' })
  id: string = undefined!;

  @ApiProperty({ description: 'User email' })
  email: string = undefined!;

  @ApiProperty({ description: 'User first name' })
  firstName: string = undefined!;

  @ApiProperty({ description: 'User last name' })
  lastName: string = undefined!;

  @ApiPropertyOptional({ description: 'User profile picture' })
  profilePicture?: string;

  @ApiPropertyOptional({ description: 'User phone' })
  phone?: string;

  @ApiProperty({ description: 'Updated timestamp' })
  updatedAt: Date = undefined!;
}
