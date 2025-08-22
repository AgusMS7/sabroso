// src/app.module.ts
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { ModulesModule } from './modules/modules.module';
import { ServicesModule } from './common/services/services.module';
import { envConfig } from './config/envs';

@Module({
  imports: [
    ConfigModule.forRoot(),

    TypeOrmModule.forRootAsync({
      useFactory: async () => ({
        type: 'postgres',
        host: envConfig.HOST,
        port: envConfig.DB_PORT,
        username: envConfig.DB_USERNAME,
        password: envConfig.DB_PASSWORD,
        database: envConfig.DB_NAME,
        synchronize: true, // Crear tablas automáticamente
        autoLoadEntities: true,
        entities: [
          __dirname + '/**/*.entity{.ts,.js}', // carga todas tus entidades
        ],
        logging: true,
        dropSchema: false,
      }),
    }),

    ServicesModule,
    ModulesModule,
  ],
})
export class AppModule {}
