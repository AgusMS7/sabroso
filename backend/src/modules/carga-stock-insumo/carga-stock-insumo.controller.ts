import {
  Controller,
  Post,
  Body,
  Get,
  Param,
  ParseUUIDPipe,
  UseGuards,
  UseInterceptors,
  ClassSerializerInterceptor,
} from '@nestjs/common';
import { CargaStockInsumoService } from './carga-stock-insumo.service';
import { CreateCargaStockInsumoDto } from 'src/domain/dtos/carga-stock-insumo/carga-stock-insumo.dto';
import { CargaStockInsumoSerializerDto } from 'src/domain/dtos/carga-stock-insumo/carga-stock-insumo-serializer.dto';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { CargaStockInsumo } from 'src/domain/entities/carga-stock-insumo.entity';
import { plainToClass } from 'class-transformer';
import { PaginatedResponseDto } from 'src/common/dtos/paginated-response.dto';

@ApiTags('Carga de Stock de Insumos')
@Controller('carga-stock-insumo')
@UseInterceptors(ClassSerializerInterceptor)
export class CargaStockInsumoController {
  constructor(
    private readonly cargaStockInsumoService: CargaStockInsumoService,
  ) {}

  @Post()
  @ApiOperation({
    summary:
      'Registra una nueva carga de stock para un artículo insumo y actualiza el insumo.',
  })
  @ApiResponse({
    status: 201,
    description: 'Carga de stock registrada exitosamente.',
    type: CargaStockInsumoSerializerDto,
  })
  @ApiResponse({ status: 400, description: 'Datos inválidos.' })
  @ApiResponse({ status: 404, description: 'Artículo insumo no encontrado.' })
  async create(
    @Body() createCargaStockInsumoDto: CreateCargaStockInsumoDto,
  ): Promise<CargaStockInsumoSerializerDto> {
    const cargaStockEntity = await this.cargaStockInsumoService.create(
      createCargaStockInsumoDto,
    );
    return plainToClass(CargaStockInsumoSerializerDto, cargaStockEntity, {
      excludeExtraneousValues: true,
    });
  }

  @Get()
  @ApiOperation({
    summary: 'Obtiene un listado de todas las cargas de stock de insumos.',
  })
  @ApiResponse({
    status: 200,
    description: 'Listado de cargas de stock.',
    type: PaginatedResponseDto,
  })
  async findAll(): Promise<
    PaginatedResponseDto<CargaStockInsumoSerializerDto>
  > {
    const result = await this.cargaStockInsumoService.findAll({});
    return {
      data: plainToClass(CargaStockInsumoSerializerDto, result.data, {
        excludeExtraneousValues: true,
      }),
      meta: {
        ...result.meta,
        itemCount: result.data.length,
      },
    };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtiene una carga de stock de insumo por su ID.' })
  @ApiResponse({
    status: 200,
    description: 'Detalle de la carga de stock.',
    type: CargaStockInsumoSerializerDto,
  })
  @ApiResponse({ status: 404, description: 'Carga de stock no encontrada.' })
  async findOne(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<CargaStockInsumoSerializerDto> {
    const cargaStockEntity = await this.cargaStockInsumoService.findOne(id);
    return plainToClass(CargaStockInsumoSerializerDto, cargaStockEntity, {
      excludeExtraneousValues: true,
    });
  }

  // No se incluye PUT o DELETE ya que las cargas de stock son registros históricos.
  // Si se cometió un error, se debería registrar un ajuste (otra carga con cantidad negativa o una nueva entidad de ajuste).
}
