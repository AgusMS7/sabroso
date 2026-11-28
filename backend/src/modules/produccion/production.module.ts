import { Module, forwardRef } from '@nestjs/common';
import { ProductionController } from './production.controller';
import { ArticuloManufacturadoModule } from '../articulo-manufacturado/articulo-manufacturado.module';
import { PromocionModule } from '../promocion/promocion.module';
import { ArticuloInsumoModule } from '../articulo-insumo/articulo-insumo.module';

@Module({
  imports: [
    forwardRef(() => ArticuloManufacturadoModule),
    forwardRef(() => PromocionModule),
    forwardRef(() => ArticuloInsumoModule),
  ],
  controllers: [ProductionController],
})
export class ProductionModule {}
