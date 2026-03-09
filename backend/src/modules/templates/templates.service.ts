import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@modules/prisma';
import { CreateTemplateDto, CreateFieldDto } from './dto/template.dto';

@Injectable()
export class TemplatesService {
  constructor(private prisma: PrismaService) {}

  async createTemplate(organizationId: string, createDto: CreateTemplateDto) {
    // If documentId is provided, verify it exists
    if (createDto.documentId) {
      const document = await this.prisma.document.findFirst({
        where: { id: createDto.documentId, organizationId },
      });

      if (!document) {
        throw new NotFoundException('Document not found');
      }
    }

    return this.prisma.template.create({
      data: {
        organizationId,
        documentId: createDto.documentId || null,
        name: createDto.name,
        description: createDto.description,
        content: createDto.content || null,
      },
    });
  }

  async updateTemplate(
    templateId: string,
    organizationId: string,
    updateDto: CreateTemplateDto,
  ) {
    // Verify template exists and belongs to organization
    const template = await this.prisma.template.findFirst({
      where: { id: templateId, organizationId },
    });

    if (!template) {
      throw new NotFoundException('Template not found');
    }

    // If documentId is provided, verify it exists
    if (updateDto.documentId) {
      const document = await this.prisma.document.findFirst({
        where: { id: updateDto.documentId, organizationId },
      });

      if (!document) {
        throw new NotFoundException('Document not found');
      }
    }

    return this.prisma.template.update({
      where: { id: templateId },
      data: {
        name: updateDto.name,
        description: updateDto.description,
        content: updateDto.content || null,
        documentId: updateDto.documentId || null,
      },
    });
  }

  async getTemplate(templateId: string, organizationId: string) {
    const template = await this.prisma.template.findFirst({
      where: { id: templateId, organizationId },
      include: {
        document: { select: { id: true, title: true, fileName: true } },
        fields: true,
      },
    });

    if (!template) {
      throw new NotFoundException('Template not found');
    }

    return template;
  }

  async getTemplates(organizationId: string, limit = 10, offset = 0) {
    const [templates, total] = await Promise.all([
      this.prisma.template.findMany({
        where: { organizationId },
        include: {
          document: { select: { title: true } },
          _count: { select: { fields: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: offset,
      }),
      this.prisma.template.count({ where: { organizationId } }),
    ]);

    return { templates, total, limit, offset };
  }

  async addField(
    templateId: string,
    organizationId: string,
    createFieldDto: CreateFieldDto,
  ) {
    const template = await this.getTemplate(templateId, organizationId);

    return this.prisma.field.create({
      data: {
        templateId,
        fieldType: createFieldDto.fieldType as any,
        label: createFieldDto.label,
        page: createFieldDto.page,
        x: createFieldDto.x,
        y: createFieldDto.y,
        width: createFieldDto.width,
        height: createFieldDto.height,
        required: createFieldDto.required,
      },
    });
  }

  async getFields(templateId: string, organizationId: string) {
    const template = await this.getTemplate(templateId, organizationId);

    return this.prisma.field.findMany({
      where: { templateId },
      orderBy: { page: 'asc' },
    });
  }

  async deleteTemplate(templateId: string, organizationId: string) {
    const template = await this.getTemplate(templateId, organizationId);

    await this.prisma.template.delete({ where: { id: templateId } });

    return { message: 'Template deleted successfully' };
  }

  async savePlaceholders(
    templateId: string,
    organizationId: string,
    placeholders: Array<{ id?: string; name: string; email: string; type: string; required: boolean }>,
  ) {
    await this.getTemplate(templateId, organizationId);

    return this.prisma.template.update({
      where: { id: templateId },
      data: { placeholders },
    });
  }

  async getPlaceholders(templateId: string, organizationId: string) {
    await this.getTemplate(templateId, organizationId);

    const raw = await this.prisma.template.findUnique({
      where: { id: templateId },
      select: { placeholders: true },
    });

    return { placeholders: (raw?.placeholders as any[]) || [] };
  }
}
