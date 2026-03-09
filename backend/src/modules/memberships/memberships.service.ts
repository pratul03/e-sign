import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '@modules/prisma';
import { InviteMemberDto, UpdateMemberDto } from './dto/membership.dto';

@Injectable()
export class MembershipsService {
  constructor(private prisma: PrismaService) {}

  async inviteMember(
    organizationId: string,
    userId: string,
    inviteDto: InviteMemberDto,
  ) {
    // Check if inviter is admin or owner
    const inviterMembership = await this.prisma.membership.findFirst({
      where: {
        organizationId,
        userId,
        role: { in: ['OWNER', 'ADMIN'] },
      },
    });

    if (!inviterMembership) {
      throw new ForbiddenException('Only admins can invite members');
    }

    // Check if member already exists
    const existingMembership = await this.prisma.membership.findFirst({
      where: {
        organizationId,
        user: { email: inviteDto.email },
      },
    });

    if (existingMembership) {
      throw new BadRequestException('User is already a member of this organization');
    }

    // Find or create user
    let user = await this.prisma.user.findUnique({
      where: { email: inviteDto.email },
    });

    if (!user) {
      user = await this.prisma.user.create({
        data: {
          email: inviteDto.email,
          firstName: '',
          lastName: '',
          isActive: false, // Inactive until they sign up
        },
      });
    }

    // Create membership
    return this.prisma.membership.create({
      data: {
        organizationId,
        userId: user.id,
        role: inviteDto.role as any,
      },
    });
  }

  async getMembers(organizationId: string, limit = 10, offset = 0) {
    const [members, total] = await Promise.all([
      this.prisma.membership.findMany({
        where: { organizationId },
        include: {
          user: {
            select: { id: true, email: true, firstName: true, lastName: true, profilePicture: true },
          },
        },
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: offset,
      }),
      this.prisma.membership.count({ where: { organizationId } }),
    ]);

    return { members, total, limit, offset };
  }

  async getMember(membershipId: string, organizationId: string) {
    const membership = await this.prisma.membership.findFirst({
      where: { id: membershipId, organizationId },
      include: {
        user: {
          select: { id: true, email: true, firstName: true, lastName: true },
        },
      },
    });

    if (!membership) {
      throw new NotFoundException('Member not found');
    }

    return membership;
  }

  async updateMemberRole(
    membershipId: string,
    organizationId: string,
    userId: string,
    updateDto: UpdateMemberDto,
  ) {
    // Check if updater is owner
    const updaterMembership = await this.prisma.membership.findFirst({
      where: {
        organizationId,
        userId,
        role: 'OWNER',
      },
    });

    if (!updaterMembership) {
      throw new ForbiddenException('Only owners can update member roles');
    }

    const membership = await this.getMember(membershipId, organizationId);

    // Cannot change owner role
    if (membership.role === 'OWNER') {
      throw new BadRequestException('Cannot change owner role');
    }

    return this.prisma.membership.update({
      where: { id: membershipId },
      data: { role: updateDto.role as any },
    });
  }

  async removeMember(
    membershipId: string,
    organizationId: string,
    userId: string,
  ) {
    // Check if remover is owner
    const removerMembership = await this.prisma.membership.findFirst({
      where: {
        organizationId,
        userId,
        role: 'OWNER',
      },
    });

    if (!removerMembership) {
      throw new ForbiddenException('Only owners can remove members');
    }

    const membership = await this.getMember(membershipId, organizationId);

    if (membership.role === 'OWNER') {
      throw new BadRequestException('Cannot remove owner');
    }

    await this.prisma.membership.delete({ where: { id: membershipId } });

    return { message: 'Member removed successfully' };
  }
}
