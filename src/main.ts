import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { envConfig } from './config/envs';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.enableCors({
    origin: '*',
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS', 'HEAD'],
    allowedHeaders: ['Authorization', 'Content-Type', 'auth0Id'],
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

  const port = envConfig.PORT || 3000;
  await app.listen(port);
}
bootstrap();
