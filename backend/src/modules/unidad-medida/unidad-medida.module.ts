import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UnidadMedida } from 'src/domain/entities/unidad-medida.entity';
import { ArticuloInsumo } from 'src/domain/entities/articulo-insumo.entity';
import { UnidadMedidaController } from './unidad-medida.controller';
import { UnidadMedidaService } from './unidad-medida.service';
import { DetalleArticuloManufacturado } from 'src/domain/entities/detalle-articulo-manufacturado.entity';
import { ArticuloManufacturado } from 'src/domain/entities/articulo-manufacturado.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      UnidadMedida,
      ArticuloInsumo,
      DetalleArticuloManufacturado,
      ArticuloManufacturado,
    ]),
  ],
  controllers: [UnidadMedidaController],
  providers: [UnidadMedidaService],
  exports: [UnidadMedidaService],
})
export class UnidadMedidaModule {}
