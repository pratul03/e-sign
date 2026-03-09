import { Injectable, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AwsStorageService } from './services/aws-storage.service';
import { AzureStorageService } from './services/azure-storage.service';
import { CloudinaryStorageService } from './services/cloudinary-storage.service';
import { IStorageService } from './interfaces/storage.interface';

@Injectable()
export class StorageService implements IStorageService {
  private storageService: IStorageService;

  constructor(
    private configService: ConfigService,
    private awsStorage: AwsStorageService,
    private azureStorage: AzureStorageService,
    private cloudinaryStorage: CloudinaryStorageService,
  ) {
    const provider = this.configService.get('STORAGE_PROVIDER');

    if (provider === 'aws') {
      this.storageService = this.awsStorage;
    } else if (provider === 'azure') {
      this.storageService = this.azureStorage;
    } else if (provider === 'cloudinary') {
      this.storageService = this.cloudinaryStorage;
    } else {
      throw new BadRequestException('Invalid STORAGE_PROVIDER configuration');
    }
  }

  async upload(file: Buffer, path: string, metadata?: Record<string, any>): Promise<string> {
    return this.storageService.upload(file, path, metadata);
  }

  async getSignedUrl(path: string, expiresIn?: number): Promise<string> {
    return this.storageService.getSignedUrl(path, expiresIn);
  }

  async download(path: string): Promise<Buffer> {
    return this.storageService.download(path);
  }

  async delete(path: string): Promise<void> {
    return this.storageService.delete(path);
  }

  async exists(path: string): Promise<boolean> {
    return this.storageService.exists(path);
  }

  async getFileSize(path: string): Promise<number> {
    return this.storageService.getFileSize(path);
  }
}
