import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DetallePedido } from 'src/domain/entities/detalle-pedido.entity';
import { DetallePedidoController } from './detalle-pedido.controller';
import { DetallePedidoService } from './detalle-pedido.service';
import { Pedido } from 'src/domain/entities/pedido.entity';
import { ArticuloInsumo } from 'src/domain/entities/articulo-insumo.entity';
import { ArticuloManufacturado } from 'src/domain/entities/articulo-manufacturado.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      DetallePedido,
      Pedido,
      ArticuloInsumo,
      ArticuloManufacturado,
    ]),
  ],
  controllers: [DetallePedidoController],
  providers: [DetallePedidoService],
  exports: [DetallePedidoService],
})
export class DetallePedidoModule {}
