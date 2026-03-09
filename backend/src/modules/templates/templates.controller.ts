import {
  Controller,
  Post,
  Get,
  Put,
  Delete,
  UseGuards,
  Body,
  Param,
  Query,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiParam, ApiQuery, ApiBody } from '@nestjs/swagger';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { TemplatesService } from './templates.service';
import { CreateTemplateDto, CreateFieldDto } from './dto/template.dto';

@ApiTags('Templates')
@Controller({ path: 'templates', version: '1' })
@UseGuards(JwtAuthGuard)
@ApiBearerAuth('JWT')
export class TemplatesController {
  constructor(private templatesService: TemplatesService) {}

  @Post()
  @ApiOperation({ summary: 'Create template', description: 'Create a new signing template' })
  @ApiQuery({ name: 'organizationId', description: 'ID of the organization', required: true })
  @ApiBody({ type: CreateTemplateDto })
  @ApiResponse({ status: 201, description: 'Template created successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async createTemplate(
    @Body() createDto: CreateTemplateDto,
    @Query('organizationId') organizationId: string,
  ) {
    return this.templatesService.createTemplate(organizationId, createDto);
  }

  @Get()
  @ApiOperation({ summary: 'List templates', description: 'Retrieve a list of signing templates' })
  @ApiQuery({ name: 'organizationId', description: 'ID of the organization', required: true })
  @ApiQuery({ name: 'limit', description: 'Number of templates to return', required: false, type: Number })
  @ApiQuery({ name: 'offset', description: 'Number of templates to skip', required: false, type: Number })
  @ApiResponse({ status: 200, description: 'Templates retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getTemplates(
    @Query('organizationId') organizationId: string,
    @Query('limit') limit: number = 10,
    @Query('offset') offset: number = 0,
  ) {
    return this.templatesService.getTemplates(organizationId, limit, offset);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get template details', description: 'Retrieve details of a specific template' })
  @ApiParam({ name: 'id', description: 'Template ID' })
  @ApiQuery({ name: 'organizationId', description: 'ID of the organization', required: true })
  @ApiResponse({ status: 200, description: 'Template retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Template not found' })
  async getTemplate(
    @Param('id') templateId: string,
    @Query('organizationId') organizationId: string,
  ) {
    return this.templatesService.getTemplate(templateId, organizationId);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update template', description: 'Update a signing template' })
  @ApiParam({ name: 'id', description: 'Template ID' })
  @ApiQuery({ name: 'organizationId', description: 'ID of the organization', required: true })
  @ApiBody({ type: CreateTemplateDto })
  @ApiResponse({ status: 200, description: 'Template updated successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Template not found' })
  async updateTemplate(
    @Param('id') templateId: string,
    @Body() updateDto: CreateTemplateDto,
    @Query('organizationId') organizationId: string,
  ) {
    return this.templatesService.updateTemplate(templateId, organizationId, updateDto);
  }

  @Post(':id/fields')
  @ApiOperation({ summary: 'Add template field', description: 'Add a new field to a template' })
  @ApiParam({ name: 'id', description: 'Template ID' })
  @ApiQuery({ name: 'organizationId', description: 'ID of the organization', required: true })
  @ApiBody({ type: CreateFieldDto })
  @ApiResponse({ status: 201, description: 'Field added successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async addField(
    @Param('id') templateId: string,
    @Body() createFieldDto: CreateFieldDto,
    @Query('organizationId') organizationId: string,
  ) {
    return this.templatesService.addField(templateId, organizationId, createFieldDto);
  }

  @Get(':id/fields')
  @ApiOperation({ summary: 'Get template fields', description: 'Retrieve all fields in a template' })
  @ApiParam({ name: 'id', description: 'Template ID' })
  @ApiQuery({ name: 'organizationId', description: 'ID of the organization', required: true })
  @ApiResponse({ status: 200, description: 'Template fields retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getFields(
    @Param('id') templateId: string,
    @Query('organizationId') organizationId: string,
  ) {
    return this.templatesService.getFields(templateId, organizationId);
  }

  @Post(':id/placeholders')
  @ApiOperation({ summary: 'Save signature placeholders', description: 'Save the list of signers/placeholders for a template' })
  @ApiParam({ name: 'id', description: 'Template ID' })
  @ApiQuery({ name: 'organizationId', description: 'ID of the organization', required: true })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        placeholders: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              name: { type: 'string' },
              email: { type: 'string' },
              type: { type: 'string', enum: ['signature', 'initials', 'date'] },
              required: { type: 'boolean' },
            },
          },
        },
      },
      required: ['placeholders'],
    },
  })
  @ApiResponse({ status: 200, description: 'Placeholders saved successfully' })
  @ApiResponse({ status: 404, description: 'Template not found' })
  async savePlaceholders(
    @Param('id') templateId: string,
    @Body() body: { placeholders: Array<{ id?: string; name: string; email: string; type: string; required: boolean }> },
    @Query('organizationId') organizationId: string,
  ) {
    return this.templatesService.savePlaceholders(templateId, organizationId, body.placeholders);
  }

  @Get(':id/placeholders')
  @ApiOperation({ summary: 'Get signature placeholders', description: 'Get saved signers/placeholders for a template' })
  @ApiParam({ name: 'id', description: 'Template ID' })
  @ApiQuery({ name: 'organizationId', description: 'ID of the organization', required: true })
  @ApiResponse({ status: 200, description: 'Placeholders retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Template not found' })
  async getPlaceholders(
    @Param('id') templateId: string,
    @Query('organizationId') organizationId: string,
  ) {
    return this.templatesService.getPlaceholders(templateId, organizationId);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete template', description: 'Delete a signing template' })
  @ApiParam({ name: 'id', description: 'Template ID' })
  @ApiQuery({ name: 'organizationId', description: 'ID of the organization', required: true })
  @ApiResponse({ status: 200, description: 'Template deleted successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Template not found' })
  async deleteTemplate(
    @Param('id') templateId: string,
    @Query('organizationId') organizationId: string,
  ) {
    return this.templatesService.deleteTemplate(templateId, organizationId);
  }
}
