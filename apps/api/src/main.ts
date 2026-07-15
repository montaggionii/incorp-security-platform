import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { NestFactory } from '@nestjs/core';
import { RequestMethod, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestExpressApplication } from '@nestjs/platform-express';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { Request, Response } from 'express';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const config = app.get(ConfigService);
  const prefix = config.get<string>('API_PREFIX', 'api');
  const isProduction = config.get<string>('NODE_ENV') === 'production';
  const frontendUrls = config
    .get<string>('FRONTEND_URL', 'http://localhost:5173,http://localhost:8080')
    .split(',')
    .map((url) => url.trim())
    .filter(Boolean);

  app.setGlobalPrefix(prefix, { exclude: [{ path: 'health', method: RequestMethod.GET }] });
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: isProduction ? undefined : false
    })
  );
  app.use(cookieParser());
  app.enableCors({
    origin: (origin, callback) => {
      if (!origin || frontendUrls.includes(origin)) return callback(null, true);
      return callback(null, false);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS']
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true
    })
  );

  const swaggerConfig = new DocumentBuilder()
    .setTitle('INCORP Security Management Platform API')
    .setDescription('API de capacitacion para INCORP: monitoreo de accesos, usuarios, alertas e incidentes.')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup(`${prefix}/docs`, app, document);

  const webDistPath = join(process.cwd(), 'apps/web/dist');
  const indexPath = join(webDistPath, 'index.html');
  if (isProduction && existsSync(indexPath)) {
    app.useStaticAssets(webDistPath, {
      index: false,
      maxAge: '1y'
    });
    const server = app.getHttpAdapter().getInstance();
    server.get(/^\/(?!api(?:\/|$)|health(?:\/|$)).*/, (_request: Request, response: Response) => {
      response.sendFile(indexPath);
    });
  }

  await app.listen(config.get<number>('PORT', 4000), '0.0.0.0');
}

void bootstrap();
