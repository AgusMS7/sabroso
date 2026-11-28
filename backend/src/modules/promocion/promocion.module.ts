import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Promocion } from 'src/domain/entities/promocion.entity';
import { PromocionDetalle } from 'src/domain/entities/promocion-detalle.entity';
import { Sucursal } from 'src/domain/entities/sucursal.entity';
import { ArticuloManufacturado } from 'src/domain/entities/articulo-manufacturado.entity';
import { PromocionController } from './promocion.controller';
import { PromocionService } from './promocion.service';
import { SucursalModule } from '../sucursal/sucursal.module';
import { ArticuloManufacturadoModule } from '../articulo-manufacturado/articulo-manufacturado.module';
import { ImagenService } from 'src/common/services/imagen.service';
import { ArticuloInsumo } from 'src/domain/entities/articulo-insumo.entity';
import { ArticuloInsumoModule } from '../articulo-insumo/articulo-insumo.module';
import { SucursalGuard } from 'src/common/guards/sucursal.guard';
import { DetalleArticuloManufacturado } from 'src/domain/entities/detalle-articulo-manufacturado.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Promocion,
      PromocionDetalle,
      Sucursal,
      ArticuloManufacturado,
      ArticuloInsumo,
      DetalleArticuloManufacturado,
    ]),
    forwardRef(() => SucursalModule),
    forwardRef(() => ArticuloManufacturadoModule),
    forwardRef(() => ArticuloInsumoModule),
  ],
  controllers: [PromocionController],
  providers: [PromocionService, ImagenService, SucursalGuard],
  exports: [PromocionService],
})
export class PromocionModule {}
