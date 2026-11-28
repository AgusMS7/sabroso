import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Cliente } from 'src/domain/entities/cliente.entity';
import { User } from 'src/domain/entities/user.entity';
import { ClienteController } from './cliente.controller';
import { ClienteService } from './cliente.service';
import { Pedido } from 'src/domain/entities/pedido.entity';
import { Domicilio } from 'src/domain/entities/domicilio.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Cliente, User, Pedido, Domicilio])],
  controllers: [ClienteController],
  providers: [ClienteService],
  exports: [ClienteService],
})
export class ClienteModule {}
