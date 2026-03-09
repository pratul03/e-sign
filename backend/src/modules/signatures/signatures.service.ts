import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@modules/prisma';
import { SignatureType } from '@prisma/client';

@Injectable()
export class SignaturesService {
  constructor(private prisma: PrismaService) {}

  async getSignature(signatureId: string, organizationId: string) {
    const signature = await this.prisma.signature.findFirst({
      where: { id: signatureId, organizationId },
      include: {
        user: { select: { id: true, email: true, firstName: true, lastName: true } },
      },
    });

    if (!signature) {
      throw new NotFoundException('Signature not found');
    }

    return signature;
  }

  async getSignatures(organizationId: string, limit = 10, offset = 0) {
    const [signatures, total] = await Promise.all([
      this.prisma.signature.findMany({
        where: { organizationId },
        include: {
          user: { select: { id: true, email: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: offset,
      }),
      this.prisma.signature.count({ where: { organizationId } }),
    ]);

    return { signatures, total, limit, offset };
  }

  async getEnvelopeSignatures(envelopeId: string, organizationId: string) {
    return this.prisma.signature.findMany({
      where: { envelopeId, organizationId },
      include: {
        user: { select: { id: true, email: true, firstName: true, lastName: true } },
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  async createSignature(
    organizationId: string,
    envelopeId: string,
    userId: string,
    recipientEmail: string,
    signatureType: SignatureType,
    signatureData: string,
    page: number,
    x: number,
    y: number,
    width?: number,
    height?: number,
  ) {
    const signature = await this.prisma.signature.create({
      data: {
        organizationId,
        envelopeId,
        userId,
        recipientEmail,
        signatureType,
        signatureData,
        page,
        x,
        y,
        width,
        height,
        ipAddress: '0.0.0.0', // TODO: Get from request context
        userAgent: 'Mozilla', // TODO: Get from request context
      },
      include: {
        user: { select: { id: true, email: true, firstName: true, lastName: true } },
      },
    });

    return signature;
  }
}
