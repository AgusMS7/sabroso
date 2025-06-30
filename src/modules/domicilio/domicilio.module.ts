import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Domicilio } from 'src/domain/entities/domicilio.entity';
import { DomicilioController } from './domicilio.controller';
import { DomicilioService } from './domicilio.service';
import { ClienteModule } from '../cliente/cliente.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Domicilio]),
    ClienteModule
  ],
  controllers: [DomicilioController],
  providers: [DomicilioService],
  exports: [DomicilioService],
})
export class DomicilioModule {}