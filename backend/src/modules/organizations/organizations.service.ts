import { Injectable, ForbiddenException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@modules/prisma';

@Injectable()
export class OrganizationsService {
  constructor(private prisma: PrismaService) {}

  async getOrganizations(userId: string) {
    return this.prisma.membership.findMany({
      where: { userId },
      include: {
        organization: true,
      },
    });
  }

  async getOrganizationById(organizationId: string, userId: string) {
    // Verify user is member of organization
    const membership = await this.prisma.membership.findFirst({
      where: {
        organizationId,
        userId,
      },
    });

    if (!membership) {
      throw new ForbiddenException('You do not have access to this organization');
    }

    return this.prisma.organization.findUnique({
      where: { id: organizationId },
    });
  }

  async updateOrganization(organizationId: string, userId: string, data: any) {
    // Verify user is admin/owner
    const membership = await this.prisma.membership.findFirst({
      where: {
        organizationId,
        userId,
        role: { in: ['OWNER', 'ADMIN'] },
      },
    });

    if (!membership) {
      throw new ForbiddenException('Only admins can update organization');
    }

    return this.prisma.organization.update({
      where: { id: organizationId },
      data,
    });
  }
}
