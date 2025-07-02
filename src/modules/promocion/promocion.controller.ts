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
import { Promocion } from 'src/domain/entities/promocion.entity';
import {
  CreatePromocionDto,
  UpdatePromocionDto,
} from 'src/domain/dtos/promocion/promocion.dto';
import { PromocionService } from './promocion.service';
import { SerializerPromocionDto } from 'src/domain/dtos/promocion/serializer-promocion.dto';
import { Roles } from '../auth/decorator/roles.decorator';
import { RolesGuard } from '../auth/decorator/roles.guard';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

// Interceptor personalizado para procesar articulosIds
import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';

@Injectable()
export class ArticulosIdsInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();

    // Procesar detalles (nuevo formato con cantidades)
    if (request.body && request.body.detalles) {
      const detalles = request.body.detalles;
      console.log(
        '🔧 Interceptor - detalles antes de procesar:',
        detalles,
        'tipo:',
        typeof detalles,
      );

      if (typeof detalles === 'string') {
        try {
          const parsed = JSON.parse(detalles);
          if (Array.isArray(parsed)) {
            request.body.detalles = parsed;
            console.log(
              '✅ Interceptor - detalles parseado exitosamente:',
              parsed,
            );
          } else {
            request.body.detalles = [parsed];
            console.log(
              '⚠️ Interceptor - detalles no era array, convertido a:',
              [parsed],
            );
          }
        } catch (error) {
          console.log('⚠️ Interceptor - error parseando detalles JSON:', error);
          request.body.detalles = [];
        }
      } else if (!Array.isArray(detalles)) {
        console.log(
          '⚠️ Interceptor - detalles no es string ni array, convirtiendo:',
          [detalles],
        );
        request.body.detalles = [detalles];
      }

      // Verificar que cada detalle tenga articuloManufacturadoId válido
      if (Array.isArray(request.body.detalles)) {
        request.body.detalles = request.body.detalles.map((detalle, index) => {
          console.log(
            `🔍 Interceptor - Verificando detalle ${index}:`,
            detalle,
          );

          // Asegurar que articuloManufacturadoId esté presente
          if (!detalle.articuloManufacturadoId && detalle.articuloId) {
            console.log(
              `🔄 Interceptor - Mapeando articuloId a articuloManufacturadoId:`,
              detalle.articuloId,
            );
            detalle.articuloManufacturadoId = detalle.articuloId;
          }

          return detalle;
        });
      }

      console.log(
        '🎯 Interceptor - detalles después de procesar:',
        request.body.detalles,
      );
    }

    // Procesar articulosIds (formato legacy para retrocompatibilidad)
    if (request.body && request.body.articulosIds) {
      const articulosIds = request.body.articulosIds;
      console.log(
        '🔧 Interceptor - articulosIds antes de procesar:',
        articulosIds,
        'tipo:',
        typeof articulosIds,
      );

      if (typeof articulosIds === 'string') {
        try {
          const parsed = JSON.parse(articulosIds);
          if (Array.isArray(parsed)) {
            request.body.articulosIds = parsed;
            console.log(
              '✅ Interceptor - articulosIds parseado exitosamente:',
              parsed,
            );
          } else {
            request.body.articulosIds = [parsed];
            console.log(
              '⚠️ Interceptor - articulosIds no era array, convertido a:',
              [parsed],
            );
          }
        } catch (error) {
          console.log(
            '⚠️ Interceptor - error parseando JSON, convirtiendo a array:',
            [articulosIds],
          );
          request.body.articulosIds = [articulosIds];
        }
      } else if (!Array.isArray(articulosIds)) {
        console.log(
          '⚠️ Interceptor - articulosIds no es string ni array, convirtiendo:',
          [articulosIds],
        );
        request.body.articulosIds = [articulosIds];
      }

      console.log(
        '🎯 Interceptor - articulosIds después de procesar:',
        request.body.articulosIds,
      );
    }

    return next.handle();
  }
}

@ApiTags('Promocion')
@Controller('promocion')
export class PromocionController {
  constructor(private readonly service: PromocionService) {}

