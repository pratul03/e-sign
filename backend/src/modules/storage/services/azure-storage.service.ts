import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { BlobServiceClient, BlobSASPermissions } from '@azure/storage-blob';
import { IStorageService } from '../interfaces/storage.interface';

@Injectable()
export class AzureStorageService implements IStorageService {
  private blobServiceClient: BlobServiceClient;
  private containerName: string;

  constructor(private configService: ConfigService) {
    const connectionString = `DefaultEndpointsProtocol=https;AccountName=${this.configService.get('AZURE_STORAGE_ACCOUNT_NAME')};AccountKey=${this.configService.get('AZURE_STORAGE_ACCOUNT_KEY')};EndpointSuffix=core.windows.net`;
    
    this.blobServiceClient = BlobServiceClient.fromConnectionString(connectionString);
    this.containerName = this.configService.get('AZURE_CONTAINER_NAME') || '';
  }

  async upload(file: Buffer, path: string, metadata?: Record<string, any>): Promise<string> {
    const containerClient = this.blobServiceClient.getContainerClient(this.containerName);
    const blockBlobClient = containerClient.getBlockBlobClient(path);

    await blockBlobClient.upload(file, file.length, {
      metadata,
    });

    return path;
  }

  async getSignedUrl(path: string, expiresIn: number = 3600): Promise<string> {
    const containerClient = this.blobServiceClient.getContainerClient(this.containerName);
    const blockBlobClient = containerClient.getBlockBlobClient(path);

    const expiresDate = new Date();
    expiresDate.setSeconds(expiresDate.getSeconds() + expiresIn);

    // Use the new API from @azure/storage-blob v12.31
    const sasUrl = await blockBlobClient.generateSasUrl({
      permissions: BlobSASPermissions.parse('r'),
      expiresOn: expiresDate,
    } as any);
    return sasUrl;
  }

  async download(path: string): Promise<Buffer> {
    const containerClient = this.blobServiceClient.getContainerClient(this.containerName);
    const blockBlobClient = containerClient.getBlockBlobClient(path);
    const downloadResponse = await blockBlobClient.download(0);
    const readableStream = downloadResponse.readableStreamBody;
    if (!readableStream) throw new Error('Failed to download blob');
    const chunks: Buffer[] = [];
    for await (const chunk of readableStream as any) {
      chunks.push(Buffer.from(chunk));
    }
    return Buffer.concat(chunks);
  }

  async delete(path: string): Promise<void> {
    const containerClient = this.blobServiceClient.getContainerClient(this.containerName);
    const blockBlobClient = containerClient.getBlockBlobClient(path);

    await blockBlobClient.delete();
  }

  async exists(path: string): Promise<boolean> {
    try {
      const containerClient = this.blobServiceClient.getContainerClient(this.containerName);
      const blockBlobClient = containerClient.getBlockBlobClient(path);

      const props = await blockBlobClient.getProperties();
      return !!props;
    } catch {
      return false;
    }
  }

  async getFileSize(path: string): Promise<number> {
    const containerClient = this.blobServiceClient.getContainerClient(this.containerName);
    const blockBlobClient = containerClient.getBlockBlobClient(path);

    const props = await blockBlobClient.getProperties();
    return props.contentLength || 0;
  }
}
