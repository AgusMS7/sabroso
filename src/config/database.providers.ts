import { DataSource } from 'typeorm';
import { envConfig } from './envs';
import { join } from 'path';
import { TypeOrmModule } from '@nestjs/typeorm';

export const AppDataSource = new DataSource({
  type: 'postgres',
  host: 'localhost',
  port: 5432,
  username: 'postgres',
  password: 'lean',
  database: 'sabroso_db',
  synchronize: false,
  logging: true,
  entities: [join(__dirname, '..', 'domain', 'entities', '**', '*.entity.{ts,js}')],
  migrations: [join(__dirname, '..', 'migrations', '**', '*.{ts,js}')],
  subscribers: [],
});

export const databaseProviders = [
  TypeOrmModule.forRootAsync({
    useFactory: () => ({
      type: 'postgres',
      host: envConfig.HOST,
      port: envConfig.DB_PORT,
      username: envConfig.DB_USERNAME,
      password: envConfig.DB_PASSWORD,
      database: envConfig.DB_NAME,
      autoLoadEntities: true,
      synchronize: false, // Usar migraciones en lugar de sincronización automática
      logging: true,
      dropSchema: false,
    }),
  }),
];
