import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RubroArticulo } from 'src/domain/entities/rubro-articulo.entity';
import { Sucursal } from 'src/domain/entities/sucursal.entity';
import { DomicilioSucursal } from 'src/domain/entities/domicilio-sucursal.entity';
import { RubroArticuloController } from './rubro-articulo.controller';
import { RubroArticuloService } from './rubro-articulo.service';
import { ArticuloManufacturadoModule } from '../articulo-manufacturado/articulo-manufacturado.module';
import { ArticuloInsumoModule } from '../articulo-insumo/articulo-insumo.module';
import { SucursalGuard } from 'src/common/guards/sucursal.guard';
import { SucursalService } from '../sucursal/sucursal.service';
import { DetalleArticuloManufacturado } from 'src/domain/entities/detalle-articulo-manufacturado.entity';
import { ArticuloManufacturado } from 'src/domain/entities/articulo-manufacturado.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      RubroArticulo,
      Sucursal,
      DomicilioSucursal,
      DetalleArticuloManufacturado,
      ArticuloManufacturado,
    ]),
    ArticuloManufacturadoModule,
    forwardRef(() => ArticuloInsumoModule),
  ],
  controllers: [RubroArticuloController],
  providers: [RubroArticuloService, SucursalGuard, SucursalService],
  exports: [RubroArticuloService],
})
export class RubroArticuloModule {}
