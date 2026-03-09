import { IsString, IsNotEmpty, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class UploadDocumentDto {
  @ApiProperty({ description: 'Document title', example: 'Contract Agreement 2025' })
  @IsString()
  @IsNotEmpty()
  title: string = undefined!;

  @ApiPropertyOptional({ description: 'Document description', example: 'Q1 2025 Service Agreement' })
  @IsString()
  @IsOptional()
  description?: string;
}

export class CreateDocumentVersionDto {
  @ApiProperty({ description: 'Document version title', example: 'Version 1.1' })
  @IsString()
  @IsNotEmpty()
  title: string = undefined!;
}

export class ListDocumentsDto {
  @ApiPropertyOptional({ description: 'Filter by document status', example: 'DRAFT' })
  @IsOptional()
  status?: string;

  @ApiPropertyOptional({ description: 'Number of documents to return', example: 10, type: Number })
  @IsOptional()
  limit: number = 10;

  @ApiPropertyOptional({ description: 'Number of documents to skip', example: 0, type: Number })
  @IsOptional()
  offset: number = 0;
}
