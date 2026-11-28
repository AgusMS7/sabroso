import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Articulo } from 'src/domain/entities/articulo.entity';
import { Categoria } from 'src/domain/entities/categoria.entity';
import { ArticuloController } from './articulo.controller';
import { ArticuloService } from './articulo.service';

@Module({
  imports: [TypeOrmModule.forFeature([Articulo, Categoria])],
  controllers: [ArticuloController],
  providers: [ArticuloService],
  exports: [ArticuloService],
})
export class ArticuloModule {}
