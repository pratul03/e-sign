import { Module } from '@nestjs/common';
import { PrismaModule } from '@modules/prisma';
import { EventModule } from '@common/events/events.module';
import { EnvelopesService } from './envelopes.service';
import { EnvelopesController } from './envelopes.controller';

@Module({
  imports: [PrismaModule, EventModule],
  providers: [EnvelopesService],
  controllers: [EnvelopesController],
  exports: [EnvelopesService],
})
export class EnvelopesModule {}
