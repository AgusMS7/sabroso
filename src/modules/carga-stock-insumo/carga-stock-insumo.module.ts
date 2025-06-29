import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CargaStockInsumoService } from './carga-stock-insumo.service';
import { CargaStockInsumoController } from './carga-stock-insumo.controller';
import { CargaStockInsumo } from 'src/domain/entities/carga-stock-insumo.entity';
import { ArticuloInsumo } from 'src/domain/entities/articulo-insumo.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([CargaStockInsumo, ArticuloInsumo]),
  ],
  controllers: [CargaStockInsumoController],
  providers: [CargaStockInsumoService],
})
export class CargaStockInsumoModule {} 