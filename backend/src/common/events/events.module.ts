import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { PrismaModule } from '@modules/prisma';
import { WebhookOrchestratorService } from '../services/webhook-orchestrator.service';
import { EventEmitterService } from '../services/event-emitter.service';

@Module({
  imports: [HttpModule, PrismaModule],
  providers: [WebhookOrchestratorService, EventEmitterService],
  exports: [WebhookOrchestratorService, EventEmitterService],
})
export class EventModule {}
