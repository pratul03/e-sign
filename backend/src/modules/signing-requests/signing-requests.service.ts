import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '@modules/prisma';
import { NotificationsService } from '@modules/notifications';
import { PdfService } from '@modules/documents/pdf.service';
import { StorageService } from '@modules/storage';
import * as crypto from 'crypto';

@Injectable()
export class SigningRequestsService {
  constructor(
    private prisma: PrismaService,
    private notificationsService: NotificationsService,
    private configService: ConfigService,
    private pdfService: PdfService,
    private storageService: StorageService,
  ) {}

  /**
   * Generate a real PDF from template content, upload it, create a Document record.
   */
  async createDocumentFromTemplate(
    organizationId: string,
    templateId: string,
    userId: string,
  ): Promise<string> {
    const template = await this.prisma.template.findFirst({
      where: { id: templateId, organizationId },
    });

    if (!template) {
      throw new NotFoundException('Template not found');
    }

    // If template already has a linked document, use it
    if (template.documentId) {
      return template.documentId;
    }

    // Generate PDF from template HTML content
    const pdfBuffer = await this.pdfService.generatePdfFromTemplate(
      template.name,
      template.content || '',
    );

    // Upload PDF to storage
    const timestamp = Date.now();
    const sanitizedName = template.name.replace(/[^a-zA-Z0-9_-]/g, '_');
    const s3Key = `org/${organizationId}/documents/${timestamp}-${sanitizedName}.pdf`;

    await this.storageService.upload(pdfBuffer, s3Key, {
      organizationId,
      templateId,
      generatedAt: new Date().toISOString(),
    });

    const documentHash = crypto.createHash('sha256').update(pdfBuffer).digest('hex');

    // Count actual pages via pdf-lib
    const { PDFDocument } = await import('pdf-lib');
    const tempDoc = await PDFDocument.load(pdfBuffer);
    const pageCount = tempDoc.getPageCount();

    // Create Document record linked to the real PDF
    const document = await this.prisma.document.create({
      data: {
        organizationId,
        createdBy: userId,
        title: template.name,
        description: `Generated from template: ${template.name}`,
        fileName: `${sanitizedName}.pdf`,
        s3Key,
        fileSize: BigInt(pdfBuffer.length),
        mimeType: 'application/pdf',
        pageCount,
        status: 'DRAFT',
        documentHash,
      },
    });

    // Create initial version
    await this.prisma.documentVersion.create({
      data: {
        documentId: document.id,
        version: 1,
        s3Key,
        fileSize: BigInt(pdfBuffer.length),
        documentHash,
      },
    });

    // Link document back to template
    await this.prisma.template.update({
      where: { id: templateId },
      data: { documentId: document.id },
    });

    return document.id;
  }

  async createSigningRequest(
    organizationId: string,
    documentId: string,
    envelopeId: string | null,
    sentBy: string,
    recipientEmail: string,
  ) {
    // Verify document exists
    const document = await this.prisma.document.findFirst({
      where: { id: documentId, organizationId },
    });

    if (!document) {
      throw new NotFoundException('Document not found');
    }

    // Generate unique access token
    const accessToken = crypto.randomBytes(32).toString('hex');

    // Set expiration to 30 days from now
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 30);

    const signingRequest = await this.prisma.signingRequest.create({
      data: {
        organizationId,
        documentId,
        envelopeId: envelopeId || undefined,
        sentBy,
        recipientEmail,
        accessToken,
        status: 'NOT_SENT',
        expiresAt,
      },
      include: {
        document: { select: { id: true, title: true, fileName: true } },
        sentByUser: { select: { id: true, email: true, firstName: true, lastName: true } },
      },
    });

    // Build signing URL
    const frontendUrl = this.configService.get('FRONTEND_URL') || 'http://localhost:3000';
    const signingUrl = `${frontendUrl}/sign/${accessToken}`;

    // Send invitation email
    try {
      await this.notificationsService.sendEnvelopeInvitation(
        recipientEmail,
        document.title,
        signingUrl,
      );
      
      // Update status to SENT after successful email
      await this.prisma.signingRequest.update({
        where: { id: signingRequest.id },
        data: { status: 'SENT' },
      });
    } catch (error) {
      console.error('Failed to send signing request email:', error);
    }

