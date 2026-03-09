import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@modules/prisma';

@Injectable()
export class AuditService {
  constructor(private prisma: PrismaService) {}

  async logEvent(
    organizationId: string,
    eventType: string,
    action: string,
    details?: Record<string, any>,
    userId?: string,
    documentId?: string,
    envelopeId?: string,
    ipAddress?: string,
    userAgent?: string,
  ) {
    return this.prisma.auditLog.create({
      data: {
        organizationId,
        eventType: eventType as any,
        action,
        details,
        userId,
        documentId,
        envelopeId,
        ipAddress,
        userAgent,
      },
    });
  }

  async getAuditLogs(
    organizationId: string,
    limit = 50,
    offset = 0,
    filters?: {
      eventType?: string;
      userId?: string;
      startDate?: Date;
      endDate?: Date;
    },
  ) {
    const where: any = { organizationId };

    if (filters?.eventType) where.eventType = filters.eventType;
    if (filters?.userId) where.userId = filters.userId;

    if (filters?.startDate || filters?.endDate) {
      where.createdAt = {};
      if (filters.startDate) where.createdAt.gte = filters.startDate;
      if (filters.endDate) where.createdAt.lte = filters.endDate;
    }

    const [logs, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        where,
        include: {
          user: { select: { email: true, firstName: true, lastName: true } },
          document: { select: { title: true } },
          envelope: { select: { title: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: offset,
      }),
      this.prisma.auditLog.count({ where }),
    ]);

    return { logs, total, limit, offset };
  }

  async getAuditLog(logId: string, organizationId: string) {
    const log = await this.prisma.auditLog.findFirst({
      where: { id: logId, organizationId },
      include: {
        user: { select: { id: true, email: true, firstName: true, lastName: true } },
        document: true,
        envelope: true,
      },
    });

    if (!log) {
      throw new NotFoundException('Audit log not found');
    }

    return log;
  }
}
