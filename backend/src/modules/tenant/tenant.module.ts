import { Module } from '@nestjs/common';
import { PrismaModule } from '@modules/prisma';
import { TenantService } from './tenant.service';

@Module({
  imports: [PrismaModule],
  providers: [TenantService],
  exports: [TenantService],
})
export class TenantModule {}
