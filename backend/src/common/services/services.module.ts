import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LoggerService } from './logger.service';
import { ImagenService } from './imagen.service';
import { SeedingService } from './seeding.service';
import { PdfService } from './pdf.service';
import { SimplePdfService } from './simple-pdf.service';
import { ReliablePdfService } from './reliable-pdf.service';
import { Empresa } from '../../domain/entities/empresa.entity';
import { Sucursal } from '../../domain/entities/sucursal.entity';
import { DomicilioSucursal } from '../../domain/entities/domicilio-sucursal.entity';

@Global()
@Module({
  imports: [TypeOrmModule.forFeature([Empresa, Sucursal, DomicilioSucursal])],
  providers: [
    LoggerService,
    ImagenService,
    SeedingService,
    PdfService,
    SimplePdfService,
    ReliablePdfService,
  ],
  exports: [
    LoggerService,
    ImagenService,
    SeedingService,
    PdfService,
    SimplePdfService,
    ReliablePdfService,
  ],
})
export class ServicesModule {}