  @Post()
  @UseInterceptors(
    FileInterceptor('imagen', {
      storage: memoryStorage(),
      fileFilter: (req, file, callback) => {
        try {
          // Si no hay archivo, permitir la operación
          if (!file || file === null || file === undefined) {
            return callback(null, true);
          }

          // Verificar que el archivo tenga las propiedades necesarias
          if (!file.originalname || typeof file.originalname !== 'string') {
            return callback(null, true); // Permitir si no hay nombre de archivo
          }

          // Si hay archivo, verificar que sea una imagen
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
          callback(null, true); // En caso de error, permitir la operación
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
        sucursalId: { type: 'string' },
        articulosIds: { type: 'array', items: { type: 'string' } },
        imagen: { type: 'string', format: 'binary' },
        urlImagen: { type: 'string' },
      },
    },
  })
  async create(
    @Body() createDto: CreatePromocionDto,
    @UploadedFile() imagen?: Express.Multer.File,
  ): Promise<SerializerPromocionDto> {
    console.log(
      '🎯 Controller create - DTO recibido:',
      JSON.stringify(createDto, null, 2),
    );
    console.log(
      '🖼️ Controller create - imagen recibida:',
      imagen ? 'SÍ' : 'NO',
    );

    try {
      return await this.service.createUnificado(
        createDto,
        imagen,
        createDto.urlImagen,
      );
    } catch (error) {
      console.error('❌ Error en controller create:', error);
      throw error;
    }
  }

  @Put(':id')
  @UseInterceptors(
    FileInterceptor('imagen', {
      storage: memoryStorage(),
      fileFilter: (req, file, callback) => {
        try {
          // Si no hay archivo, permitir la operación
          if (!file || file === null || file === undefined) {
            return callback(null, true);
          }

          // Verificar que el archivo tenga las propiedades necesarias
          if (!file.originalname || typeof file.originalname !== 'string') {
            return callback(null, true); // Permitir si no hay nombre de archivo
          }

          // Si hay archivo, verificar que sea una imagen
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
          callback(null, true); // En caso de error, permitir la operación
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
        sucursalId: { type: 'string' },
        articulosIds: { type: 'array', items: { type: 'string' } },
        imagen: { type: 'string', format: 'binary' },
        urlImagen: { type: 'string' },
      },
    },
  })
  async update(
    @Param('id') id: string,
    @Body() updateDto: UpdatePromocionDto,
    @UploadedFile() imagen?: Express.Multer.File,
  ): Promise<SerializerPromocionDto> {
    return this.service.updateUnificado(
      id,
      updateDto,
      imagen,
      updateDto.urlImagen,
    );
  }

  @Get('activas')
  @ApiOperation({ summary: 'Obtener promociones activas' })
  @ApiResponse({
    status: 200,
    description: 'Lista de promociones activas',
    type: [SerializerPromocionDto],
  })
  async getPromocionesActivas(): Promise<SerializerPromocionDto[]> {
    return this.service.findPromocionesActivas();
  }

  @Get('vigentes')
  @ApiOperation({ summary: 'Obtener promociones vigentes' })
  @ApiResponse({
    status: 200,
    description: 'Lista de promociones vigentes',
    type: [SerializerPromocionDto],
  })
  async getPromocionesVigentes(): Promise<SerializerPromocionDto[]> {
    return this.service.findPromocionesVigentes();
  }

  @Get('productos')
  @ApiOperation({
    summary:
      'Obtener promociones activas y vigentes para el apartado de productos',
    description:
      'Devuelve promociones que están activas y vigentes (dentro del rango de fechas y horarios), optimizadas para mostrar en el apartado de productos',
  })
  @ApiResponse({
    status: 200,
    description: 'Lista de promociones disponibles para productos',
    type: [SerializerPromocionDto],
  })
  async getPromocionesParaProductos(
    @Query('sucursalId') sucursalId?: string,
  ): Promise<SerializerPromocionDto[]> {
    return this.service.findPromocionesParaProductos(sucursalId);
  }

  @Get()
  @ApiOperation({
    summary: 'Obtener todas las promociones con filtros opcionales',
  })
  @ApiResponse({
    status: 200,
    description: 'Lista de promociones filtradas',
    type: [SerializerPromocionDto],
  })
  async findAll(
    @Query('denominacion') denominacion?: string,
    @Query('fechaDesde') fechaDesde?: string,
    @Query('fechaHasta') fechaHasta?: string,
    @Query('activa') activa?: string,
    @Query('sucursalId') sucursalId?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ): Promise<SerializerPromocionDto[]> {
    // Si no hay filtros, devolver todas las promociones
    if (!denominacion && !fechaDesde && !fechaHasta && !activa && !sucursalId) {
      return this.service.findAllWithRelations();
    }

    // Si hay filtros, aplicarlos
    const filters: any = {};
    if (denominacion) filters.denominacion = denominacion;
    if (fechaDesde) filters.fechaDesde = fechaDesde;
    if (fechaHasta) filters.fechaHasta = fechaHasta;
    if (activa === 'true') filters.activa = true;
    else if (activa === 'false') filters.activa = false;
    if (sucursalId) filters.sucursalId = sucursalId;

    return this.service.findWithFilters(filters);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener promoción por ID' })
  @ApiResponse({
    status: 200,
    description: 'Promoción encontrada',
    type: SerializerPromocionDto,
  })
  async findOne(@Param('id') id: string): Promise<SerializerPromocionDto> {
    return this.service.findOneWithRelations(id);
  }

  @Get('sucursal/:sucursalId')
  @ApiOperation({ summary: 'Obtener promociones por sucursal' })
  @ApiResponse({
    status: 200,
    description: 'Lista de promociones de la sucursal',
    type: [SerializerPromocionDto],
  })
  async getPromocionesBySucursal(
    @Param('sucursalId') sucursalId: string,
  ): Promise<SerializerPromocionDto[]> {
    return this.service.findBySucursal(sucursalId);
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
  async verificarViabilidadProduccion(@Param('id') id: string) {
    return this.service.verificarViabilidadProduccion(id);
  }

  @Put(':id/activar')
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
  //@Roles('admin')
  async activarPromocion(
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
  @ApiOperation({ summary: 'Desactivar promoción' })
  @ApiResponse({
    status: 200,
    description: 'Promoción desactivada exitosamente',
    type: SerializerPromocionDto,
  })
  //@Roles('admin')
  async desactivarPromocion(
    @Param('id') id: string,
  ): Promise<SerializerPromocionDto> {
    return this.service.desactivarPromocion(id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Eliminar promoción' })
  @ApiResponse({ status: 200, description: 'Promoción eliminada exitosamente' })
  async remove(@Param('id') id: string): Promise<void> {
    return this.service.softDeletePromocion(id);
  }

  @Delete(':id/hard')
  @ApiOperation({ summary: 'Eliminar promoción permanentemente' })
  @ApiResponse({
    status: 200,
    description: 'Promoción eliminada permanentemente',
  })
  async hardDelete(@Param('id') id: string): Promise<void> {
    return this.service.hardDeleteWithImage(id);
  }
}
