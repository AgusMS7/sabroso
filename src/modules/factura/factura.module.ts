import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Factura } from 'src/domain/entities/factura.entity';
import { DetalleFactura } from 'src/domain/entities/detalle-factura.entity';
import { DetallePedido } from 'src/domain/entities/detalle-pedido.entity';
import { Pedido } from 'src/domain/entities/pedido.entity';
import { FacturaController } from './factura.controller';
import { FacturaService } from './factura.service';
import { DetalleFacturaService } from '../detalle-factura/detalle-factura.service';
import { DetalleFacturaModule } from '../detalle-factura/detalle-factura.module';
import { PedidoModule } from '../pedido/pedido.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Factura,
      DetalleFactura,
      DetallePedido,
      Pedido
    ]),
    forwardRef(() => DetalleFacturaModule),
    forwardRef(() => PedidoModule)
  ],
  controllers: [FacturaController],
  providers: [FacturaService],
  exports: [FacturaService]
})
export class FacturaModule {}