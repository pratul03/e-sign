import { Module } from '@nestjs/common';
import { PrismaModule } from '@modules/prisma';
import { StorageModule } from '@modules/storage/storage.module';
import { DocumentsService } from './documents.service';
import { DocumentsController } from './documents.controller';
import { PdfService } from './pdf.service';

@Module({
  imports: [PrismaModule, StorageModule],
  providers: [DocumentsService, PdfService],
  controllers: [DocumentsController],
  exports: [DocumentsService, PdfService],
})
export class DocumentsModule {}
