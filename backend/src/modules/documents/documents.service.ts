import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '@modules/prisma';
import { StorageService } from '@modules/storage';
import { UploadDocumentDto } from './dto/document.dto';
import * as crypto from 'crypto';
import { DocumentStatus } from '@prisma/client';

@Injectable()
export class DocumentsService {
  constructor(
    private prisma: PrismaService,
    private storage: StorageService,
  ) {}

  async uploadDocument(
    organizationId: string,
    userId: string,
    file: Express.Multer.File,
    uploadDto: UploadDocumentDto,
  ) {
    // Generate unique S3 key
    const timestamp = Date.now();
    const s3Key = `org/${organizationId}/documents/${timestamp}-${file.originalname}`;

    // Calculate file hash for integrity
    const documentHash = crypto.createHash('sha256').update(file.buffer).digest('hex');

    // Upload to storage
    await this.storage.upload(file.buffer, s3Key, {
      organizationId,
      fileName: file.originalname,
      uploadedBy: userId,
      uploadDate: new Date().toISOString(),
    });

    // Create document record
    const document = await this.prisma.document.create({
      data: {
        organizationId,
        createdBy: userId,
        title: uploadDto.title,
        description: uploadDto.description,
        fileName: file.originalname,
        s3Key,
        fileSize: file.size,
        mimeType: file.mimetype,
        documentHash,
        status: 'DRAFT',
        pageCount: 1, // Will be updated by document processor
      },
    });

    // Create initial version
    await this.prisma.documentVersion.create({
      data: {
        documentId: document.id,
        version: 1,
        s3Key,
        fileSize: file.size,
        documentHash,
      },
    });

    return document;
  }

  async getDocument(documentId: string, organizationId: string) {
    const document = await this.prisma.document.findFirst({
      where: {
        id: documentId,
        organizationId,
      },
      include: {
        creator: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
        versions: true,
      },
    });

    if (!document) {
      throw new NotFoundException('Document not found');
    }

    return document;
  }

  async getDocuments(organizationId: string, limit = 10, offset = 0, status?: string) {
    const where: any = { organizationId };

    if (status) {
      where.status = status;
    }

    const [documents, total] = await Promise.all([
      this.prisma.document.findMany({
        where,
        include: {
          creator: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
            },
          },
          _count: {
            select: { envelopes: true },
          },
        },
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: offset,
      }),
      this.prisma.document.count({ where }),
    ]);

    return {
      documents,
      total,
      limit,
      offset,
    };
  }

  async getSignedUrl(documentId: string, organizationId: string, expiresIn = 3600) {
    const document = await this.getDocument(documentId, organizationId);

    const signedUrl = await this.storage.getSignedUrl(document.s3Key, expiresIn);

    return {
      url: signedUrl,
      expiresIn,
      fileName: document.fileName,
    };
  }

  async downloadDocument(documentId: string, organizationId: string) {
    const document = await this.getDocument(documentId, organizationId);
    const buffer = await this.storage.download(document.s3Key);
    return {
      buffer,
      fileName: document.fileName,
      mimeType: 'application/pdf',
    };
  }

  async deleteDocument(documentId: string, organizationId: string, userId: string) {
    const document = await this.getDocument(documentId, organizationId);

    // Check if user is creator or admin
    const membership = await this.prisma.membership.findFirst({
      where: {
        organizationId,
        userId,
        role: { in: ['OWNER', 'ADMIN'] },
      },
    });

    if (document.createdBy !== userId && !membership) {
      throw new ForbiddenException('You cannot delete this document');
    }

    // Delete from storage
    const versions = await this.prisma.documentVersion.findMany({
      where: { documentId },
    });

    for (const version of versions) {
      await this.storage.delete(version.s3Key);
    }

    // Delete from database
    await this.prisma.document.delete({
      where: { id: documentId },
    });

    return { message: 'Document deleted successfully' };
  }

  async updateDocumentStatus(documentId: string, organizationId: string, status: DocumentStatus) {
    const document = await this.getDocument(documentId, organizationId);

    return this.prisma.document.update({
      where: { id: documentId },
      data: { status },
    });
  }

  async getDocumentVersion(documentId: string, organizationId: string, version: number) {
    const document = await this.getDocument(documentId, organizationId);

    const versionRecord = await this.prisma.documentVersion.findFirst({
      where: {
        documentId,
        version,
      },
    });

    if (!versionRecord) {
      throw new NotFoundException('Document version not found');
    }

    return versionRecord;
  }

  async getDocumentVersions(documentId: string, organizationId: string) {
    const document = await this.getDocument(documentId, organizationId);

    return this.prisma.documentVersion.findMany({
      where: { documentId },
      orderBy: { version: 'desc' },
    });
  }

  async createSignaturePlaceholder(
    documentId: string,
    organizationId: string,
    page: number,
    x: number,
    y: number,
    width = 150,
    height = 75,
    signerEmail?: string,
    label?: string,
  ) {
    // Verify document exists
    await this.getDocument(documentId, organizationId);

    return this.prisma.signaturePlaceholder.create({
      data: {
        documentId,
        page,
        x,
        y,
        width,
        height,
        signerEmail,
        label,
        required: true,
        isSigned: false,
      },
    });
  }

  async getSignaturePlaceholders(documentId: string, organizationId: string) {
    // Verify document exists
    await this.getDocument(documentId, organizationId);

    return this.prisma.signaturePlaceholder.findMany({
      where: { documentId },
      orderBy: { page: 'asc' },
    });
  }

  async deleteSignaturePlaceholder(placeholderId: string, documentId: string, organizationId: string) {
    // Verify document exists
    await this.getDocument(documentId, organizationId);

    const placeholder = await this.prisma.signaturePlaceholder.findFirst({
      where: { id: placeholderId, documentId },
    });

    if (!placeholder) {
      throw new NotFoundException('Signature placeholder not found');
    }

    return this.prisma.signaturePlaceholder.delete({
      where: { id: placeholderId },
    });
  }

  async updateSignaturePlaceholder(
    placeholderId: string,
    documentId: string,
    organizationId: string,
    data: any,
  ) {
    // Verify document exists
    await this.getDocument(documentId, organizationId);

    const placeholder = await this.prisma.signaturePlaceholder.findFirst({
      where: { id: placeholderId, documentId },
    });

    if (!placeholder) {
      throw new NotFoundException('Signature placeholder not found');
    }

    return this.prisma.signaturePlaceholder.update({
      where: { id: placeholderId },
      data,
    });
  }
}
