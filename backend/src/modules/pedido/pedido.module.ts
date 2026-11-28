import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Pedido } from 'src/domain/entities/pedido.entity';
import { DetallePedido } from 'src/domain/entities/detalle-pedido.entity';
import { DetalleArticuloManufacturado } from 'src/domain/entities/detalle-articulo-manufacturado.entity';
import { PedidoController } from './pedido.controller';
import { PedidoService } from './pedido.service';
import { ClienteModule } from '../cliente/cliente.module';
import { DomicilioModule } from '../domicilio/domicilio.module';
import { ArticuloManufacturadoModule } from '../articulo-manufacturado/articulo-manufacturado.module';
import { ArticuloInsumoModule } from '../articulo-insumo/articulo-insumo.module';
import { FacturaModule } from '../factura/factura.module';
import { DetallePedidoModule } from '../detalle-pedido/detalle-pedido.module';
import { MercadoPagoModule } from '../mercadopago/mercadopago.module';
import { SucursalGuard } from 'src/common/guards/sucursal.guard';
import { Sucursal } from 'src/domain/entities/sucursal.entity';
import { SucursalModule } from '../sucursal/sucursal.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Pedido,
      DetallePedido,
      DetalleArticuloManufacturado,
      Sucursal,
    ]),
    ClienteModule,
    DomicilioModule,
    ArticuloManufacturadoModule,
    ArticuloInsumoModule,
    FacturaModule,
    DetallePedidoModule,
    forwardRef(() => MercadoPagoModule),
    forwardRef(() => SucursalModule),
  ],
  controllers: [PedidoController],
  providers: [PedidoService, SucursalGuard],
  exports: [PedidoService],
})
export class PedidoModule {}
