import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { AUTH_COOKIE_NAMES, API_PREFIX } from '@ghosting-index/shared/constants';
import {
  AppConfigService,
  GlobalExceptionFilter,
  PrismaService,
  StructuredLoggerService,
} from '@ghosting-index/server/core';
import { AppModule } from './app/app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    bufferLogs: true,
  });
  const logger = app.get(StructuredLoggerService);
  const appConfig = app.get(AppConfigService);
  const prisma = app.get(PrismaService);

  app.useLogger(logger);
  app.use(cookieParser());
  app.use(helmet());
  app.enableCors({
    origin: appConfig.webBaseUrl,
    credentials: true,
  });
  app.setGlobalPrefix(API_PREFIX);
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
      validationError: {
        target: false,
      },
    }),
  );
  app.useGlobalFilters(app.get(GlobalExceptionFilter));
  await prisma.enableShutdownHooks(app);

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Ghosting Index API')
    .setDescription(
      'REST API for moderated, aggregated recruitment process quality statistics.',
    )
    .setVersion('1.0.0')
    .addCookieAuth(AUTH_COOKIE_NAMES.accessToken)
    .addSecurity('csrf', {
      type: 'apiKey',
      in: 'header',
      name: 'x-csrf-token',
    })
    .build();
  const swaggerDocument = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup(`${API_PREFIX}/docs`, app, swaggerDocument);

  await app.listen(appConfig.port);
  logger.log(
    {
      event: 'api.started',
      port: appConfig.port,
      prefix: API_PREFIX,
    },
    'Bootstrap',
  );
}

bootstrap();
