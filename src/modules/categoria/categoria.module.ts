import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Categoria } from 'src/domain/entities/categoria.entity';
import { CategoriaController } from './categoria.controller';
import { CategoriaService } from './categoria.service';
import { ServicesModule } from 'src/common/services/services.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Categoria]),
    ServicesModule,
  ],
  controllers: [CategoriaController],
  providers: [CategoriaService],
  exports: [CategoriaService],
})
export class CategoriaModule {}
