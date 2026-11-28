import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Articulo } from 'src/domain/entities/articulo.entity';
import {
  CreateArticuloDto,
  UpdateArticuloDto,
} from 'src/domain/dtos/articulo/articulo.dto';
import { BaseService } from 'src/common/bases/base.service';

@Injectable()
export class ArticuloService extends BaseService<
  Articulo,
  CreateArticuloDto,
  UpdateArticuloDto
> {
  constructor(
    @InjectRepository(Articulo)
    private readonly articuloRepository: Repository<Articulo>,
  ) {
    super(articuloRepository); // Llama al constructor del servicio base
  }
}
