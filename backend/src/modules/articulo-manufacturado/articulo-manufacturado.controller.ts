import {
  Controller,
  Post,
  Body,
  Param,
  Put,
  Delete,
  Get,
  UploadedFile,
  UseInterceptors,
  Query,
  BadRequestException,
  UseGuards,
  Patch,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiTags,
  ApiConsumes,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiQuery,
  ApiBody,
  ApiHeader,
} from '@nestjs/swagger';
import {
  CreateArticuloManufacturadoDto,
  UpdateArticuloManufacturadoDto,
} from 'src/domain/dtos/articulo-manufacturado/articulo-manufacturado.dto';
import { ArticuloManufacturado } from 'src/domain/entities';
import {
  ArticuloManufacturadoService,
  ArticuloManufacturadoRankingDto,
  CapacidadProduccion,
} from './articulo-manufacturado.service';
import { SerializerArticuloManufacturadoDto } from 'src/domain/dtos/articulo-manufacturado/serializer-articulo-manufacturado.dto';
import { PaginationDto } from 'src/common/dtos/pagination-common.dto';
import { memoryStorage } from 'multer';
import { SucursalGuard } from 'src/common/guards/sucursal.guard';
import { SucursalId } from 'src/common/decorators/sucursal-id.decorator';

@ApiTags('Articulos Manufacturados')
@Controller('articulos-manufacturados')
@UseGuards(SucursalGuard)
@ApiHeader({
  name: 'X-Sucursal-Id',
  description: 'ID de la sucursal',
  required: true,
})
export class ArticuloManufacturadoController {
  constructor(protected readonly service: ArticuloManufacturadoService) {}

  @Get('paginated')
  @ApiOperation({
    summary:
      'Listado paginado de artículos manufacturados (con soporte soft delete)',
  })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({ name: 'includeDeleted', required: false, type: Boolean })
  @ApiQuery({ name: 'onlyDeleted', required: false, type: Boolean })
  async paginated(
    @SucursalId() sucursalId: string,
    @Query('page') page = 1,
    @Query('limit') limit = 10,
    @Query('search') search?: string,
    @Query('includeDeleted') includeDeleted?: string,
    @Query('onlyDeleted') onlyDeleted?: string,
  ) {
    return this.service.findAllPaginated(
      Number(page) || 1,
      Number(limit) || 10,
      search,
      includeDeleted === 'true',
      onlyDeleted === 'true',
      sucursalId,
    );
  }

  @Get(':id/dependencies')
  @ApiOperation({
    summary: 'Dependencias (promociones) de un artículo manufacturado',
  })
  async dependencies(@Param('id') id: string) {
    return this.service.getDependencies(id);
  }

  @Put(':id/restore')
  @ApiOperation({ summary: 'Restaurar artículo manufacturado (soft deleted)' })
  async restore(@Param('id') id: string) {
    return this.service.restore(id);
  }

  // Alias PATCH para compatibilidad con frontend existente
  @Patch(':id/restore')
  @ApiOperation({
    summary: 'Restaurar artículo manufacturado (soft deleted) [PATCH alias]',
  })
  async restorePatch(@Param('id') id: string) {
    return this.service.restore(id);
  }

  @Get('ranking')
  @ApiOperation({
    summary: 'Obtener ranking de productos más vendidos de la sucursal',
  })
  @ApiQuery({ name: 'desde', required: false, type: Date })
  @ApiQuery({ name: 'hasta', required: false, type: Date })
  async getRanking(
    @SucursalId() sucursalId: string,
    @Query('desde') desde?: Date,
    @Query('hasta') hasta?: Date,
  ): Promise<ArticuloManufacturadoRankingDto[]> {
    return this.service.rankingBySucursal(sucursalId, desde, hasta);
  }

