import { Module, MiddlewareConsumer, NestModule } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { PrismaModule } from '@modules/prisma';
import { AuthModule } from '@modules/auth';
import { UsersModule } from '@modules/users';
import { OrganizationsModule } from '@modules/organizations';
import { DocumentsModule } from '@modules/documents';
import { EnvelopesModule } from '@modules/envelopes';
import { SignaturesModule } from '@modules/signatures';
import { SigningRequestsModule } from '@modules/signing-requests';
import { AuditModule } from '@modules/audit';
import { StorageModule } from '@modules/storage';
import { NotificationsModule } from '@modules/notifications';
import { BillingModule } from '@modules/billing';
import { WebhooksModule } from '@modules/webhooks';
import { TemplatesModule } from '@modules/templates';
import { TenantModule } from '@modules/tenant';
import { MembershipsModule } from '@modules/memberships';
import { EventModule } from '@common/events/events.module';
import { AllExceptionsFilter } from '@common/filters/all-exceptions.filter';
import { RolesGuard } from '@common/guards/roles.guard';
import { RequestLoggingMiddleware } from '@common/middleware/request-logging.middleware';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    PrismaModule,
    AuthModule,
    UsersModule,
    OrganizationsModule,
    DocumentsModule,
    EnvelopesModule,
    SignaturesModule,
    SigningRequestsModule,
    AuditModule,
    StorageModule,
    NotificationsModule,
    BillingModule,
    WebhooksModule,
    TemplatesModule,
    TenantModule,
    MembershipsModule,
    EventModule,
  ],
  controllers: [],
  providers: [
    {
      provide: APP_FILTER,
      useClass: AllExceptionsFilter,
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(RequestLoggingMiddleware).forRoutes('*');
  }
}
