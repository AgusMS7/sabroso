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
import { SucursalGuard } from 'src/common/guards/sucursal.guard';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Promocion,
      PromocionDetalle,
      Sucursal,
      ArticuloManufacturado
    ]),
    forwardRef(() => SucursalModule),
    forwardRef(() => ArticuloManufacturadoModule)
  ],
  controllers: [PromocionController],
  providers: [PromocionService, ImagenService, SucursalGuard],
  exports: [PromocionService],
})
export class PromocionModule {}
