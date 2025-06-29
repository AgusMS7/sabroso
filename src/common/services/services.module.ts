import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LoggerService } from './logger.service';
import { ImagenService } from './imagen.service';
import { SeedingService } from './seeding.service';
import { Empresa } from '../../domain/entities/empresa.entity';

@Global()
@Module({
  imports: [TypeOrmModule.forFeature([Empresa])],
  providers: [LoggerService, ImagenService, SeedingService],
  exports: [LoggerService, ImagenService, SeedingService],
})
export class ServicesModule {}