  @Get('ranking/excel')
  @ApiOperation({
    summary: 'Descargar ranking de productos de la sucursal en formato Excel',
  })
  @ApiQuery({ name: 'desde', required: false, type: Date })
  @ApiQuery({ name: 'hasta', required: false, type: Date })
  async getRankingExcel(
    @SucursalId() sucursalId: string,
    @Query('desde') desde?: Date,
    @Query('hasta') hasta?: Date,
  ) {
    const ranking = await this.service.rankingBySucursal(
      sucursalId,
      desde,
      hasta,
    );

    // Crear Excel perfectamente estructurado en columnas y filas
    const fechaDesde = desde
      ? new Date(desde).toLocaleDateString('es-ES')
      : 'Inicio';
    const fechaHasta = hasta
      ? new Date(hasta).toLocaleDateString('es-ES')
      : 'Fin';
    const fechaGeneracion = new Date().toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    // Calcular totales para el resumen
    const totales = ranking.reduce(
      (acc, item) => ({
        cantidadTotal: acc.cantidadTotal + item.cantidadVendida,
        ventasTotal: acc.ventasTotal + item.ventaTotal,
        costosTotal: acc.costosTotal + item.costoTotal,
        utilidadTotal: acc.utilidadTotal + item.utilidadTotal,
      }),
      { cantidadTotal: 0, ventasTotal: 0, costosTotal: 0, utilidadTotal: 0 },
    );

    // Crear CSV estructurado con separador de columnas correcto para Excel en español
    const csvLines = [
      // SECCIÓN 1: ENCABEZADO DEL REPORTE (4 columnas)
      'REPORTE;RANKING DE PRODUCTOS;MÁS VENDIDOS;📊',
      ';;;',
      'INFORMACIÓN;VALOR;DETALLE;TIPO',
      'Período Consultado;Desde;Hasta;📅',
      `Fechas;${fechaDesde};${fechaHasta};`,
      `Fecha de Generación;${fechaGeneracion};;⏰`,
      `Total de Productos;${ranking.length};;📦`,
      `Sucursal;${sucursalId};;🏪`,
      ';;;',

      // SECCIÓN 2: RESUMEN EJECUTIVO (4 columnas)
      'RESUMEN EJECUTIVO;CANTIDAD;VALOR MONETARIO;PORCENTAJE',
      `Total Unidades Vendidas;${totales.cantidadTotal.toLocaleString('es-ES')};;📈`,
      `Total en Ventas;;"$${totales.ventasTotal.toLocaleString('es-ES', { minimumFractionDigits: 2 })}";💰`,
      `Total en Costos;;"$${totales.costosTotal.toLocaleString('es-ES', { minimumFractionDigits: 2 })}";💸`,
      `Utilidad Total;;"$${totales.utilidadTotal.toLocaleString('es-ES', { minimumFractionDigits: 2 })}";✅`,
      `Margen Promedio;;;${((totales.utilidadTotal / totales.ventasTotal) * 100).toFixed(1)}%`,
      ';;;',
      ';;;',

      // SECCIÓN 3: TABLA PRINCIPAL DEL RANKING (8 columnas)
      'RANKING;PRODUCTO;CANTIDAD VENDIDA;PRECIO UNITARIO;TOTAL VENTAS;TOTAL COSTOS;UTILIDAD NETA;MARGEN %',
      // Datos del ranking en formato tabular
      ...ranking.map((item, index) => {
        const margen =
          item.ventaTotal > 0
            ? (item.utilidadTotal / item.ventaTotal) * 100
            : 0;
        const posicion = index + 1;
        const emoji =
          posicion === 1
            ? '🥇 1°'
            : posicion === 2
              ? '🥈 2°'
              : posicion === 3
                ? '🥉 3°'
                : `${posicion}°`;

        return [
          `${emoji}`,
          `"${item.denominacion}"`,
          item.cantidadVendida.toLocaleString('es-ES'),
          `$${item.precioVenta.toLocaleString('es-ES', { minimumFractionDigits: 2 })}`,
          `$${item.ventaTotal.toLocaleString('es-ES', { minimumFractionDigits: 2 })}`,
          `$${item.costoTotal.toLocaleString('es-ES', { minimumFractionDigits: 2 })}`,
          `$${item.utilidadTotal.toLocaleString('es-ES', { minimumFractionDigits: 2 })}`,
          `${margen.toFixed(1)}%`,
        ].join(';');
      }),
      ';;;;;;;',

      // SECCIÓN 4: ANÁLISIS Y ESTADÍSTICAS (4 columnas)
      'ANÁLISIS DESTACADO;PRODUCTO;VALOR;MÉTRICA',
      `Más Vendido;${ranking[0]?.denominacion || 'N/A'};${ranking[0]?.cantidadVendida || 0} unidades;🏆`,
      `Mayor Utilidad;${ranking.sort((a, b) => b.utilidadTotal - a.utilidadTotal)[0]?.denominacion || 'N/A'};$${ranking.sort((a, b) => b.utilidadTotal - a.utilidadTotal)[0]?.utilidadTotal.toLocaleString('es-ES', { minimumFractionDigits: 2 }) || '0'};💎`,
      `Mejor Margen;${ranking.sort((a, b) => b.utilidadTotal / b.ventaTotal - a.utilidadTotal / a.ventaTotal)[0]?.denominacion || 'N/A'};${(((ranking.sort((a, b) => b.utilidadTotal / b.ventaTotal - a.utilidadTotal / a.ventaTotal)[0]?.utilidadTotal || 0) / (ranking.sort((a, b) => b.utilidadTotal / b.ventaTotal - a.utilidadTotal / a.ventaTotal)[0]?.ventaTotal || 1)) * 100).toFixed(1)}%;📊`,
      ';;;',

      // SECCIÓN 5: PIE DE PÁGINA (4 columnas)
      'INFORMACIÓN DEL SISTEMA;;;',
      'Generado por;Sistema Sabroso;Versión 2.0;💡',
      'Tipo de Reporte;Ranking de Productos;Automático;📋',
      'Estado;Completado;Exitoso;✅',
    ];

    const csvContent = csvLines.join('\n');
    const fileName = `📊_Ranking_${fechaDesde.replace(/\//g, '-')}_${fechaHasta.replace(/\//g, '-')}.csv`;

    return {
      data: csvContent,
      headers: {
        'Content-Type': 'text/csv;charset=utf-8',
        'Content-Disposition': `attachment; filename="${fileName}"`,
      },
    };
  }

