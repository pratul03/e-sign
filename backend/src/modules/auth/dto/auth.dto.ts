import { IsEmail, IsNotEmpty, MinLength, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class SignUpDto {
  @ApiProperty({ description: 'User email address', example: 'user@example.com' })
  @IsEmail()
  email: string = undefined!;

  @ApiProperty({ description: 'User first name', example: 'John' })
  @IsNotEmpty()
  @IsString()
  firstName: string = undefined!;

  @ApiProperty({ description: 'User last name', example: 'Doe' })
  @IsNotEmpty()
  @IsString()
  lastName: string = undefined!;

  @ApiProperty({ description: 'User password (minimum 8 characters)', example: 'SecurePassword123!' })
  @IsNotEmpty()
  @MinLength(8)
  password: string = undefined!;
}

export class SignInDto {
  @ApiProperty({ description: 'User email address', example: 'user@example.com' })
  @IsEmail()
  email: string = undefined!;

  @ApiProperty({ description: 'User password', example: 'SecurePassword123!' })
  @IsNotEmpty()
  @IsString()
  password: string = undefined!;
}

export class AuthResponseDto {
  @ApiProperty({ description: 'JWT access token' })
  accessToken: string = undefined!;

  @ApiProperty({ description: 'JWT refresh token' })
  refreshToken: string = undefined!;

  @ApiProperty({ description: 'User information', type: 'object', properties: { id: { type: 'string' }, email: { type: 'string' }, firstName: { type: 'string' }, lastName: { type: 'string' } } })
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
  } = undefined!;
}

export class CreateOrganizationDto {
  @ApiProperty({ description: 'Organization name', example: 'ACME Corporation' })
  @IsNotEmpty()
  @IsString()
  name: string = undefined!;

  @ApiPropertyOptional({ description: 'Organization description', example: 'A leading digital signing platform' })
  description?: string;

  @ApiPropertyOptional({ description: 'Organization website', example: 'https://acme.example.com' })
  website?: string;
}
