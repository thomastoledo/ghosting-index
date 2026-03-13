import { Global, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { envSchema } from '@ghosting-index/shared/validation';
import { AppConfigService } from './app-config.service';
import { CoreModuleValidationError } from './module-validation.error';
import { CryptoService } from './crypto.service';
import { ErrorTrackerService } from './error-tracker.service';
import { GlobalExceptionFilter } from './global-exception.filter';
import { HealthController } from './health.controller';
import { MailService } from './mail.service';
import { PrismaService } from './prisma.service';
import { EvidenceStorageService, RedactionService, VirusScanService } from './storage.service';
import { StructuredLoggerService } from './structured-logger.service';

@Global()
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      validate: (environment) => {
        const parsed = envSchema.safeParse(environment);

        if (!parsed.success) {
          throw new CoreModuleValidationError(parsed.error.flatten());
        }

        return parsed.data;
      },
    }),
    ThrottlerModule.forRoot([
      {
        ttl: 60_000,
        limit: 120,
      },
    ]),
  ],
  controllers: [HealthController],
  providers: [
    AppConfigService,
    PrismaService,
    CryptoService,
    StructuredLoggerService,
    MailService,
    EvidenceStorageService,
    VirusScanService,
    RedactionService,
    ErrorTrackerService,
    GlobalExceptionFilter,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
  exports: [
    AppConfigService,
    PrismaService,
    CryptoService,
    StructuredLoggerService,
    MailService,
    EvidenceStorageService,
    VirusScanService,
    RedactionService,
    ErrorTrackerService,
    GlobalExceptionFilter,
  ],
})
export class CoreModule {}
