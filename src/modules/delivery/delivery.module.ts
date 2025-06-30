import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DeliveryController } from './delivery.controller';
import { DeliveryService } from './delivery.service';
import { Delivery } from '../../domain/entities/delivery.entity';
import { User } from '../../domain/entities/user.entity';
import { Pedido } from '../../domain/entities/pedido.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Delivery, User, Pedido]),
  ],
  controllers: [DeliveryController],
  providers: [DeliveryService],
  exports: [DeliveryService],
})
export class DeliveryModule {} 