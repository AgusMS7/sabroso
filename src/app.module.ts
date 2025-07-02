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
        // Desactiva autoLoadEntities si vas a declarar manualmente entities
        synchronize: false,
        autoLoadEntities: false,
        entities: [
          __dirname + '/**/*.entity{.ts,.js}', // carga todas tus entidades
          // o bien:
          // ArticuloInsumo,
          // UnidadMedida,
        ],
        logging: true,
        logQueries: true,
      }),
    }),

    ServicesModule,
    ModulesModule,
  ],
})
export class AppModule {}
