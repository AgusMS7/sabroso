import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Delete,
  ParseUUIDPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam } from '@nestjs/swagger';
import { DetalleArticuloManufacturado } from 'src/domain/entities/detalle-articulo-manufacturado.entity';
import {
  CreateDetalleArticuloManufacturadoDto,
  UpdateDetalleArticuloManufacturadoDto,
} from 'src/domain/dtos/detalle-articulo-manufacturado/detalle-articulo-manufacturado.dto';
import {
  DetalleArticuloManufacturadoService,
  DetalleArticuloManufacturadoSimpleDto,
} from './detalle-articulo-manufacturado.service';
import { BaseController } from 'src/common/bases/base.controller';
import { SerializerDetalleArticuloManufacturadoDto } from 'src/domain/dtos/detalle-articulo-manufacturado/serializer-detalle-articulo-manufacturado.dto';

@ApiTags('Detalle Artículo Manufacturado')
@Controller('detalles-articulos-manufacturados')
export class DetalleArticuloManufacturadoController extends BaseController<
  DetalleArticuloManufacturado,
  CreateDetalleArticuloManufacturadoDto,
  UpdateDetalleArticuloManufacturadoDto
> {
  constructor(protected readonly service: DetalleArticuloManufacturadoService) {
    super(service);
  }

  @Post('simple')
  @ApiOperation({
    summary: 'Crear un detalle de artículo manufacturado simplificado',
  })
  @ApiResponse({
    status: 201,
    description: 'Detalle creado correctamente',
    type: SerializerDetalleArticuloManufacturadoDto,
  })
  async createSimple(
    @Body() dto: DetalleArticuloManufacturadoSimpleDto,
  ): Promise<SerializerDetalleArticuloManufacturadoDto> {
    return this.service.saveSimple(dto);
  }

  @Get('by-articulo-manufacturado/:id')
  @ApiOperation({
    summary: 'Obtener todos los detalles por ID del artículo manufacturado',
  })
  @ApiParam({ name: 'id', description: 'ID del artículo manufacturado' })
  @ApiResponse({
    status: 200,
    description: 'Detalles encontrados',
    type: [SerializerDetalleArticuloManufacturadoDto],
  })
  async getByArticuloManufacturado(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.getByIdArticuloManufacturado(id);
  }

  @Delete('hard/:id')
  @ApiOperation({ summary: 'Eliminar permanentemente un detalle' })
  @ApiParam({ name: 'id', description: 'ID del detalle a eliminar' })
  @ApiResponse({ status: 200, description: 'Detalle eliminado correctamente' })
  async hardDelete(@Param('id', ParseUUIDPipe) id: string): Promise<boolean> {
    return this.service.hardDelete(id);
  }

  @Delete('by-articulo-manufacturado/:id')
  @ApiOperation({
    summary: 'Eliminar todos los detalles de un artículo manufacturado',
  })
  @ApiParam({ name: 'id', description: 'ID del artículo manufacturado' })
  @ApiResponse({
    status: 200,
    description: 'Detalles eliminados correctamente',
  })
  async deleteAllByArticuloManufacturado(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    return this.service.hardDeleteAllByIdArticuloManufacturado(id);
  }
}
