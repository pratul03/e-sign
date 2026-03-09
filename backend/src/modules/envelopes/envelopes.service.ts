import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '@modules/prisma';
import { CreateEnvelopeDto, AddRecipientDto, SignDocumentDto } from './dto/envelope.dto';
import { EventEmitterService } from '@common/services/event-emitter.service';

/**
 * EnvelopesService - Updated with Event Emission
 * 
 * Now emits webhooks when important events occur:
 * - ENVELOPE_SENT: When envelope is sent to recipients
 * - RECIPIENT_SIGNED: When a recipient signs
 * - ENVELOPE_COMPLETED: When all recipients have signed
 * - ENVELOPE_DECLINED: When recipient declines
 */
@Injectable()
export class EnvelopesService {
  constructor(
    private prisma: PrismaService,
    private eventEmitter: EventEmitterService,
  ) {}

  async createEnvelope(organizationId: string, userId: string, createDto: CreateEnvelopeDto) {
    // Verify document exists and belongs to org
    const document = await this.prisma.document.findFirst({
      where: { id: createDto.documentId, organizationId },
    });

    if (!document) {
      throw new NotFoundException('Document not found');
    }

    // Create envelope
    const envelope = await this.prisma.envelope.create({
      data: {
        organizationId,
        documentId: createDto.documentId,
        createdBy: userId,
        title: createDto.title,
        description: createDto.description,
        expiryDate: createDto.expiryDate,
        status: 'DRAFT',
      },
    });

    return envelope;
  }

  async getEnvelope(envelopeId: string, organizationId: string) {
    const envelope = await this.prisma.envelope.findFirst({
      where: { id: envelopeId, organizationId },
      include: {
        document: {
          select: {
            id: true,
            title: true,
            fileName: true,
          },
        },
        recipients: true,
        creator: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
        signatures: {
          select: {
            id: true,
            recipientEmail: true,
            timestamp: true,
          },
        },
        _count: {
          select: { signatures: true },
        },
      },
    });

    if (!envelope) {
      throw new NotFoundException('Envelope not found');
    }

    return envelope;
  }

