import {
  Controller,
  Post,
  Body,
  Param,
  Get,
  Put,
  Delete,
  UseGuards,
  UploadedFile,
  UseInterceptors,
  Query,
  BadRequestException,
  Headers,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiConsumes,
  ApiBody,
} from '@nestjs/swagger';
import { memoryStorage } from 'multer';
import {
  CreatePromocionDto,
  UpdatePromocionDto,
} from 'src/domain/dtos/promocion/promocion.dto';
import { PromocionFilters, PromocionService } from './promocion.service';
import { SerializerPromocionDto } from 'src/domain/dtos/promocion/serializer-promocion.dto';
import { PromocionProductoDto } from 'src/domain/dtos/promocion/promocion-producto.dto';
import { SucursalGuard } from 'src/common/guards/sucursal.guard';
import { SucursalId } from 'src/common/decorators/sucursal-id.decorator';
import { SkipSucursal } from 'src/common/decorators/skip-sucursal.decorator';

// Interceptor personalizado para procesar articulosIds
import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';

interface LegacyDetalleBody {
  articuloManufacturadoId?: string;
  articuloInsumoId?: string;
  articuloId?: string;
  insumoId?: string;
  idInsumo?: string;
}

interface InterceptorRequestBody {
  detalles?: unknown;
  articulosIds?: unknown;
}

@Injectable()
export class ArticulosIdsInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context
      .switchToHttp()
      .getRequest<{ body: InterceptorRequestBody }>();

    // Procesar detalles (nuevo formato con cantidades)
    if (request.body && request.body.detalles) {
      const detalles = request.body.detalles;

      if (typeof detalles === 'string') {
        try {
          const parsed: unknown = JSON.parse(detalles);
          request.body.detalles = Array.isArray(parsed) ? parsed : [parsed];
        } catch (_error) {
          request.body.detalles = [];
        }
      } else if (!Array.isArray(detalles)) {
        request.body.detalles = [detalles];
      }

      // Verificar que cada detalle tenga articuloManufacturadoId válido
      if (Array.isArray(request.body.detalles)) {
        request.body.detalles = request.body.detalles.map(
          (detalle: LegacyDetalleBody) => {
            // Normalizar campos legacy
            if (!detalle.articuloManufacturadoId && detalle.articuloId) {
              detalle.articuloManufacturadoId = detalle.articuloId;
            }
            if (
              !detalle.articuloInsumoId &&
              (detalle.insumoId || detalle.idInsumo)
            ) {
              detalle.articuloInsumoId = detalle.insumoId || detalle.idInsumo;
            }
            return detalle;
          },
        );
      }
    }

    // Procesar articulosIds (formato legacy para retrocompatibilidad)
    if (request.body && request.body.articulosIds) {
      const articulosIds = request.body.articulosIds;

      if (typeof articulosIds === 'string') {
        try {
          const parsed: unknown = JSON.parse(articulosIds);
          request.body.articulosIds = Array.isArray(parsed) ? parsed : [parsed];
        } catch (_error) {
          request.body.articulosIds = [articulosIds];
        }
      } else if (!Array.isArray(articulosIds)) {
        request.body.articulosIds = [articulosIds];
      }
    }

    return next.handle();
  }
}

@ApiTags('Promocion')
@Controller('promocion')
export class PromocionController {
  constructor(private readonly service: PromocionService) {}

