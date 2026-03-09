import {
  Controller,
  Post,
  Get,
  Delete,
  Patch,
  UseGuards,
  UploadedFile,
  UseInterceptors,
  Body,
  Param,
  Query,
  BadRequestException,
  Res,
} from '@nestjs/common';
import { Response } from 'express';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiConsumes, ApiBody, ApiParam, ApiQuery } from '@nestjs/swagger';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { DocumentsService } from './documents.service';
import { UploadDocumentDto, ListDocumentsDto } from './dto/document.dto';

@ApiTags('Documents')
@Controller({ path: 'documents', version: '1' })
@UseGuards(JwtAuthGuard)
@ApiBearerAuth('JWT')
export class DocumentsController {
  constructor(private documentsService: DocumentsService) {}

  @Post('upload')
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Upload a document', description: 'Upload a new document to the platform' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
          description: 'The document file to upload',
        },
        name: { type: 'string', description: 'Document name' },
        description: { type: 'string', description: 'Document description' },
      },
      required: ['file'],
    },
  })
  @ApiQuery({ name: 'organizationId', description: 'ID of the organization', required: true })
  @ApiResponse({ status: 201, description: 'Document uploaded successfully' })
  @ApiResponse({ status: 400, description: 'No file provided or invalid input' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async uploadDocument(
    @UploadedFile() file: Express.Multer.File,
    @Body() uploadDto: UploadDocumentDto,
    @CurrentUser() user: any,
    @Query('organizationId') organizationId: string,
  ) {
    if (!file) {
      throw new BadRequestException('No file provided');
    }

    return this.documentsService.uploadDocument(organizationId, user.sub, file, uploadDto);
  }

  @Get()
  @ApiOperation({ summary: 'List documents', description: 'Retrieve a list of documents with optional filtering' })
  @ApiQuery({ name: 'organizationId', description: 'ID of the organization', required: true })
  @ApiQuery({ name: 'status', description: 'Filter by document status', required: false })
  @ApiQuery({ name: 'limit', description: 'Number of documents to return', required: false, type: Number })
  @ApiQuery({ name: 'offset', description: 'Number of documents to skip', required: false, type: Number })
  @ApiResponse({ status: 200, description: 'Documents retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getDocuments(
    @Query('organizationId') organizationId: string,
    @Query('status') status?: string,
    @Query('limit') limit: number = 10,
    @Query('offset') offset: number = 0,
  ) {
    return this.documentsService.getDocuments(organizationId, limit, offset, status);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get document details', description: 'Retrieve details of a specific document' })
  @ApiParam({ name: 'id', description: 'Document ID' })
  @ApiQuery({ name: 'organizationId', description: 'ID of the organization', required: true })
  @ApiResponse({ status: 200, description: 'Document retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Document not found' })
  async getDocument(
    @Param('id') documentId: string,
    @Query('organizationId') organizationId: string,
  ) {
    return this.documentsService.getDocument(documentId, organizationId);
  }

  @Get(':id/download')
  @ApiOperation({ summary: 'Download document', description: 'Stream the document file through the server (avoids direct Cloudinary access issues)' })
  @ApiParam({ name: 'id', description: 'Document ID' })
  @ApiQuery({ name: 'organizationId', description: 'ID of the organization', required: true })
  @ApiResponse({ status: 200, description: 'Document binary data' })
  @ApiResponse({ status: 404, description: 'Document not found' })
  async downloadDocument(
    @Param('id') documentId: string,
    @Query('organizationId') organizationId: string,
    @Res() res: Response,
  ) {
    const { buffer, fileName, mimeType } = await this.documentsService.downloadDocument(documentId, organizationId);
    res.set({
      'Content-Type': mimeType,
      'Content-Disposition': `inline; filename="${encodeURIComponent(fileName)}"`,
      'Content-Length': buffer.length,
      'Cache-Control': 'private, max-age=3600',
    });
    res.send(buffer);
  }

  @Get(':id/signed-url')
  @ApiOperation({ summary: 'Get signed URL', description: 'Generate a signed URL for document access' })
  @ApiParam({ name: 'id', description: 'Document ID' })
  @ApiQuery({ name: 'organizationId', description: 'ID of the organization', required: true })
  @ApiQuery({ name: 'expiresIn', description: 'URL expiration time in seconds', required: false, type: Number })
  @ApiResponse({ status: 200, description: 'Signed URL generated successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Document not found' })
  async getSignedUrl(
    @Param('id') documentId: string,
    @Query('organizationId') organizationId: string,
    @Query('expiresIn') expiresIn: number = 3600,
  ) {
    return this.documentsService.getSignedUrl(documentId, organizationId, expiresIn);
  }

  @Get(':id/versions')
  @ApiOperation({ summary: 'Get document versions', description: 'Retrieve all versions of a document' })
  @ApiParam({ name: 'id', description: 'Document ID' })
  @ApiQuery({ name: 'organizationId', description: 'ID of the organization', required: true })
  @ApiResponse({ status: 200, description: 'Document versions retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Document not found' })
  async getVersions(
    @Param('id') documentId: string,
    @Query('organizationId') organizationId: string,
  ) {
    return this.documentsService.getDocumentVersions(documentId, organizationId);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete document', description: 'Delete a document from the platform' })
  @ApiParam({ name: 'id', description: 'Document ID' })
  @ApiQuery({ name: 'organizationId', description: 'ID of the organization', required: true })
  @ApiResponse({ status: 200, description: 'Document deleted successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Document not found' })
  async deleteDocument(
    @Param('id') documentId: string,
    @Query('organizationId') organizationId: string,
    @CurrentUser() user: any,
  ) {
    return this.documentsService.deleteDocument(documentId, organizationId, user.sub);
  }

  /* ========== SIGNATURE PLACEHOLDERS ========== */

  @Post(':id/placeholders')
  @ApiOperation({ summary: 'Create signature placeholder', description: 'Add a signature placeholder to a document' })
  @ApiParam({ name: 'id', description: 'Document ID' })
  @ApiQuery({ name: 'organizationId', description: 'ID of the organization', required: true })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        page: { type: 'number', description: 'Page number' },
        x: { type: 'number', description: 'X position in pixels' },
        y: { type: 'number', description: 'Y position in pixels' },
        width: { type: 'number', description: 'Placeholder width' },
        height: { type: 'number', description: 'Placeholder height' },
        signerEmail: { type: 'string', description: 'Email of the signer' },
        label: { type: 'string', description: 'Placeholder label' },
      },
      required: ['page', 'x', 'y'],
    },
  })
  @ApiResponse({ status: 201, description: 'Placeholder created successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Document not found' })
  async createPlaceholder(
    @Param('id') documentId: string,
    @Query('organizationId') organizationId: string,
    @Body() body: any,
  ) {
    return this.documentsService.createSignaturePlaceholder(
      documentId,
      organizationId,
      body.page,
      body.x,
      body.y,
      body.width,
      body.height,
      body.signerEmail,
      body.label,
    );
  }

  @Get(':id/placeholders')
  @ApiOperation({ summary: 'List signature placeholders', description: 'Get all signature placeholders for a document' })
  @ApiParam({ name: 'id', description: 'Document ID' })
  @ApiQuery({ name: 'organizationId', description: 'ID of the organization', required: true })
  @ApiResponse({ status: 200, description: 'Placeholders retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Document not found' })
  async getPlaceholders(
    @Param('id') documentId: string,
    @Query('organizationId') organizationId: string,
  ) {
    return this.documentsService.getSignaturePlaceholders(documentId, organizationId);
  }

  @Delete(':id/placeholders/:placeholderId')
  @ApiOperation({ summary: 'Delete signature placeholder', description: 'Remove a signature placeholder' })
  @ApiParam({ name: 'id', description: 'Document ID' })
  @ApiParam({ name: 'placeholderId', description: 'Placeholder ID' })
  @ApiQuery({ name: 'organizationId', description: 'ID of the organization', required: true })
  @ApiResponse({ status: 200, description: 'Placeholder deleted successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Placeholder not found' })
  async deletePlaceholder(
    @Param('id') documentId: string,
    @Param('placeholderId') placeholderId: string,
    @Query('organizationId') organizationId: string,
  ) {
    return this.documentsService.deleteSignaturePlaceholder(placeholderId, documentId, organizationId);
  }

  @Patch(':id/placeholders/:placeholderId')
  @ApiOperation({ summary: 'Update signature placeholder', description: 'Update a signature placeholder' })
  @ApiParam({ name: 'id', description: 'Document ID' })
  @ApiParam({ name: 'placeholderId', description: 'Placeholder ID' })
  @ApiQuery({ name: 'organizationId', description: 'ID of the organization', required: true })
  @ApiBody({ schema: { type: 'object' } })
  @ApiResponse({ status: 200, description: 'Placeholder updated successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Placeholder not found' })
  async updatePlaceholder(
    @Param('id') documentId: string,
    @Param('placeholderId') placeholderId: string,
    @Query('organizationId') organizationId: string,
    @Body() body: any,
  ) {
    return this.documentsService.updateSignaturePlaceholder(placeholderId, documentId, organizationId, body);
  }
}
