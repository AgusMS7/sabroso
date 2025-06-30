import { Module, forwardRef } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { MercadoPagoController } from './mercadopago.controller';
import { MercadoPagoService } from './mercadopago.service';
import { PedidoModule } from '../pedido/pedido.module';

@Module({
  imports: [
    ConfigModule,
    forwardRef(() => PedidoModule), // Usar forwardRef para evitar dependencias circulares
  ],
  controllers: [MercadoPagoController],
  providers: [MercadoPagoService],
  exports: [MercadoPagoService],
})
export class MercadoPagoModule {} 