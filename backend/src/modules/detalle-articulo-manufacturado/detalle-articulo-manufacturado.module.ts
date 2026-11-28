import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DetalleArticuloManufacturado } from 'src/domain/entities/detalle-articulo-manufacturado.entity';
import { DetalleArticuloManufacturadoController } from './detalle-articulo-manufacturado.controller';
import { DetalleArticuloManufacturadoService } from './detalle-articulo-manufacturado.service';
import { ArticuloInsumo } from 'src/domain/entities/articulo-insumo.entity';
import { ArticuloManufacturado } from 'src/domain/entities/articulo-manufacturado.entity';
import { UnidadMedida } from 'src/domain/entities/unidad-medida.entity';
import { ArticuloInsumoModule } from '../articulo-insumo/articulo-insumo.module';
import { ArticuloManufacturadoModule } from '../articulo-manufacturado/articulo-manufacturado.module';
import { UnidadMedidaModule } from '../unidad-medida/unidad-medida.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      DetalleArticuloManufacturado,
      ArticuloInsumo,
      ArticuloManufacturado,
      UnidadMedida,
    ]),
    forwardRef(() => ArticuloInsumoModule),
    forwardRef(() => ArticuloManufacturadoModule),
    forwardRef(() => UnidadMedidaModule),
  ],
  controllers: [DetalleArticuloManufacturadoController],
  providers: [DetalleArticuloManufacturadoService],
  exports: [DetalleArticuloManufacturadoService],
})
export class DetalleArticuloManufacturadoModule {}
