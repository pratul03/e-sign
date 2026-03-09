import { Module } from '@nestjs/common';
import { PrismaModule } from '@modules/prisma';
import { NotificationsModule } from '@modules/notifications';
import { DocumentsModule } from '@modules/documents';
import { StorageModule } from '@modules/storage';
import { SigningRequestsService } from './signing-requests.service';
import { SigningRequestsController } from './signing-requests.controller';

@Module({
  imports: [PrismaModule, NotificationsModule, DocumentsModule, StorageModule],
  providers: [SigningRequestsService],
  controllers: [SigningRequestsController],
  exports: [SigningRequestsService],
})
export class SigningRequestsModule {}
