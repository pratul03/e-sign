import { Controller, Get, Post, UseGuards, Param, Query, Body } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiParam, ApiQuery, ApiBody } from '@nestjs/swagger';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { SignaturesService } from './signatures.service';

@ApiTags('Signatures')
@Controller({ path: 'signatures', version: '1' })
@UseGuards(JwtAuthGuard)
@ApiBearerAuth('JWT')
export class SignaturesController {
  constructor(private signaturesService: SignaturesService) {}

  @Get()
  @ApiOperation({ summary: 'List signatures', description: 'Retrieve a list of signatures' })
  @ApiQuery({ name: 'organizationId', description: 'ID of the organization', required: true })
  @ApiQuery({ name: 'limit', description: 'Number of signatures to return', required: false, type: Number })
  @ApiQuery({ name: 'offset', description: 'Number of signatures to skip', required: false, type: Number })
  @ApiResponse({ status: 200, description: 'Signatures retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getSignatures(
    @Query('organizationId') organizationId: string,
    @Query('limit') limit: number = 10,
    @Query('offset') offset: number = 0,
  ) {
    return this.signaturesService.getSignatures(organizationId, limit, offset);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get signature details', description: 'Retrieve details of a specific signature' })
  @ApiParam({ name: 'id', description: 'Signature ID' })
  @ApiQuery({ name: 'organizationId', description: 'ID of the organization', required: true })
  @ApiResponse({ status: 200, description: 'Signature retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Signature not found' })
  async getSignature(
    @Param('id') signatureId: string,
    @Query('organizationId') organizationId: string,
  ) {
    return this.signaturesService.getSignature(signatureId, organizationId);
  }

  @Post()
  @ApiOperation({ summary: 'Create signature', description: 'Add a signature to a document/envelope' })
  @ApiQuery({ name: 'organizationId', description: 'ID of the organization', required: true })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        envelopeId: { type: 'string', description: 'Envelope ID' },
        recipientEmail: { type: 'string', description: 'Recipient email' },
        signatureType: { type: 'string', enum: ['DRAWN', 'TYPED', 'UPLOADED', 'DIGITAL_CERTIFICATE'] },
        signatureData: { type: 'string', description: 'Base64 encoded signature image' },
        page: { type: 'number', description: 'Page number' },
        x: { type: 'number', description: 'X position' },
        y: { type: 'number', description: 'Y position' },
        width: { type: 'number', description: 'Signature width' },
        height: { type: 'number', description: 'Signature height' },
      },
      required: ['envelopeId', 'recipientEmail', 'signatureType', 'signatureData', 'page', 'x', 'y'],
    },
  })
  @ApiResponse({ status: 201, description: 'Signature created successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async createSignature(
    @Body() body: any,
    @Query('organizationId') organizationId: string,
    @CurrentUser() user: any,
  ) {
    return this.signaturesService.createSignature(
      organizationId,
      body.envelopeId,
      user.sub,
      body.recipientEmail,
      body.signatureType,
      body.signatureData,
      body.page,
      body.x,
      body.y,
      body.width,
      body.height,
    );
  }
}
