import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DetalleFactura } from 'src/domain/entities/detalle-factura.entity';
import { DetalleFacturaController } from './detalle-factura.controller';
import { DetalleFacturaService } from './detalle-factura.service';
import { Factura } from 'src/domain/entities/factura.entity';
import { ArticuloInsumo } from 'src/domain/entities/articulo-insumo.entity';
import { ArticuloManufacturado } from 'src/domain/entities/articulo-manufacturado.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      DetalleFactura,
      Factura,
      ArticuloInsumo,
      ArticuloManufacturado,
    ]),
  ],
  controllers: [DetalleFacturaController],
  providers: [DetalleFacturaService],
  exports: [DetalleFacturaService],
})
export class DetalleFacturaModule {}
