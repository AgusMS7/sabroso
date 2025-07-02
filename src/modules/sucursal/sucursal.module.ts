import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Sucursal } from 'src/domain/entities/sucursal.entity';
import { DomicilioSucursal } from 'src/domain/entities/domicilio-sucursal.entity';
import { SucursalController } from './sucursal.controller';
import { SucursalService } from './sucursal.service';
import { EmpresaModule } from '../empresa/empresa.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Sucursal, DomicilioSucursal]),
    EmpresaModule,
  ],
  controllers: [SucursalController],
  providers: [SucursalService],
  exports: [SucursalService],
})
export class SucursalModule {}
