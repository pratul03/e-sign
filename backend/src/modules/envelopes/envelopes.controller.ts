import {
  Controller,
  Post,
  Get,
  UseGuards,
  Body,
  Param,
  Query,
  Request,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiParam, ApiQuery, ApiBody } from '@nestjs/swagger';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { EnvelopesService } from './envelopes.service';
import { CreateEnvelopeDto, AddRecipientDto, SignDocumentDto } from './dto/envelope.dto';

@ApiTags('Envelopes')
@Controller({ path: 'envelopes', version: '1' })
@UseGuards(JwtAuthGuard)
@ApiBearerAuth('JWT')
export class EnvelopesController {
  constructor(private envelopesService: EnvelopesService) {}

  @Post()
  @ApiOperation({ summary: 'Create envelope', description: 'Create a new signing envelope' })
  @ApiQuery({ name: 'organizationId', description: 'ID of the organization', required: true })
  @ApiBody({ type: CreateEnvelopeDto })
  @ApiResponse({ status: 201, description: 'Envelope created successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async createEnvelope(
    @Body() createDto: CreateEnvelopeDto,
    @CurrentUser() user: any,
    @Query('organizationId') organizationId: string,
  ) {
    return this.envelopesService.createEnvelope(organizationId, user.sub, createDto);
  }

  @Get()
  @ApiOperation({ summary: 'List envelopes', description: 'Retrieve a list of signing envelopes' })
  @ApiQuery({ name: 'organizationId', description: 'ID of the organization', required: true })
  @ApiQuery({ name: 'status', description: 'Filter by envelope status', required: false })
  @ApiQuery({ name: 'limit', description: 'Number of envelopes to return', required: false, type: Number })
  @ApiQuery({ name: 'offset', description: 'Number of envelopes to skip', required: false, type: Number })
  @ApiResponse({ status: 200, description: 'Envelopes retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getEnvelopes(
    @Query('organizationId') organizationId: string,
    @Query('status') status?: string,
    @Query('limit') limit: number = 10,
    @Query('offset') offset: number = 0,
  ) {
    return this.envelopesService.getEnvelopes(organizationId, status, limit, offset);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get envelope details', description: 'Retrieve details of a specific envelope' })
  @ApiParam({ name: 'id', description: 'Envelope ID' })
  @ApiQuery({ name: 'organizationId', description: 'ID of the organization', required: true })
  @ApiResponse({ status: 200, description: 'Envelope retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Envelope not found' })
  async getEnvelope(
    @Param('id') envelopeId: string,
    @Query('organizationId') organizationId: string,
  ) {
    return this.envelopesService.getEnvelope(envelopeId, organizationId);
  }

  @Post(':id/recipients')
  @ApiOperation({ summary: 'Add recipient', description: 'Add a recipient to a signing envelope' })
  @ApiParam({ name: 'id', description: 'Envelope ID' })
  @ApiBody({ type: AddRecipientDto })
  @ApiQuery({ name: 'organizationId', description: 'ID of the organization', required: true })
  @ApiResponse({ status: 201, description: 'Recipient added successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async addRecipient(
    @Param('id') envelopeId: string,
    @Body() recipientDto: AddRecipientDto,
    @Query('organizationId') organizationId: string,
  ) {
    return this.envelopesService.addRecipient(envelopeId, organizationId, recipientDto);
  }

  @Get(':id/recipients')
  @ApiOperation({ summary: 'Get envelope recipients', description: 'Retrieve all recipients for a signing envelope' })
  @ApiParam({ name: 'id', description: 'Envelope ID' })
  @ApiQuery({ name: 'organizationId', description: 'ID of the organization', required: true })
  @ApiResponse({ status: 200, description: 'Recipients retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getRecipients(
    @Param('id') envelopeId: string,
    @Query('organizationId') organizationId: string,
  ) {
    return this.envelopesService.getRecipients(envelopeId, organizationId);
  }

  @Post(':id/send')
  @ApiOperation({ summary: 'Send envelope', description: 'Send a signing envelope to recipients' })
  @ApiParam({ name: 'id', description: 'Envelope ID' })
  @ApiQuery({ name: 'organizationId', description: 'ID of the organization', required: true })
  @ApiResponse({ status: 200, description: 'Envelope sent successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async sendEnvelope(
    @Param('id') envelopeId: string,
    @Query('organizationId') organizationId: string,
    @CurrentUser() user: any,
  ) {
    return this.envelopesService.sendEnvelope(envelopeId, organizationId, user.sub);
  }

  @Post(':id/sign')
  @ApiOperation({ summary: 'Sign document', description: 'Sign a document in an envelope' })
  @ApiParam({ name: 'id', description: 'Envelope ID' })
  @ApiBody({ type: SignDocumentDto })
  @ApiQuery({ name: 'organizationId', description: 'ID of the organization', required: true })
  @ApiResponse({ status: 200, description: 'Document signed successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async signDocument(
    @Param('id') envelopeId: string,
    @Body() signatureDto: SignDocumentDto,
    @Query('organizationId') organizationId: string,
    @CurrentUser() user: any,
  ) {
    return this.envelopesService.signDocument(envelopeId, organizationId, signatureDto, user.sub);
  }

  @Post(':id/decline')
  @ApiOperation({ summary: 'Decline envelope', description: 'Decline to sign an envelope' })
  @ApiParam({ name: 'id', description: 'Envelope ID' })
  @ApiQuery({ name: 'organizationId', description: 'ID of the organization', required: true })
  @ApiBody({ schema: { type: 'object', properties: { recipientEmail: { type: 'string' }, declineReason: { type: 'string' } } } })
  @ApiResponse({ status: 200, description: 'Envelope declined successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async declineEnvelope(
    @Param('id') envelopeId: string,
    @Body('recipientEmail') recipientEmail: string,
    @Body('declineReason') declineReason: string,
    @Query('organizationId') organizationId: string,
    @Request() req: any,
  ) {
    return this.envelopesService.declineEnvelope(
      envelopeId,
      organizationId,
      recipientEmail,
      declineReason,
      req.user.sub,
    );
  }

  @Get(':id/signatures')
  @ApiOperation({ summary: 'Get envelope signatures', description: 'Retrieve all signatures for an envelope' })
  @ApiParam({ name: 'id', description: 'Envelope ID' })
  @ApiQuery({ name: 'organizationId', description: 'ID of the organization', required: true })
  @ApiResponse({ status: 200, description: 'Signatures retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getSignatures(
    @Param('id') envelopeId: string,
    @Query('organizationId') organizationId: string,
  ) {
    return this.envelopesService.getEnvelopeSignatures(envelopeId, organizationId);
  }
}
