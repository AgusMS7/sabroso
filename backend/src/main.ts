import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { envConfig } from './config/envs';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { ValidationPipe, Logger } from '@nestjs/common';

async function bootstrap() {
  const logger = new Logger('Bootstrap');

  const app = await NestFactory.create(AppModule);

  // Global validation pipe for automatic DTO validation (relaxed for debug)
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: false,
      forbidNonWhitelisted: false,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  app.enableCors({
    origin: '*',
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS', 'HEAD'],
    allowedHeaders: [
      'Authorization',
      'Content-Type',
      'auth0Id',
      'X-Sucursal-Id',
    ],
    exposedHeaders: ['X-Get-Header'],
    credentials: true,
    maxAge: 3600,
  });

  // Configuración de Swagger
  const config = new DocumentBuilder()
    .setTitle('API Sabroso')
    .setDescription('Documentación de la API de Sabroso')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  app.setGlobalPrefix('api');

  const port = process.env.PORT || 3000; // Ajustado para coincidir con VITE_API_SERVER_URL del front
  await app.listen(port);

  logger.log(
    `🚀 Application is running on: http://${envConfig.HOST}:${port}/api`,
  );
  logger.log(
    `📚 Swagger documentation: http://${envConfig.HOST}:${port}/api/docs`,
  );
}

bootstrap().catch((error) => {
  Logger.error('❌ Error starting the application:', error);
  process.exit(1);
});
