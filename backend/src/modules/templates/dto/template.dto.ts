import { IsString, IsNotEmpty, IsOptional, IsArray } from 'class-validator';

export class CreateTemplateDto {
  @IsString()
  @IsOptional()
  documentId?: string;

  @IsString()
  @IsNotEmpty()
  name: string = undefined!;

  @IsString()
  @IsOptional()
  description?: string;

  @IsString()
  @IsOptional()
  content?: string;
}

export class CreateFieldDto {
  @IsString()
  @IsNotEmpty()
  fieldType: string = undefined!;

  @IsString()
  @IsNotEmpty()
  label: string = undefined!;

  @IsNotEmpty()
  page: number = undefined!;

  @IsNotEmpty()
  x: number = undefined!;

  @IsNotEmpty()
  y: number = undefined!;

  @IsOptional()
  width?: number;

  @IsOptional()
  height?: number;

  @IsOptional()
  required: boolean = true;
}
