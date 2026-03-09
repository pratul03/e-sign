import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { v2 as cloudinary } from 'cloudinary';
import { IStorageService } from '../interfaces/storage.interface';

@Injectable()
export class CloudinaryStorageService implements IStorageService {
  private logger = new Logger('CloudinaryStorageService');

  constructor(private configService: ConfigService) {
    const cloudName = this.configService.get('CLOUDINARY_CLOUD_NAME');
    const apiKey = this.configService.get('CLOUDINARY_API_KEY');
    const apiSecret = this.configService.get('CLOUDINARY_API_SECRET');

    cloudinary.config({
      cloud_name: cloudName,
      api_key: apiKey,
      api_secret: apiSecret,
    });
  }

  /**
   * Upload file to Cloudinary
   * Stores the file path as public_id for later retrieval
   */
  async upload(file: Buffer, path: string, metadata?: Record<string, any>): Promise<string> {
    try {
      // Convert buffer to base64 data URI for upload
      const dataURI = `data:application/octet-stream;base64,${file.toString('base64')}`;

      const result = await cloudinary.uploader.upload(dataURI, {
        public_id: this.sanitizePublicId(path),
        resource_type: 'raw',
        overwrite: true,
        folder: 'esign',
      });

      this.logger.log(`File uploaded successfully: ${result.public_id}`);
      // Return the secure_url which is the full public URL
      return result.secure_url;
    } catch (error) {
      this.logger.error(`Upload failed for ${path}:`, error);
      throw error;
    }
  }

  /**
   * Get signed URL for accessing the file.
   * PDFs are uploaded as resource_type: 'raw' under folder 'esign/'.
   */
  async getSignedUrl(path: string, expiresIn: number = 3600): Promise<string> {
    try {
      const sanitized = this.sanitizePublicId(path);
      const publicId = `esign/${sanitized}`;

      // sign_url: true adds an anti-tampering signature without changing the
      // delivery type — works for public (type: 'upload') raw resources.
      // Do NOT pass expires_at here: that switches delivery type to 'authenticated'
      // which 401s because the resource was uploaded as 'upload' (public).
      const url = cloudinary.url(publicId, {
        secure: true,
        resource_type: 'raw',
        sign_url: true,
      });

      return url || '';
    } catch (error) {
      this.logger.warn(`Failed to generate signed URL for ${path}:`, error);
      throw new Error(`Could not generate download URL for file: ${path}`);
    }
  }

  /**
   * Download file from Cloudinary and return as Buffer.
   * Uses Cloudinary's API to get the resource info and build a proper authenticated URL.
   */
  async download(path: string): Promise<Buffer> {
    const sanitized = this.sanitizePublicId(path);
    const publicId = `esign/${sanitized}`;

    try {
      this.logger.debug(`Fetching resource info for: ${publicId}`);
      
      // Get full resource metadata including type, access_mode, and URL info
      const resource = await cloudinary.api.resource(publicId, { resource_type: 'raw' });
      
      if (!resource) {
        throw new Error(`Resource not found: ${publicId}`);
      }

      // Use the secure_url from the API response (this is the authenticated URL)
      const downloadUrl = resource.secure_url;
      
      if (!downloadUrl) {
        throw new Error(`No secure URL available for: ${publicId}`);
      }

      this.logger.debug(`Fetching from secure_url: ${downloadUrl.substring(0, 80)}...`);
      
      const response = await fetch(downloadUrl);
      if (!response.ok) {
        throw new Error(`Failed to download file from Cloudinary: ${response.status} ${response.statusText}`);
      }

      const arrayBuffer = await response.arrayBuffer();
      this.logger.debug(`Successfully downloaded ${arrayBuffer.byteLength} bytes for ${publicId}`);
      return Buffer.from(arrayBuffer);
    } catch (error) {
      this.logger.error(`Download error for ${path}:`, error instanceof Error ? error.message : error);
      throw error;
    }
  }

  /**
   * Delete file from Cloudinary
   */
  async delete(path: string): Promise<void> {
    try {
      const publicId = `esign/${this.sanitizePublicId(path)}`;
      await cloudinary.uploader.destroy(publicId, { resource_type: 'raw' });
      this.logger.log(`File deleted successfully: ${publicId}`);
    } catch (error) {
      this.logger.error(`Delete failed for ${path}:`, error);
      throw error;
    }
  }

  /**
   * Check if file exists in Cloudinary
   */
  async exists(path: string): Promise<boolean> {
    try {
      const publicId = `esign/${this.sanitizePublicId(path)}`;
      const result = await cloudinary.api.resource(publicId, { resource_type: 'raw' });
      return !!result && !result.error;
    } catch (error: any) {
      if (error.message && error.message.includes('not found')) {
        return false;
      }
      this.logger.error(`Error checking if file exists ${path}:`, error);
      return false;
    }
  }

  /**
   * Get file size from Cloudinary
   */
  async getFileSize(path: string): Promise<number> {
    try {
      const publicId = `esign/${this.sanitizePublicId(path)}`;
      const result = await cloudinary.api.resource(publicId, { resource_type: 'raw' });

      if (result && result.bytes) {
        return result.bytes;
      }
      return 0;
    } catch (error) {
      this.logger.error(`Failed to get file size for ${path}:`, error);
      return 0;
    }
  }

  /**
   * Sanitize path to be a valid Cloudinary public_id
   * Removes leading/trailing slashes and replaces invalid characters
   */
  private sanitizePublicId(path: string): string {
    return path
      .replace(/^\//, '') // Remove leading slash
      .replace(/\/$/, '') // Remove trailing slash
      .replace(/\s+/g, '_') // Replace spaces with underscores
      .replace(/[^a-zA-Z0-9._/-]/g, '-'); // Replace invalid chars with hyphens
  }
}