  @Post()
  @UseGuards(SucursalGuard)
  @UseInterceptors(
    FileInterceptor('imagen', {
      storage: memoryStorage(),
      fileFilter: (req, file, callback) => {
        try {
          if (!file) {
            return callback(null, true);
          }

          if (!file.originalname || typeof file.originalname !== 'string') {
            return callback(null, true);
          }

          if (!file.originalname.match(/\.(jpg|jpeg|png|gif|webp|bmp)$/i)) {
            return callback(
              new Error(
                'Solo se permiten archivos de imagen (jpg, jpeg, png, gif, webp, bmp)',
              ),
              false,
            );
          }

          callback(null, true);
        } catch (error) {
          console.error('Error en fileFilter:', error);
          callback(null, true);
        }
      },
    }),
    ArticulosIdsInterceptor,
  )
  @ApiOperation({ summary: 'Crear nueva promoción' })
  @ApiResponse({
    status: 201,
    description: 'Promoción creada exitosamente',
    type: SerializerPromocionDto,
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        denominacion: { type: 'string' },
        fechaDesde: { type: 'string', format: 'date' },
        fechaHasta: { type: 'string', format: 'date' },
        horaDesde: { type: 'string' },
        horaHasta: { type: 'string' },
        descripcion: { type: 'string' },
        precioPromocional: { type: 'number' },
        tipoPromocion: { type: 'string' },
        detalles: { type: 'array', items: { type: 'object' } },
        imagen: { type: 'string', format: 'binary' },
        urlImagen: { type: 'string' },
      },
    },
  })
  async create(
    @SucursalId() sucursalId: string,
    @Body() createDto: CreatePromocionDto,
    @UploadedFile() imagen?: Express.Multer.File,
  ): Promise<SerializerPromocionDto> {
    // Asignar sucursalId del header al DTO
    createDto.sucursalId = sucursalId;

    return await this.service.createUnificado(
      createDto,
      imagen,
      createDto.urlImagen,
    );
  }

  @Put(':id')
  @UseGuards(SucursalGuard)
  @UseInterceptors(
    FileInterceptor('imagen', {
      storage: memoryStorage(),
      fileFilter: (req, file, callback) => {
        try {
          if (!file) {
            return callback(null, true);
          }

          if (!file.originalname || typeof file.originalname !== 'string') {
            return callback(null, true);
          }

          if (!file.originalname.match(/\.(jpg|jpeg|png|gif|webp|bmp)$/i)) {
            return callback(
              new Error(
                'Solo se permiten archivos de imagen (jpg, jpeg, png, gif, webp, bmp)',
              ),
              false,
            );
          }

          callback(null, true);
        } catch (error) {
          console.error('Error en fileFilter:', error);
          callback(null, true);
        }
      },
    }),
    ArticulosIdsInterceptor,
  )
  @ApiOperation({ summary: 'Actualizar promoción' })
  @ApiResponse({
    status: 200,
    description: 'Promoción actualizada exitosamente',
    type: SerializerPromocionDto,
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        denominacion: { type: 'string' },
        fechaDesde: { type: 'string', format: 'date' },
        fechaHasta: { type: 'string', format: 'date' },
        horaDesde: { type: 'string' },
        horaHasta: { type: 'string' },
        descripcion: { type: 'string' },
        precioPromocional: { type: 'number' },
        tipoPromocion: { type: 'string' },
        detalles: { type: 'array', items: { type: 'object' } },
        imagen: { type: 'string', format: 'binary' },
        urlImagen: { type: 'string' },
      },
    },
  })
  async update(
    @SucursalId() sucursalId: string,
    @Param('id') id: string,
    @Body() updateDto: UpdatePromocionDto,
    @UploadedFile() imagen?: Express.Multer.File,
  ): Promise<SerializerPromocionDto> {
    // Asignar sucursalId del header al DTO
    updateDto.sucursalId = sucursalId;

    return this.service.updateUnificado(
      id,
      updateDto,
      imagen,
      updateDto.urlImagen,
    );
  }

  @Get('activas')
  @ApiOperation({ summary: 'Obtener promociones activas de la sucursal' })
  @ApiResponse({
    status: 200,
    description: 'Lista de promociones activas de la sucursal',
    type: [SerializerPromocionDto],
  })
  async getPromocionesActivas(
    @SucursalId() sucursalId: string,
  ): Promise<SerializerPromocionDto[]> {
    return this.service.findPromocionesActivasBySucursal(sucursalId);
  }

  @Get('vigentes')
  @ApiOperation({ summary: 'Obtener promociones vigentes de la sucursal' })
  @ApiResponse({
    status: 200,
    description: 'Lista de promociones vigentes de la sucursal',
    type: [SerializerPromocionDto],
  })
  async getPromocionesVigentes(
    @SucursalId() sucursalId: string,
  ): Promise<SerializerPromocionDto[]> {
    return this.service.findPromocionesVigentesBySucursal(sucursalId);
  }

  @Get('productos')
  @ApiOperation({
    summary: 'Obtener promociones como productos de la sucursal',
  })
  @ApiResponse({
    status: 200,
    description: 'Lista de promociones en formato de producto para la sucursal',
    type: [PromocionProductoDto],
  })
  async getPromocionesParaProductos(
    @SucursalId() sucursalIdFromHeader: string,
    @Query('sucursalId') sucursalIdFromQuery?: string,
    @Headers('x-sucursal-id') sucursalIdFromHeaderRaw?: string,
  ): Promise<PromocionProductoDto[]> {
    // Permitir sucursalId por: header X-Sucursal-Id, decorator @SucursalId, o query param sucursalId
    const sucursalId =
      sucursalIdFromQuery || sucursalIdFromHeaderRaw || sucursalIdFromHeader;

    if (!sucursalId || String(sucursalId).trim() === '') {
      throw new BadRequestException(
        'Debe proporcionar sucursalId (header X-Sucursal-Id o query sucursalId)',
      );
    }

    return this.service.findPromocionesParaProductosBySucursal(sucursalId);
  }

  @Get()
  @ApiOperation({
    summary:
      'Obtener todas las promociones de la sucursal con filtros opcionales',
  })
  @ApiResponse({
    status: 200,
    description: 'Lista de promociones de la sucursal filtradas',
    type: [SerializerPromocionDto],
  })
  async findAll(
    @SucursalId() sucursalId: string,
    @Query('denominacion') denominacion?: string,
    @Query('fechaDesde') fechaDesde?: string,
    @Query('fechaHasta') fechaHasta?: string,
    @Query('activa') activa?: string,
    @Query('includeDeleted') includeDeleted?: string,
    @Query('onlyDeleted') onlyDeleted?: string,
  ): Promise<SerializerPromocionDto[]> {
    const filters: PromocionFilters = { sucursalId };

    if (denominacion) filters.denominacion = denominacion;
    if (fechaDesde) filters.fechaDesde = fechaDesde;
    if (fechaHasta) filters.fechaHasta = fechaHasta;
    if (activa === 'true') filters.activa = true;
    else if (activa === 'false') filters.activa = false;

    if (includeDeleted === 'true') filters.includeDeleted = true;
    if (onlyDeleted === 'true') filters.onlyDeleted = true;

    return this.service.findWithFilters(filters);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener promoción por ID' })
  @ApiResponse({
    status: 200,
    description: 'Promoción encontrada',
    type: SerializerPromocionDto,
  })
  async findOne(
    @SucursalId() sucursalId: string,
    @Param('id') id: string,
  ): Promise<SerializerPromocionDto> {
    return this.service.findOneWithRelations(id);
  }

  @Get(':id/verificar-produccion')
  @ApiOperation({
    summary:
      'Verificar si una promoción puede ser activada basándose en la disponibilidad de producción',
  })
  @ApiResponse({
    status: 200,
    description: 'Verificación de viabilidad de producción',
    schema: {
      type: 'object',
      properties: {
        esViable: { type: 'boolean' },
        mensaje: { type: 'string' },
        detalles: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              articuloId: { type: 'string' },
              articulo: { type: 'string' },
              cantidad: { type: 'number' },
              puedeSerFabricado: { type: 'boolean' },
              maxProduccion: { type: 'number' },
              insumosLimitantes: { type: 'array', items: { type: 'string' } },
            },
          },
        },
      },
    },
  })
  async verificarViabilidadProduccion(
    @SucursalId() sucursalId: string,
    @Param('id') id: string,
  ) {
    return this.service.verificarViabilidadProduccion(id);
  }

  @Put(':id/activar')
  @UseGuards(SucursalGuard)
  @ApiOperation({ summary: 'Activar promoción con verificación de producción' })
  @ApiResponse({
    status: 200,
    description: 'Promoción activada exitosamente',
    type: SerializerPromocionDto,
  })
  @ApiResponse({
    status: 400,
    description: 'No se puede activar la promoción por problemas de producción',
  })
  async activarPromocion(
    @SucursalId() sucursalId: string,
    @Param('id') id: string,
  ): Promise<SerializerPromocionDto> {
    // Verificar viabilidad de producción antes de activar
    const verificacion = await this.service.verificarViabilidadProduccion(id);

    if (!verificacion.esViable) {
      throw new BadRequestException(
        `No se puede activar la promoción: ${verificacion.mensaje}`,
      );
    }

    return this.service.activarPromocion(id);
  }

  @Put(':id/desactivar')
  @UseGuards(SucursalGuard)
  @ApiOperation({ summary: 'Desactivar promoción' })
  @ApiResponse({
    status: 200,
    description: 'Promoción desactivada exitosamente',
    type: SerializerPromocionDto,
  })
  async desactivarPromocion(
    @SucursalId() sucursalId: string,
    @Param('id') id: string,
  ): Promise<SerializerPromocionDto> {
    return this.service.desactivarPromocion(id);
  }

  @Delete(':id')
  @UseGuards(SucursalGuard)
  @ApiOperation({ summary: 'Eliminar promoción' })
  @ApiResponse({ status: 200, description: 'Promoción eliminada exitosamente' })
  async remove(
    @SucursalId() sucursalId: string,
    @Param('id') id: string,
  ): Promise<void> {
    return this.service.softDeletePromocion(id);
  }

  @Put(':id/restore')
  @UseGuards(SucursalGuard)
  @ApiOperation({ summary: 'Restaurar promoción eliminada (soft delete)' })
  @ApiResponse({
    status: 200,
    description: 'Promoción restaurada',
    type: SerializerPromocionDto,
  })
  async restore(
    @SucursalId() sucursalId: string,
    @Param('id') id: string,
  ): Promise<SerializerPromocionDto> {
    return this.service.restorePromocion(id);
  }

  @Delete(':id/hard')
  @UseGuards(SucursalGuard)
  @ApiOperation({ summary: 'Eliminar promoción permanentemente' })
  @ApiResponse({
    status: 200,
    description: 'Promoción eliminada permanentemente',
  })
  async hardDelete(
    @SucursalId() sucursalId: string,
    @Param('id') id: string,
  ): Promise<void> {
    return this.service.hardDeleteWithImage(id);
  }

  @Get('check-articulo-manufacturado/:id')
  @ApiOperation({
    summary:
      'Verificar si un artículo manufacturado está en promociones activas',
  })
  @ApiResponse({
    status: 200,
    description: 'Estado de verificación del artículo',
    schema: {
      type: 'object',
      properties: {
        inActivePromotion: { type: 'boolean' },
      },
    },
  })
  async checkArticuloManufacturadoInPromotions(
    @SucursalId() sucursalId: string,
    @Param('id') id: string,
  ): Promise<{ inActivePromotion: boolean }> {
    const inActivePromotion =
      await this.service.isArticuloManufacturadoInActivePromotions(id);
    return { inActivePromotion };
  }

  @Get('check-articulo-insumo/:id')
  @ApiOperation({
    summary: 'Verificar si un insumo está en promociones activas',
  })
  @ApiResponse({
    status: 200,
    description: 'Estado de verificación del insumo',
    schema: {
      type: 'object',
      properties: {
        inActivePromotion: { type: 'boolean' },
      },
    },
  })
  async checkArticuloInsumoInPromotions(
    @SucursalId() sucursalId: string,
    @Param('id') id: string,
  ): Promise<{ inActivePromotion: boolean }> {
    const inActivePromotion =
      await this.service.isArticuloInsumoInActivePromotions(id);
    return { inActivePromotion };
  }

  @Post('check-multiple-articulos-manufacturados')
  @UseGuards(SucursalGuard)
  @ApiOperation({
    summary:
      'Verificar múltiples artículos manufacturados en promociones activas',
  })
  @ApiResponse({
    status: 200,
    description: 'Estado de verificación de los artículos',
    schema: {
      type: 'object',
      additionalProperties: { type: 'boolean' },
    },
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        articuloIds: {
          type: 'array',
          items: { type: 'string' },
        },
      },
    },
  })
  async checkMultipleArticulosManufacturadosInPromotions(
    @SucursalId() sucursalId: string,
    @Body() body: { articuloIds: string[] },
  ): Promise<Record<string, boolean>> {
    const resultMap =
      await this.service.checkMultipleArticulosManufacturadosInPromotions(
        body.articuloIds,
      );
    const result: Record<string, boolean> = {};
    resultMap.forEach((value, key) => {
      result[key] = value;
    });
    return result;
  }

  @Post('check-multiple-articulos-insumos')
  @UseGuards(SucursalGuard)
  @ApiOperation({
    summary: 'Verificar múltiples insumos en promociones activas',
  })
  @ApiResponse({
    status: 200,
    description: 'Estado de verificación de los insumos',
    schema: {
      type: 'object',
      additionalProperties: { type: 'boolean' },
    },
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        insumoIds: {
          type: 'array',
          items: { type: 'string' },
        },
      },
    },
  })
  async checkMultipleInsumosInPromotions(
    @SucursalId() sucursalId: string,
    @Body() body: { insumoIds: string[] },
  ): Promise<Record<string, boolean>> {
    const resultMap = await this.service.checkMultipleInsumosInPromotions(
      body.insumoIds,
    );
    const result: Record<string, boolean> = {};
    resultMap.forEach((value, key) => {
      result[key] = value;
    });
    return result;
  }

  @Get(':id/costos')
  @SkipSucursal()
  @ApiOperation({
    summary:
      'Calcular costos totales de los insumos utilizados por una promoción',
    description:
      'Calcula el costo total de todos los insumos necesarios para fabricar los artículos incluidos en la promoción',
  })
  @ApiResponse({
    status: 200,
    description: 'Costos calculados exitosamente',
    schema: {
      type: 'object',
      properties: {
        promocionId: { type: 'string' },
        denominacion: { type: 'string' },
        costoTotal: { type: 'number' },
        articulos: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              articuloId: { type: 'string' },
              denominacion: { type: 'string' },
              cantidadEnPromocion: { type: 'number' },
              costoTotalArticulo: { type: 'number' },
              insumos: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    insumoId: { type: 'string' },
                    denominacion: { type: 'string' },
                    cantidadRequerida: { type: 'number' },
                    precioUnitario: { type: 'number' },
                    costoTotalInsumo: { type: 'number' },
                  },
                },
              },
            },
          },
        },
      },
    },
  })
  @ApiResponse({ status: 404, description: 'Promoción no encontrada' })
  async calcularCostosPromocion(@Param('id') promocionId: string) {
    console.log(
      `🔍 [PromocionController] Endpoint /costos llamado con ID: ${promocionId}`,
    );
    console.log(
      `🔗 [PromocionController] URL completa: /api/promocion/${promocionId}/costos`,
    );

    try {
      console.log(`🔍 [PromocionService] Buscando promoción: ${promocionId}`);
      const result = await this.service.calcularCostosPromocion(promocionId);

      console.log(`✅ [PromocionController] Costos calculados exitosamente:`, {
        promocionId: result.promocionId,
        denominacion: result.denominacion,
        costoTotal: result.costoTotal,
        articulosCount: result.articulos.length,
      });

      return result;
    } catch (error) {
      console.error(
        `❌ [PromocionController] Error al calcular costos para promoción ${promocionId}:`,
        error,
      );
      console.error(
        `❌ [PromocionController] Stack trace:`,
        error instanceof Error ? error.stack : undefined,
      );
      throw error instanceof Error ? error : new Error(String(error));
    }
  }

  @Post('calcular-costos')
  @SkipSucursal()
  @ApiOperation({
    summary: 'Calcular costos totales de múltiples promociones',
    description:
      'Calcula los costos de varias promociones en una sola petición',
  })
  @ApiResponse({
    status: 200,
    description: 'Costos calculados exitosamente',
    schema: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          promocionId: { type: 'string' },
          denominacion: { type: 'string' },
          costoTotal: { type: 'number' },
          articulos: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                articuloId: { type: 'string' },
                denominacion: { type: 'string' },
                cantidadEnPromocion: { type: 'number' },
                costoTotalArticulo: { type: 'number' },
                insumos: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      insumoId: { type: 'string' },
                      denominacion: { type: 'string' },
                      cantidadRequerida: { type: 'number' },
                      precioUnitario: { type: 'number' },
                      costoTotalInsumo: { type: 'number' },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        promocionIds: {
          type: 'array',
          items: { type: 'string' },
          description: 'Array de IDs de promociones a calcular',
        },
      },
    },
  })
  async calcularCostosPromociones(@Body() body: { promocionIds: string[] }) {
    return this.service.calcularCostosPromociones(body.promocionIds);
  }

  @Get('test-endpoint')
  @SkipSucursal()
  @ApiOperation({ summary: 'Endpoint de prueba para verificar conectividad' })
  @ApiResponse({
    status: 200,
    description: 'Endpoint funcionando correctamente',
  })
  testEndpoint(): {
    message: string;
    timestamp: string;
    server: string;
    status: string;
  } {
    console.log('🔧 [PromocionController] Test endpoint llamado');
    return {
      message: 'Endpoint de promociones funcionando correctamente',
      timestamp: new Date().toISOString(),
      server: 'NestJS Backend',
      status: 'OK',
    };
  }

  @Get('health')
  @SkipSucursal()
  @ApiOperation({ summary: 'Health check del módulo de promociones' })
  @ApiResponse({ status: 200, description: 'Módulo funcionando correctamente' })
  healthCheck(): {
    status: string;
    module: string;
    timestamp: string;
    endpoints: string[];
  } {
    console.log('🔧 [PromocionController] Health check llamado');

    return {
      status: 'OK',
      module: 'Promociones',
      timestamp: new Date().toISOString(),
      endpoints: [
        'GET /api/promocion',
        'GET /api/promocion/:id/costos',
        'POST /api/promocion/calcular-costos',
        'GET /api/promocion/test-endpoint',
        'GET /api/promocion/health',
      ],
    };
  }

  @Get('test-costos/:id')
  @SkipSucursal()
  @ApiOperation({
    summary: 'Endpoint de prueba para verificar cálculo de costos',
  })
  @ApiResponse({ status: 200, description: 'Prueba de costos funcionando' })
  testCostosEndpoint(@Param('id') promocionId: string): {
    message: string;
    promocionId: string;
  } {
    console.log(
      `🔧 [PromocionController] Test costos endpoint llamado para promoción: ${promocionId}`,
    );
    return {
      message: `Endpoint de costos funcionando correctamente para promoción ${promocionId}`,
      promocionId,
    };
  }

  @Get('info-general')
  @ApiOperation({
    summary: 'Obtener información general de promociones para debugging',
  })
  @ApiResponse({ status: 200, description: 'Información general obtenida' })
  async getInfoGeneral(): Promise<{
    totalPromociones: number;
    promocionesActivas: number;
    promocionesConDetalles: number;
    promocionesEjemplo: Array<{
      id: string;
      denominacion: string;
      detallesCount: number;
    }>;
  }> {
    console.log(
      '🔧 [PromocionController] Obteniendo información general de promociones',
    );

    const todasLasPromociones = await this.service.findAllWithRelations();
    const promocionesActivas = todasLasPromociones.filter((p) => p.activa);
    const promocionesConDetalles = todasLasPromociones.filter(
      (p) => p.detalles && p.detalles.length > 0,
    );

    const promocionesEjemplo = todasLasPromociones.slice(0, 5).map((p) => ({
      id: p.id,
      denominacion: p.denominacion,
      detallesCount: p.detalles?.length || 0,
    }));

    return {
      totalPromociones: todasLasPromociones.length,
      promocionesActivas: promocionesActivas.length,
      promocionesConDetalles: promocionesConDetalles.length,
      promocionesEjemplo,
    };
  }
}