  @Get('production-capacity/all')
  @ApiOperation({
    summary:
      'Obtener todos los productos de la sucursal con su capacidad de producción basada en stock de insumos',
  })
  @ApiResponse({
    status: 200,
    description:
      'Lista de productos de la sucursal con capacidad de producción calculada',
    schema: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          denominacion: { type: 'string' },
          precioVenta: { type: 'number' },
          categoria: { type: 'object' },
          capacidadProduccion: {
            type: 'object',
            properties: {
              articuloManufacturadoId: { type: 'string' },
              nombre: { type: 'string' },
              maxProduccion: { type: 'number' },
              puedeSerFabricado: { type: 'boolean' },
              insumos: { type: 'array' },
              insumosLimitantes: { type: 'array' },
              mensaje: { type: 'string' },
            },
          },
        },
      },
    },
  })
  async getAllWithProductionCapacity(
    @SucursalId() sucursalId: string,
  ): Promise<any[]> {
    return this.service.getAllWithProductionCapacityBySucursal(sucursalId);
  }

  @Post('production-capacity/batch')
  @ApiOperation({
    summary:
      'Calcular capacidad de producción para múltiples productos de la sucursal',
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        articulosManufacturadosIds: {
          type: 'array',
          items: { type: 'string' },
          description: 'Array de IDs de artículos manufacturados',
        },
      },
    },
  })
  async getBatchProductionCapacity(
    @SucursalId() sucursalId: string,
    @Body() body: { articulosManufacturadosIds: string[] },
  ) {
    return this.service.calculateBatchProductionCapacityBySucursal(
      sucursalId,
      body.articulosManufacturadosIds,
    );
  }

  @Post('production/simulate')
  @ApiOperation({
    summary:
      'Simular un plan de producción de la sucursal y verificar viabilidad',
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        productionPlan: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              articuloManufacturadoId: { type: 'string' },
              cantidad: { type: 'number' },
            },
          },
          description: 'Plan de producción con productos y cantidades',
        },
      },
    },
  })
  async simulateProduction(
    @SucursalId() sucursalId: string,
    @Body()
    body: {
      productionPlan: { articuloManufacturadoId: string; cantidad: number }[];
    },
  ) {
    return this.service.simulateProductionBySucursal(
      sucursalId,
      body.productionPlan,
    );
  }

  @Get()
  @ApiOperation({
    summary:
      'Obtener todos los artículos manufacturados activos de la sucursal',
  })
  @ApiQuery({ name: 'nombre', required: false, type: String })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async findAllActive(
    @SucursalId() sucursalId: string,
    @Query('nombre') nombre?: string,
    @Query() paginationDto?: PaginationDto,
  ): Promise<{
    data: SerializerArticuloManufacturadoDto[];
    total: number;
    page: number;
    limit: number;
  }> {
    const result = await this.service.findAllActiveBySucursal(
      sucursalId,
      nombre,
      paginationDto,
    );
    return {
      data: result.data.map((item) => this.service.mapEntityToDto(item)),
      total: result.total,
      page: result.page,
      limit: result.limit,
    };
  }

  @Post()
  @UseInterceptors(
    FileInterceptor('imagen', {
      storage: memoryStorage(),
      fileFilter: (req, file, callback) => {
        if (file && !file.originalname.match(/\.(jpg|jpeg|png|gif)$/)) {
          return callback(
            new Error('Solo se permiten archivos de imagen'),
            false,
          );
        }
        callback(null, true);
      },
    }),
  )
  @ApiOperation({
    summary:
      'Crear un artículo manufacturado en la sucursal (con o sin insumos)',
  })
  @ApiConsumes('multipart/form-data', 'application/json')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        denominacion: { type: 'string' },
        descripcion: { type: 'string' },
        tiempoEstimadoCocina: { type: 'number' },
        precioVenta: { type: 'number' },
        costo: { type: 'number' },
        categoriaId: { type: 'string', format: 'uuid' },
        insumos: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              insumoId: { type: 'string', format: 'uuid' },
              cantidad: { type: 'number' },
            },
          },
        },
        imagen: { type: 'string', format: 'binary' },
        urlImagen: { type: 'string' },
      },
    },
  })
  async create(
    @SucursalId() sucursalId: string,
    @Body() dto: CreateArticuloManufacturadoDto,
    @UploadedFile() imagen?: Express.Multer.File,
  ): Promise<SerializerArticuloManufacturadoDto> {
    console.log(
      '🔍 [ArticuloController] Create - SucursalId del decorador:',
      sucursalId,
    );
    console.log('🔍 [ArticuloController] Create - DTO recibido:', dto);

    // Asignar sucursalId del header al DTO
    dto.sucursalId = sucursalId;

    console.log(
      '🔍 [ArticuloController] Create - DTO con sucursalId asignado:',
      dto,
    );

    // Llama al método unificado
    const result = await this.service.createUnificado(
      dto,
      imagen,
      dto.urlImagen,
    );

    console.log('✅ [ArticuloController] Create - Resultado:', result);

    return result;
  }

  @Get(':id/production-capacity')
  @ApiOperation({
    summary:
      'Calcular capacidad de producción para un artículo manufacturado específico de la sucursal',
  })
  @ApiParam({ name: 'id', description: 'ID del artículo manufacturado' })
  async getProductionCapacity(
    @SucursalId() sucursalId: string,
    @Param('id') id: string,
  ): Promise<CapacidadProduccion> {
    return this.service.calculateProductionCapacityBySucursal(sucursalId, id);
  }

  @Get(':id/details')
  @ApiOperation({
    summary:
      'Obtener un artículo manufacturado por ID con todos sus detalles/insumos completos',
  })
  @ApiParam({ name: 'id', description: 'ID del artículo manufacturado' })
  async getDetails(
    @SucursalId() sucursalId: string,
    @Param('id') id: string,
  ): Promise<SerializerArticuloManufacturadoDto> {
    try {
      const result = await this.service.getWithInsumosBySucursal(
        sucursalId,
        id,
      );
      return result;
    } catch (error) {
      throw error;
    }
  }

  @Get(':id')
  @ApiOperation({
    summary:
      'Obtener un artículo manufacturado por ID, incluyendo detalles/insumos',
  })
  async findById(
    @SucursalId() sucursalId: string,
    @Param('id') id: string,
  ): Promise<SerializerArticuloManufacturadoDto> {
    // Validar formato UUID antes de proceder
    if (!id || id === 'undefined' || id === 'null' || !this.isValidUUID(id)) {
      throw new BadRequestException(
        `ID de artículo manufacturado inválido: "${id}". Debe ser un UUID válido.`,
      );
    }

    // Usa el método que no filtra por sucursal para permitir acceso desde carrito
    // El filtro por sucursal se aplicará en otros endpoints específicos
    return this.service.getWithInsumos(id);
  }

  /**
   * Validar si un string es un UUID válido
   */
  private isValidUUID(uuid: string): boolean {
    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    return uuidRegex.test(uuid);
  }

  @Put(':id')
  @UseInterceptors(
    FileInterceptor('imagen', {
      storage: memoryStorage(),
      fileFilter: (req, file, callback) => {
        if (file && !file.originalname.match(/\.(jpg|jpeg|png|gif)$/)) {
          return callback(
            new Error('Solo se permiten archivos de imagen'),
            false,
          );
        }
        callback(null, true);
      },
    }),
  )
  @ApiOperation({
    summary: 'Actualizar un artículo manufacturado de la sucursal',
  })
  @ApiParam({ name: 'id', description: 'ID del artículo manufacturado' })
  @ApiConsumes('multipart/form-data', 'application/json')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        denominacion: { type: 'string' },
        descripcion: { type: 'string' },
        tiempoEstimadoCocina: { type: 'number' },
        precioVenta: { type: 'number' },
        costo: { type: 'number' },
        categoriaId: { type: 'string', format: 'uuid' },
        insumos: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              insumoId: { type: 'string', format: 'uuid' },
              cantidad: { type: 'number' },
            },
          },
        },
        imagen: { type: 'string', format: 'binary' },
        urlImagen: { type: 'string' },
      },
    },
  })
  async update(
    @SucursalId() sucursalId: string,
    @Param('id') id: string,
    @Body() dto: UpdateArticuloManufacturadoDto,
    @UploadedFile() imagen?: Express.Multer.File,
  ): Promise<SerializerArticuloManufacturadoDto> {
    // Asignar sucursalId del header al DTO
    dto.sucursalId = sucursalId;

    // DETECCIÓN AUTOMÁTICA: Si hay insumos, usar updateCompleto, sino updateUnificado
    if (dto.insumos && Array.isArray(dto.insumos)) {
      // Convertir DTO a formato completo para manejar insumos
      const updateCompletoDto = {
        denominacion: dto.denominacion,
        descripcion: dto.descripcion,
        tiempoEstimadoCocina: dto.tiempoEstimadoCocina,
        precioVenta: dto.precioVenta,
        costo: dto.costo,
        categoriaId: dto.categoriaId,
        insumos: dto.insumos,
        sucursalId: sucursalId,
      };

      return this.service.updateCompleto(
        id,
        updateCompletoDto,
        imagen,
        dto.urlImagen,
      );
    } else {
      // Sin insumos, usar método unificado normal
      return this.service.updateUnificado(id, dto, imagen, dto.urlImagen);
    }
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Eliminar artículo manufacturado (soft delete)' })
  @ApiParam({ name: 'id', description: 'ID del artículo manufacturado' })
  async delete(
    @SucursalId() sucursalId: string,
    @Param('id') id: string,
  ): Promise<void> {
    await this.service.softDelete(id);
  }
}
