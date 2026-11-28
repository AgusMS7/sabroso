import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  ParseUUIDPipe,
  NotFoundException,
  Query,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiQuery,
} from '@nestjs/swagger';
import { DetalleFactura } from 'src/domain/entities/detalle-factura.entity';
import {
  CreateDetalleFacturaDto,
  UpdateDetalleFacturaDto,
} from 'src/domain/dtos/detalle-factura/detalle-factura.dto';
import { DetalleFacturaService } from './detalle-factura.service';
import { BaseController } from 'src/common/bases/base.controller';
import { SerializerDetalleFacturaDto } from 'src/domain/dtos/detalle-factura/serializer-detalle-factura.dto';

@ApiTags('Detalle Factura')
@Controller('detalle-factura')
export class DetalleFacturaController extends BaseController<
  DetalleFactura,
  CreateDetalleFacturaDto,
  UpdateDetalleFacturaDto
> {
  constructor(protected readonly service: DetalleFacturaService) {
    super(service);
  }

  @Post('crear')
  @ApiOperation({ summary: 'Crear un nuevo detalle de factura' })
  @ApiResponse({
    status: 201,
    description: 'Detalle de factura creado correctamente',
    type: SerializerDetalleFacturaDto,
  })
  async createDetalle(
    @Body() dto: CreateDetalleFacturaDto,
  ): Promise<SerializerDetalleFacturaDto> {
    return this.service.createDetalle(dto);
  }

  @Get('by-factura/:id')
  @ApiOperation({
    summary: 'Obtener todos los detalles de una factura específica',
  })
  @ApiParam({ name: 'id', description: 'ID de la factura' })
  @ApiResponse({
    status: 200,
    description: 'Detalles encontrados',
    type: [SerializerDetalleFacturaDto],
  })
  async getByFactura(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<SerializerDetalleFacturaDto[]> {
    return this.service.getDetallesByFacturaId(id);
  }
}
