import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PassportModule } from '@nestjs/passport';
import { DeliveryController } from './delivery.controller';
import { DeliveryService } from './delivery.service';
import { Delivery } from '../../domain/entities/delivery.entity';
import { User } from '../../domain/entities/user.entity';
import { Pedido } from '../../domain/entities/pedido.entity';
import { JwtAuthModule } from '../auth/jwt-auth.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Delivery, User, Pedido]),
    PassportModule,
    JwtAuthModule,
  ],
  controllers: [DeliveryController],
  providers: [DeliveryService],
  exports: [DeliveryService],
})
export class DeliveryModule {}
