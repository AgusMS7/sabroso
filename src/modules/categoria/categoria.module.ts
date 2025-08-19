import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Categoria } from 'src/domain/entities/categoria.entity';
import { Sucursal } from 'src/domain/entities/sucursal.entity';
import { CategoriaController } from './categoria.controller';
import { CategoriaService } from './categoria.service';
import { ServicesModule } from 'src/common/services/services.module';
import { SucursalGuard } from 'src/common/guards/sucursal.guard';

@Module({
  imports: [
    TypeOrmModule.forFeature([Categoria, Sucursal]),
    ServicesModule,
  ],
  controllers: [CategoriaController],
  providers: [CategoriaService, SucursalGuard],
  exports: [CategoriaService],
})
export class CategoriaModule {}
