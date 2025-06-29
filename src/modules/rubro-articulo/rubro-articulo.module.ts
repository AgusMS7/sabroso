import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RubroArticulo } from 'src/domain/entities/rubro-articulo.entity';
import { RubroArticuloController } from './rubro-articulo.controller';
import { RubroArticuloService } from './rubro-articulo.service';
import { ArticuloManufacturadoModule } from '../articulo-manufacturado/articulo-manufacturado.module';
import { ArticuloInsumoModule } from '../articulo-insumo/articulo-insumo.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([RubroArticulo]),
    ArticuloManufacturadoModule,
    forwardRef(() => ArticuloInsumoModule)
  ],
  controllers: [RubroArticuloController],
  providers: [RubroArticuloService],
  exports: [RubroArticuloService],
})
export class RubroArticuloModule {}