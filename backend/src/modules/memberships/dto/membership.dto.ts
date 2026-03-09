import { IsEmail, IsString, IsNotEmpty, IsEnum } from 'class-validator';

export class InviteMemberDto {
  @IsEmail()
  email: string = undefined!;

  @IsEnum(['OWNER', 'ADMIN', 'MANAGER', 'MEMBER', 'VIEWER'])
  role: string = undefined!;
}

export class UpdateMemberDto {
  @IsEnum(['OWNER', 'ADMIN', 'MANAGER', 'MEMBER', 'VIEWER'])
  role: string = undefined!;
}
