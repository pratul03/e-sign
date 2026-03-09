import { NestFactory } from '@nestjs/core';
import { ValidationPipe, VersioningType } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import * as express from 'express';
import { AppModule } from './app.module';

// Allow BigInt fields (e.g. fileSize from Prisma) to be JSON-serialized as numbers
(BigInt.prototype as any).toJSON = function () {
  return Number(this);
};

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);

  // Configure request body size limit (2MB is sufficient for compressed images)
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ limit: '2mb', extended: true }));
  
  // Cookie parser middleware
  app.use(cookieParser());

  // Global prefix
  app.setGlobalPrefix('api');

  // Versioning
  app.enableVersioning({
    type: VersioningType.URI,
    prefix: 'v',
  });

  // Security
  app.use(helmet());

  // CORS
  app.enableCors({
    origin: configService.get('FRONTEND_URL') || 'http://localhost:3000',
    credentials: true,
  });

  // Validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // Swagger Documentation
  const config = new DocumentBuilder()
    .setTitle('Enterprise Digital Signing Platform API')
    .setDescription('API documentation for the E-Sign platform - Enterprise Digital Signing Solution')
    .setVersion('1.0.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Enter your JWT token',
      },
      'JWT',
    )
    .addTag('Auth', 'Authentication and authorization endpoints')
    .addTag('Users', 'User profile and organization endpoints')
    .addTag('Documents', 'Document upload, retrieval, and management')
    .addTag('Envelopes', 'Signing envelope management')
    .addTag('Signatures', 'Digital signature operations')
    .addTag('Templates', 'Template management')
    .addTag('Organizations', 'Organization management')
    .addTag('Teams', 'Team management')
    .addTag('Memberships', 'Team membership management')
    .addTag('Audit', 'Audit logs and compliance')
    .addTag('Billing', 'Billing and subscription management')
    .addTag('Webhooks', 'Webhook management')
    .addTag('Notifications', 'Notification management')
    .addTag('Tenant', 'Tenant configuration')
    .addTag('Storage', 'Storage operations')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document, {
    swaggerOptions: {
      persistAuthorization: true,
      displayRequestDuration: true,
    },
    customCss: '.swagger-ui .topbar { display: none }',
  });

  // Generate OpenAPI JSON file
  const fs = require('fs');
  const path = require('path');
  const docsPath = path.join(process.cwd(), 'dist', 'docs');
  if (!fs.existsSync(docsPath)) {
    fs.mkdirSync(docsPath, { recursive: true });
  }
  fs.writeFileSync(path.join(docsPath, 'openapi.json'), JSON.stringify(document, null, 2));
  console.log('📄 OpenAPI documentation generated at docs/openapi.json');

  const port = configService.get('PORT') || 3001;
  await app.listen(port);
  console.log(`🚀 Application is running on: http://localhost:${port}/api`);
  console.log(`📚 Swagger UI available at: http://localhost:${port}/api/docs`);
}

bootstrap();
