import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '@modules/prisma';
import { CreateApiKeyDto } from '../dto/api-key.dto';
import * as crypto from 'crypto';

@Injectable()
export class ApiKeysService {
  constructor(private prisma: PrismaService) {}

  generateKeyPair() {
    const key = crypto.randomBytes(32).toString('hex');
    const secret = crypto.randomBytes(32).toString('hex');
    return { key, secret };
  }

  async createApiKey(organizationId: string, userId: string, createDto: CreateApiKeyDto) {
    // Verify user is admin/owner
    const membership = await this.prisma.membership.findFirst({
      where: {
        organizationId,
        userId,
        role: { in: ['OWNER', 'ADMIN'] },
      },
    });

    if (!membership) {
      throw new ForbiddenException('Only admins can create API keys');
    }

    const { key, secret } = this.generateKeyPair();

    return this.prisma.apiKey.create({
      data: {
        organizationId,
        name: createDto.name,
        key,
        secret,
        expiresAt: createDto.expiresAt,
      },
    });
  }

  async getApiKeys(organizationId: string) {
    return this.prisma.apiKey.findMany({
      where: { organizationId },
      select: {
        id: true,
        name: true,
        key: true,
        isActive: true,
        lastUsedAt: true,
        expiresAt: true,
        createdAt: true,
      },
    });
  }

  async revokeApiKey(apiKeyId: string, organizationId: string) {
    const apiKey = await this.prisma.apiKey.findFirst({
      where: { id: apiKeyId, organizationId },
    });

    if (!apiKey) {
      throw new NotFoundException('API key not found');
    }

    return this.prisma.apiKey.update({
      where: { id: apiKeyId },
      data: { isActive: false },
    });
  }

  async validateApiKey(key: string, secret: string) {
    const apiKey = await this.prisma.apiKey.findUnique({
      where: { key },
    });

    if (!apiKey || !apiKey.isActive) {
      return null;
    }

    if (apiKey.secret !== secret) {
      return null;
    }

    if (apiKey.expiresAt && apiKey.expiresAt < new Date()) {
      return null;
    }

    // Update last used
    await this.prisma.apiKey.update({
      where: { id: apiKey.id },
      data: { lastUsedAt: new Date() },
    });

    return apiKey;
  }
}
