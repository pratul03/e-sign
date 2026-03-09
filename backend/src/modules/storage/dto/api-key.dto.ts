import { IsString, IsNotEmpty, IsOptional } from 'class-validator';

export class CreateApiKeyDto {
  @IsString()
  @IsNotEmpty()
  name: string = undefined!;

  @IsOptional()
  expiresAt?: Date;
}
