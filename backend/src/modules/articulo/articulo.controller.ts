import { Controller } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { BaseController } from 'src/common/bases/base.controller';
import { Articulo } from 'src/domain/entities/articulo.entity';
import {
  CreateArticuloDto,
  UpdateArticuloDto,
} from 'src/domain/dtos/articulo/articulo.dto';
import { ArticuloService } from './articulo.service';

@ApiTags('Articulo')
@Controller('articulo')
export class ArticuloController extends BaseController<
  Articulo,
  CreateArticuloDto,
  UpdateArticuloDto
> {
  constructor(protected readonly service: ArticuloService) {
    super(service);
  }
}
