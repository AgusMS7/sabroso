import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UnidadMedida } from 'src/domain/entities/unidad-medida.entity';
import { ArticuloInsumo } from 'src/domain/entities/articulo-insumo.entity';
import { UnidadMedidaController } from './unidad-medida.controller';
import { UnidadMedidaService } from './unidad-medida.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([UnidadMedida, ArticuloInsumo])
  ],
  controllers: [UnidadMedidaController],
  providers: [UnidadMedidaService],
  exports: [UnidadMedidaService],
})
export class UnidadMedidaModule {}