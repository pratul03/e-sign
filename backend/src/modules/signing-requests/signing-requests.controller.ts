import {
  Controller,
  Post,
  Get,
  Delete,
  UseGuards,
  Body,
  Param,
  Query,
  Req,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiParam, ApiQuery, ApiBody } from '@nestjs/swagger';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { SigningRequestsService } from './signing-requests.service';
import { Request } from 'express';

@ApiTags('Signing Requests')
@Controller({ path: 'signing-requests', version: '1' })
export class SigningRequestsController {
  constructor(private signingRequestsService: SigningRequestsService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT')
  @ApiOperation({ summary: 'Create signing request', description: 'Send a document for signing to a recipient' })
  @ApiQuery({ name: 'organizationId', description: 'ID of the organization', required: true })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        documentId: { type: 'string', description: 'Document ID' },
        templateId: { type: 'string', description: 'Template ID (generates PDF from template)' },
        envelopeId: { type: 'string', description: 'Envelope ID (optional)' },
        recipientEmail: { type: 'string', description: 'Recipient email address' },
      },
      required: ['recipientEmail'],
    },
  })
  @ApiResponse({ status: 201, description: 'Signing request created and email sent' })
  @ApiResponse({ status: 404, description: 'Document/Template not found' })
  async createSigningRequest(
    @Body() body: any,
    @Query('organizationId') organizationId: string,
    @CurrentUser() user: any,
  ) {
    let documentId = body.documentId;

    // If templateId is provided, generate PDF from template
    if (body.templateId && !documentId) {
      documentId = await this.signingRequestsService.createDocumentFromTemplate(
        organizationId,
        body.templateId,
        user.sub,
      );
    }

    return this.signingRequestsService.createSigningRequest(
      organizationId,
      documentId,
      body.envelopeId || null,
      user.sub,
      body.recipientEmail,
    );
  }

  @Get()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT')
  @ApiOperation({ summary: 'List signing requests' })
  @ApiQuery({ name: 'organizationId', required: true })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'offset', required: false, type: Number })
  async listSigningRequests(
    @Query('organizationId') organizationId: string,
    @Query('limit') limit: number = 10,
    @Query('offset') offset: number = 0,
    @CurrentUser() user: any,
  ) {
    return this.signingRequestsService.listSigningRequests(organizationId, user.sub, limit, offset);
  }

  // ===== PUBLIC ENDPOINTS (no auth required) =====

  @Get('token/:accessToken')
  @ApiOperation({ summary: 'Get signing request by token (public)', description: 'Returns document info + PDF URL for the signer' })
  @ApiParam({ name: 'accessToken', description: 'Signing access token from email' })
  async getByToken(@Param('accessToken') accessToken: string) {
    return this.signingRequestsService.getSigningRequestByToken(accessToken);
  }

  @Post('token/:accessToken/sign')
  @ApiOperation({ summary: 'Submit signature (public)', description: 'Submit a signature image, which gets embedded into the PDF' })
  @ApiParam({ name: 'accessToken', description: 'Signing access token' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        signatureData: { type: 'string', description: 'Base64 encoded signature image (data:image/png;base64,...)' },
        signerName: { type: 'string', description: 'Full name of the signer' },
      },
      required: ['signatureData', 'signerName'],
    },
  })
  @ApiResponse({ status: 200, description: 'Document signed successfully' })
  @ApiResponse({ status: 400, description: 'Already signed or expired' })
  async submitSignature(
    @Param('accessToken') accessToken: string,
    @Body() body: { signatureData: string; signerName: string },
    @Req() req: Request,
  ) {
    return this.signingRequestsService.submitSignature(
      accessToken,
      body.signatureData,
      body.signerName,
      req.ip,
      req.get('User-Agent'),
    );
  }

  @Post('token/:accessToken/decline')
  @ApiOperation({ summary: 'Decline signing request (public)' })
  @ApiParam({ name: 'accessToken', description: 'Signing access token' })
  async declineSigningRequest(
    @Param('accessToken') accessToken: string,
    @Body() body: { reason?: string },
  ) {
    return this.signingRequestsService.markAsDeclined(accessToken, body?.reason);
  }

  @Get('token/:accessToken/download')
  @ApiOperation({ summary: 'Download signed document (public)' })
  @ApiParam({ name: 'accessToken', description: 'Signing access token' })
  async downloadSignedDocument(@Param('accessToken') accessToken: string) {
    const url = await this.signingRequestsService.getSignedDocumentUrl(accessToken);
    return { downloadUrl: url };
  }

  // ===== AUTHENTICATED ENDPOINTS =====

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT')
  @ApiOperation({ summary: 'Get signing request by ID' })
  @ApiQuery({ name: 'organizationId', required: true })
  async getSigningRequest(
    @Param('id') requestId: string,
    @Query('organizationId') organizationId: string,
  ) {
    return this.signingRequestsService.getSigningRequest(requestId, organizationId);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT')
  @ApiOperation({ summary: 'Delete/cancel signing request' })
  @ApiQuery({ name: 'organizationId', required: true })
  async deleteSigningRequest(
    @Param('id') requestId: string,
    @Query('organizationId') organizationId: string,
  ) {
    return this.signingRequestsService.deleteSigningRequest(requestId, organizationId);
  }
}