    return signingRequest;
  }

  async getSigningRequest(requestId: string, organizationId: string) {
    const signingRequest = await this.prisma.signingRequest.findFirst({
      where: { id: requestId, organizationId },
      include: {
        document: { select: { id: true, title: true, fileName: true } },
        sentByUser: { select: { id: true, email: true, firstName: true, lastName: true } },
      },
    });

    if (!signingRequest) {
      throw new NotFoundException('Signing request not found');
    }

    return signingRequest;
  }

  async getSigningRequestByToken(accessToken: string) {
    const signingRequest = await this.prisma.signingRequest.findUnique({
      where: { accessToken },
      include: {
        document: {
          select: { id: true, title: true, fileName: true, s3Key: true, status: true },
        },
        sentByUser: { select: { id: true, email: true, firstName: true, lastName: true } },
        organization: { select: { id: true, name: true } },
      },
    });

    if (!signingRequest) {
      throw new NotFoundException('Signing request not found or invalid link');
    }

    if (signingRequest.expiresAt && new Date() > signingRequest.expiresAt) {
      throw new BadRequestException('This signing request has expired');
    }

    if (signingRequest.status === 'SIGNED') {
      throw new BadRequestException('This document has already been signed');
    }

    if (signingRequest.status === 'DECLINED') {
      throw new BadRequestException('This signing request was declined');
    }

    // Generate a signed URL so the frontend can display the PDF
    let documentUrl: string | null = null;
    if (signingRequest.document.s3Key) {
      try {
        documentUrl = await this.storageService.getSignedUrl(
          signingRequest.document.s3Key,
          3600,
        );
      } catch (error) {
        console.error('Failed to generate document URL:', error);
      }
    }

    // Fetch signature placeholders for this document
    const placeholders = await this.prisma.signaturePlaceholder.findMany({
      where: { documentId: signingRequest.documentId },
      orderBy: { page: 'asc' },
    });

    // Update viewed status
    if (['NOT_SENT', 'SENT'].includes(signingRequest.status)) {
      await this.prisma.signingRequest.update({
        where: { id: signingRequest.id },
        data: { status: 'VIEWED', viewedAt: new Date() },
      });
    }

    return { ...signingRequest, documentUrl, placeholders };
  }

  /**
   * Submit a signature: embed it into the PDF, upload the signed version.
   */
  async submitSignature(
    accessToken: string,
    signatureData: string,
    signerName: string,
    ipAddress?: string,
    userAgent?: string,
  ) {
    const signingRequest = await this.prisma.signingRequest.findUnique({
      where: { accessToken },
      include: {
        document: true,
        organization: { select: { id: true, name: true } },
      },
    });

    if (!signingRequest) {
      throw new NotFoundException('Signing request not found');
    }

    if (signingRequest.expiresAt && new Date() > signingRequest.expiresAt) {
      throw new BadRequestException('This signing request has expired');
    }

    if (signingRequest.status === 'SIGNED') {
      throw new BadRequestException('This document has already been signed');
    }

    // Download the current PDF from storage using the download() method
    let pdfBuffer: Buffer;
    try {
      pdfBuffer = await this.storageService.download(signingRequest.document.s3Key);
    } catch {
      throw new BadRequestException('Failed to retrieve document for signing');
    }

    // Get signature placeholders for this document
    const placeholders = await this.prisma.signaturePlaceholder.findMany({
      where: {
        documentId: signingRequest.documentId,
        isSigned: false,
      },
      orderBy: { page: 'asc' },
    });

    // Apply signature at each placeholder position (or default if none)
    let signedPdf = pdfBuffer;
    if (placeholders.length > 0) {
      for (const ph of placeholders) {
        signedPdf = await this.pdfService.applySignatureToPdf(
          signedPdf,
          signatureData,
          ph.page,
          ph.x,
          ph.y,
          ph.width,
          ph.height,
        );

        // Mark placeholder as signed
        await this.prisma.signaturePlaceholder.update({
          where: { id: ph.id },
          data: { isSigned: true },
        });
      }
    } else {
      // Fallback: place signature at bottom of page 1
      signedPdf = await this.pdfService.applySignatureToPdf(
        pdfBuffer,
        signatureData,
        1,
        50,
        650,
        200,
        60,
      );
    }

    // Upload the signed PDF as a separate file (don't overwrite the original)
    const timestamp = Date.now();
    const signedS3Key = `org/${signingRequest.organizationId}/documents/signed/${timestamp}-${signingRequest.document.fileName}`;

    await this.storageService.upload(signedPdf, signedS3Key, {
      signingRequestId: signingRequest.id,
      signedBy: signingRequest.recipientEmail,
      signedAt: new Date().toISOString(),
    });

    const signedHash = crypto.createHash('sha256').update(signedPdf).digest('hex');

    // Create a NEW document record for the signed copy (keep original intact)
    const signedDocument = await this.prisma.document.create({
      data: {
        organizationId: signingRequest.organizationId,
        createdBy: signingRequest.sentBy,
        title: `${signingRequest.document.title} (Signed by ${signerName})`,
        description: `Signed copy of "${signingRequest.document.title}" — signed by ${signerName} (${signingRequest.recipientEmail})`,
        fileName: `signed-${signingRequest.document.fileName}`,
        s3Key: signedS3Key,
        fileSize: BigInt(signedPdf.length),
        mimeType: 'application/pdf',
        pageCount: signingRequest.document.pageCount,
        status: 'COMPLETED',
        documentHash: signedHash,
      },
    });

    // Create document version for the signed copy
    await this.prisma.documentVersion.create({
      data: {
        documentId: signedDocument.id,
        version: 1,
        s3Key: signedS3Key,
        fileSize: BigInt(signedPdf.length),
        documentHash: signedHash,
      },
    });

    // Also update the original document's status to COMPLETED
    await this.prisma.document.update({
      where: { id: signingRequest.documentId },
      data: { status: 'COMPLETED' },
    });

    // Log the signing action in audit
    try {
      await this.prisma.auditLog.create({
        data: {
          organizationId: signingRequest.organizationId,
          documentId: signedDocument.id,
          eventType: 'SIGNATURE_ADDED',
          action: `Document signed by ${signerName} (${signingRequest.recipientEmail})`,
          details: { signerName, email: signingRequest.recipientEmail },
          ipAddress: ipAddress || 'unknown',
          userAgent: userAgent || 'unknown',
        },
      });
    } catch { /* audit logging failure should not block the signing */ }

    // Mark signing request as signed
    await this.prisma.signingRequest.update({
      where: { id: signingRequest.id },
      data: { status: 'SIGNED', signedAt: new Date() },
    });

    // Send completion email with a public download link
    try {
      const frontendUrl = this.configService.get('FRONTEND_URL') || 'http://localhost:3000';
      const downloadLink = `${frontendUrl}/sign/${accessToken}?completed=true`;
      await this.notificationsService.sendCompletionEmail(
        signingRequest.recipientEmail,
        signingRequest.document.title,
        downloadLink,
      );
    } catch (error) {
      console.error('Failed to send completion email:', error);
    }

    return {
      success: true,
      message: 'Document signed successfully',
      signedAt: new Date().toISOString(),
    };
  }

  /**
   * Get the signed PDF download URL.
   */
  async getSignedDocumentUrl(accessToken: string): Promise<string> {
    const signingRequest = await this.prisma.signingRequest.findUnique({
      where: { accessToken },
      include: { document: true },
    });

    if (!signingRequest) {
      throw new NotFoundException('Signing request not found');
    }

    if (signingRequest.status !== 'SIGNED') {
      throw new BadRequestException('Document has not been signed yet');
    }

    // Find the signed document (COMPLETED status, created after signing)
    const signedDoc = await this.prisma.document.findFirst({
      where: {
        organizationId: signingRequest.organizationId,
        status: 'COMPLETED',
        title: { contains: 'Signed by' },
        s3Key: { contains: 'signed/' },
      },
      orderBy: { createdAt: 'desc' },
    });

    const s3Key = signedDoc?.s3Key || signingRequest.document.s3Key;
    return this.storageService.getSignedUrl(s3Key, 3600);
  }

  async listSigningRequests(organizationId: string, sentBy: string, limit = 10, offset = 0) {
    const [requests, total] = await Promise.all([
      this.prisma.signingRequest.findMany({
        where: { organizationId, sentBy },
        include: {
          document: { select: { id: true, title: true, fileName: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: offset,
      }),
      this.prisma.signingRequest.count({ where: { organizationId, sentBy } }),
    ]);

    return { requests, total, limit, offset };
  }

  async markAsDeclined(accessToken: string, reason?: string) {
    const signingRequest = await this.prisma.signingRequest.findUnique({
      where: { accessToken },
    });

    if (!signingRequest) {
      throw new NotFoundException('Signing request not found');
    }

    return this.prisma.signingRequest.update({
      where: { id: signingRequest.id },
      data: { status: 'DECLINED' },
    });
  }

  async deleteSigningRequest(requestId: string, organizationId: string) {
    await this.getSigningRequest(requestId, organizationId);

    return this.prisma.signingRequest.delete({
      where: { id: requestId },
    });
  }
}
