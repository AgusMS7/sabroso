import { DataSource } from 'typeorm';
import { envConfig } from './envs'; // ajustá el path según tu estructura
import { TypeOrmModule } from '@nestjs/typeorm';
TypeOrmModule.forRootAsync({
  useFactory: () => ({
    type: 'postgres',
    host: envConfig.HOST,
    port: envConfig.DB_PORT,
    username: envConfig.DB_USERNAME,
    password: envConfig.DB_PASSWORD,
    database: envConfig.DB_NAME,
    synchronize: true,
    
    autoLoadEntities: true, // aquí sí tiene efecto
  }),
})

