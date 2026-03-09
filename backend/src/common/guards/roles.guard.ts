import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PrismaService } from '@modules/prisma';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredRoles = this.reflector.get<string[]>('roles', context.getHandler());

    if (!requiredRoles) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user;
    const organizationId = request.query?.organizationId;

    if (!user || !organizationId) {
      throw new ForbiddenException('Missing required parameters');
    }

    // Get user's membership in org
    const membership = await this.prisma.membership.findFirst({
      where: {
        userId: user.sub,
        organizationId,
      },
    });

    if (!membership) {
      throw new ForbiddenException('User is not a member of this organization');
    }

    // Check if user has required role
    const hasRequiredRole = requiredRoles.includes(membership.role);

    if (!hasRequiredRole) {
      throw new ForbiddenException('Insufficient permissions for this action');
    }

    // Attach membership to request for use in controllers
    request.membership = membership;

    return true;
  }
}

