import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from '@modules/prisma';
import { StorageService } from './storage.service';
import { AwsStorageService } from './services/aws-storage.service';
import { AzureStorageService } from './services/azure-storage.service';
import { CloudinaryStorageService } from './services/cloudinary-storage.service';

@Module({
  imports: [PrismaModule, ConfigModule],
  providers: [StorageService, AwsStorageService, AzureStorageService, CloudinaryStorageService],
  exports: [StorageService],
})
export class StorageModule {}