  async getEnvelopes(organizationId: string, status?: string, limit = 10, offset = 0) {
    const where: any = { organizationId };

    if (status) {
      where.status = status;
    }

    const [envelopes, total] = await Promise.all([
      this.prisma.envelope.findMany({
        where,
        include: {
          document: { select: { title: true, fileName: true } },
          creator: { select: { email: true, firstName: true, lastName: true } },
          _count: { select: { recipients: true, signatures: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: offset,
      }),
      this.prisma.envelope.count({ where }),
    ]);

    return { envelopes, total, limit, offset };
  }

  async addRecipient(envelopeId: string, organizationId: string, recipientDto: AddRecipientDto) {
    const envelope = await this.getEnvelope(envelopeId, organizationId);

    if (envelope.status !== 'DRAFT') {
      throw new BadRequestException('Cannot add recipients to non-draft envelopes');
    }

    const recipient = await this.prisma.recipient.create({
      data: {
        envelopeId,
        email: recipientDto.email,
        fullName: recipientDto.fullName,
        signingOrder: recipientDto.signingOrder,
        recipientType: recipientDto.recipientType,
        status: 'NOT_SENT',
      },
    });

    return recipient;
  }

  async getRecipients(envelopeId: string, organizationId: string) {
    const envelope = await this.getEnvelope(envelopeId, organizationId);

    return this.prisma.recipient.findMany({
      where: { envelopeId },
      orderBy: { signingOrder: 'asc' },
    });
  }

  async sendEnvelope(envelopeId: string, organizationId: string, userId: string) {
    const envelope = await this.getEnvelope(envelopeId, organizationId);

    // Verify user is creator or admin
    const membership = await this.prisma.membership.findFirst({
      where: {
        organizationId,
        userId,
        role: { in: ['OWNER', 'ADMIN'] },
      },
    });

    if (envelope.createdBy !== userId && !membership) {
      throw new ForbiddenException('Only creator can send envelope');
    }

    // Verify recipients exist
    const recipients = await this.prisma.recipient.findMany({
      where: { envelopeId },
    });

    if (recipients.length === 0) {
      throw new BadRequestException('Envelope must have at least one recipient');
    }

    // Update envelope status
    const updatedEnvelope = await this.prisma.envelope.update({
      where: { id: envelopeId },
      data: { status: 'SENT' },
    });

    // Update recipient statuses
    await this.prisma.recipient.updateMany({
      where: { envelopeId },
      data: { status: 'SENT' },
    });

    // 🔥 EMIT WEBHOOK: ENVELOPE_SENT
    // This triggers internal handlers to:
    // 1. Send invitation emails to all recipients
    // 2. Log audit events
    // 3. Track analytics
    await this.eventEmitter.envelopeSent(organizationId, userId, {
      id: updatedEnvelope.id,
      title: updatedEnvelope.title,
      documentId: updatedEnvelope.documentId,
      recipientCount: recipients.length,
      recipients: recipients.map((r) => ({ email: r.email, name: r.fullName })),
    }).catch((error) => {
      // Don't fail the envelope send if webhook dispatch fails
      console.error('Error emitting ENVELOPE_SENT webhook:', error);
    });

    return updatedEnvelope;
  }

  async signDocument(
    envelopeId: string,
    organizationId: string,
    signatureDto: SignDocumentDto,
    userId: string,
  ) {
    const envelope = await this.getEnvelope(envelopeId, organizationId);

    if (envelope.status === 'COMPLETED') {
      throw new BadRequestException('Envelope is already completed');
    }

    // Verify recipient exists
    const recipient = await this.prisma.recipient.findFirst({
      where: {
        envelopeId,
        email: signatureDto.recipientEmail,
      },
    });

    if (!recipient) {
      throw new NotFoundException('Recipient not found');
    }

    if (recipient.signedAt) {
      throw new BadRequestException('Recipient has already signed');
    }

    // Create signature record
    const signature = await this.prisma.signature.create({
      data: {
        organizationId,
        envelopeId,
        userId,
        recipientEmail: signatureDto.recipientEmail,
        signatureType: signatureDto.signatureType as any,
        signatureData: signatureDto.signatureData,
        page: signatureDto.pageNumber,
        x: signatureDto.xPosition,
        y: signatureDto.yPosition,
      },
    });

    // Update recipient status
    await this.prisma.recipient.update({
      where: { id: recipient.id },
      data: {
        status: 'SIGNED',
        signedAt: new Date(),
      },
    });

    // 🔥 EMIT WEBHOOK: RECIPIENT_SIGNED
    // This triggers internal handlers to:
    // 1. Log audit events
    // 2. Track analytics
    // 3. Check if envelope is complete
    await this.eventEmitter.recipientSigned(organizationId, userId, {
      envelopeId,
      documentId: envelope.documentId,
      recipientEmail: signatureDto.recipientEmail,
      signatureType: signatureDto.signatureType,
      timestamp: new Date(),
    }).catch((error) => {
      console.error('Error emitting RECIPIENT_SIGNED webhook:', error);
    });

    // Check if all recipients have signed
    const remainingRecipients = await this.prisma.recipient.count({
      where: {
        envelopeId,
        signedAt: null,
      },
    });

    if (remainingRecipients === 0) {
      // Mark envelope as completed
      const completedEnvelope = await this.prisma.envelope.update({
        where: { id: envelopeId },
        data: {
          status: 'COMPLETED',
          completedAt: new Date(),
        },
      });

      // 🔥 EMIT WEBHOOK: ENVELOPE_COMPLETED
      // This triggers internal handlers to:
      // 1. Send completion emails to all parties
      // 2. Log audit events
      // 3. Generate invoice if needed
      // 4. Trigger any post-completion workflows
      await this.eventEmitter.envelopeCompleted(organizationId, userId, {
        id: completedEnvelope.id,
        title: completedEnvelope.title,
        documentId: completedEnvelope.documentId,
        completedAt: completedEnvelope.completedAt,
        signatureCount: await this.prisma.signature.count({
          where: { envelopeId },
        }),
      }).catch((error) => {
        console.error('Error emitting ENVELOPE_COMPLETED webhook:', error);
      });
    }

    return signature;
  }

  async declineEnvelope(
    envelopeId: string,
    organizationId: string,
    recipientEmail: string,
    declineReason: string,
    userId: string,
  ) {
    const envelope = await this.getEnvelope(envelopeId, organizationId);

    const recipient = await this.prisma.recipient.findFirst({
      where: { envelopeId, email: recipientEmail },
    });

    if (!recipient) {
      throw new NotFoundException('Recipient not found');
    }

    // Update recipient status
    await this.prisma.recipient.update({
      where: { id: recipient.id },
      data: {
        status: 'DECLINED',
        declinedAt: new Date(),
        declineReason,
      },
    });

    // Update envelope status if needed
    const allSigned = await this.prisma.recipient.findFirst({
      where: { envelopeId, status: { in: ['NOT_SENT', 'SENT', 'IN_PROGRESS'] } },
    });

    if (!allSigned) {
      await this.prisma.envelope.update({
        where: { id: envelopeId },
        data: { status: 'DECLINED' },
      });
    }

    // 🔥 EMIT WEBHOOK: ENVELOPE_DECLINED
    // This triggers internal handlers to:
    // 1. Notify the sender
    // 2. Log decline reason in audit trail
    // 3. Update workflow status
    await this.eventEmitter.envelopeDeclined(organizationId, userId, {
      envelopeId,
      recipientEmail,
      declineReason,
      declinedAt: new Date(),
    }).catch((error) => {
      console.error('Error emitting ENVELOPE_DECLINED webhook:', error);
    });

    return { message: 'Envelope declined successfully' };
  }

  async getEnvelopeSignatures(envelopeId: string, organizationId: string) {
    const envelope = await this.getEnvelope(envelopeId, organizationId);

    return this.prisma.signature.findMany({
      where: { envelopeId },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}
