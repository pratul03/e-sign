import { Injectable } from '@nestjs/common';

@Injectable()
export class TenantService {
  extractTenantFromRequest(organizationId: string) {
    return {
      organizationId,
      timestamp: new Date(),
    };
  }

  validateTenantAccess(userOrgId: string, requestedOrgId: string): boolean {
    return userOrgId === requestedOrgId;
  }
}
