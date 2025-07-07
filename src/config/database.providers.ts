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
      synchronize: false,
      logging: true,
      // Configuraciones de optimización para evitar deadlocks y timeouts
      extra: {
        // Configuración del pool de conexiones
        max: 20, // Máximo número de conexiones
        min: 5,  // Mínimo número de conexiones
        idleTimeoutMillis: 30000, // Tiempo de espera para conexiones inactivas
        connectionTimeoutMillis: 5000, // Timeout para establecer conexión
        // Configuraciones específicas de PostgreSQL
        statement_timeout: 30000, // 30 segundos para ejecutar statement
        query_timeout: 25000, // 25 segundos para ejecutar query
        lock_timeout: 15000, // 15 segundos para obtener locks
        idle_in_transaction_session_timeout: 60000, // 60 segundos para transacciones idle
      },
      // Configuración de transacciones
      isolationLevel: 'READ COMMITTED', // Nivel de aislamiento menos restrictivo
      // Pool de conexiones adicional
      poolSize: 15,
      acquireTimeout: 60000,
      timeout: 60000,
    }),
  }),
];

