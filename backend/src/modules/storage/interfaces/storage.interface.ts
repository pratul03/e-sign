export interface IStorageService {
  upload(file: Buffer, path: string, metadata?: Record<string, any>): Promise<string>;
  getSignedUrl(path: string, expiresIn?: number): Promise<string>;
  download(path: string): Promise<Buffer>;
  delete(path: string): Promise<void>;
  exists(path: string): Promise<boolean>;
  getFileSize(path: string): Promise<number>;
}
