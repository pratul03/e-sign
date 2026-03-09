import { IsString, IsNotEmpty, IsEmail, IsOptional, IsArray, IsEnum } from 'class-validator';

export class CreateEnvelopeDto {
  @IsString()
  @IsNotEmpty()
  documentId: string = undefined!;

  @IsString()
  @IsNotEmpty()
  title: string = undefined!;

  @IsString()
  @IsOptional()
  description?: string;

  @IsOptional()
  expiryDate?: Date;
}

export class AddRecipientDto {
  @IsEmail()
  email: string = undefined!;

  @IsString()
  @IsNotEmpty()
  fullName: string = undefined!;

  @IsOptional()
  signingOrder?: number;

  @IsOptional()
  recipientType: string = 'signer';
}

export class SendEnvelopeDto {
  @IsArray()
  recipients: AddRecipientDto[] = undefined!;

  @IsOptional()
  signingOrder: string = 'PARALLEL';
}

export class SignDocumentDto {
  @IsString()
  @IsNotEmpty()
  signatureData: string = undefined!; // Base64 encoded

  @IsString()
  @IsNotEmpty()
  signatureType: string = undefined!; // DRAWN, TYPED, UPLOADED

  @IsString()
  @IsNotEmpty()
  recipientEmail: string = undefined!;

  pageNumber: number = undefined!;
  xPosition: number = undefined!;
  yPosition: number = undefined!;
}
