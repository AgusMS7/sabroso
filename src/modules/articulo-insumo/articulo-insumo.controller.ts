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
  ParseUUIDPipe,
  Query,
  Patch
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiConsumes, ApiOperation, ApiResponse, ApiParam, ApiQuery, ApiBody } from '@nestjs/swagger';
import { ArticuloInsumoService } from './articulo-insumo.service';
import { CreateArticuloInsumoDto, UpdateArticuloInsumoDto } from '../../domain/dtos/articulo-insumo/articulo-insumo.dto';
import { SerializerArticuloInsumoDto } from '../../domain/dtos/articulo-insumo/articulo-insumo-serializer.dto';
import { CreateCargaStockInsumoDto } from '../../domain/dtos/carga-stock-insumo/carga-stock-insumo.dto';
import { CargaStockInsumoSerializerDto } from '../../domain/dtos/carga-stock-insumo/carga-stock-insumo-serializer.dto';
import { CargaStockInsumoService } from '../carga-stock-insumo/carga-stock-insumo.service';
import { plainToClass } from 'class-transformer';
import { memoryStorage } from 'multer';

@ApiTags('Articulos Insumo')
@Controller('articulos-insumo')
export class ArticuloInsumoController {
  constructor(
    private readonly service: ArticuloInsumoService,
    private readonly cargaStockService: CargaStockInsumoService
  ) {}

  @Post()
  @UseInterceptors(FileInterceptor('imagen', {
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
          return callback(new Error('Solo se permiten archivos de imagen (jpg, jpeg, png, gif, webp, bmp)'), false);
        }
        
        callback(null, true);
      } catch (error) {
        console.error('Error en fileFilter:', error);
        callback(null, true); // En caso de error, permitir la operación
      }
    }
  }))
  @ApiOperation({ summary: 'Crear un nuevo artículo insumo' })
  @ApiResponse({ status: 201, description: 'Artículo insumo creado exitosamente', type: SerializerArticuloInsumoDto })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        denominacion: { type: 'string' },
        precioCompra: { type: 'number' },
        stockActual: { type: 'number' },
        stockMinimo: { type: 'number' },
        rubroArticuloId: { type: 'string', format: 'uuid' },
        unidadMedidaId: { type: 'string', format: 'uuid' },
        imagen: { type: 'string', format: 'binary' },
        urlImagen: { type: 'string' }
      }
    }
  })
  async create(
    @Body() dto: CreateArticuloInsumoDto,
    @UploadedFile() imagen?: Express.Multer.File,
  ): Promise<SerializerArticuloInsumoDto> {
    // Llama al método unificado igual que artículos manufacturados
    return this.service.createUnificado(dto, imagen, dto.urlImagen);
  }

  @Post('with-url')
  @ApiOperation({ summary: 'Crear un nuevo artículo insumo con URL de imagen' })
  @ApiResponse({ status: 201, description: 'Artículo insumo creado exitosamente', type: SerializerArticuloInsumoDto })
  @ApiConsumes('application/json')
  async createWithUrl(
    @Body() dto: CreateArticuloInsumoDto & { urlImagen?: string }
  ): Promise<SerializerArticuloInsumoDto> {
    return this.service.saveWithImageOrUrl(dto, undefined, dto.urlImagen);
  }

  @Get()
  @ApiOperation({ summary: 'Obtener todos los artículos insumo activos' })
  @ApiResponse({ status: 200, description: 'Lista de artículos insumo', type: [SerializerArticuloInsumoDto] })
  async findAll(): Promise<SerializerArticuloInsumoDto[]> {
    return this.service.findAllActive();
  }

  @Get('vendibles')
  @ApiOperation({ summary: 'Obtener artículos insumo vendibles (no para elaborar)' })
  @ApiResponse({ status: 200, description: 'Lista de artículos insumo vendibles al cliente', type: [SerializerArticuloInsumoDto] })
  async findInsumosVendibles(): Promise<SerializerArticuloInsumoDto[]> {
    return this.service.findInsumosVendibles();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener un artículo insumo por ID' })
  @ApiParam({ name: 'id', description: 'ID del artículo insumo' })
  @ApiResponse({ status: 200, description: 'Artículo insumo encontrado', type: SerializerArticuloInsumoDto })
  @ApiResponse({ status: 404, description: 'Artículo insumo no encontrado' })
  async findOne(@Param('id') id: string): Promise<SerializerArticuloInsumoDto> {
    const articulo = await this.service.findOne(id);
    return this.service.mapEntityToDto(articulo);
  }

  @Put(':id')
  @UseInterceptors(FileInterceptor('imagen', {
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
          return callback(new Error('Solo se permiten archivos de imagen (jpg, jpeg, png, gif, webp, bmp)'), false);
        }
        
        callback(null, true);
      } catch (error) {
        console.error('Error en fileFilter:', error);
        callback(null, true); // En caso de error, permitir la operación
      }
    }
  }))
  @ApiOperation({ summary: 'Actualizar un artículo insumo' })
  @ApiParam({ name: 'id', description: 'ID del artículo insumo' })
  @ApiResponse({ status: 200, description: 'Artículo insumo actualizado', type: SerializerArticuloInsumoDto })
  @ApiConsumes('multipart/form-data')
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateArticuloInsumoDto,
    @UploadedFile() imagen?: Express.Multer.File,
  ): Promise<SerializerArticuloInsumoDto> {
    return this.service.updateWithImage(id, dto, imagen);
  }

  @Put(':id/with-url')
  @ApiOperation({ summary: 'Actualizar un artículo insumo con URL de imagen' })
  @ApiParam({ name: 'id', description: 'ID del artículo insumo' })
  @ApiResponse({ status: 200, description: 'Artículo insumo actualizado', type: SerializerArticuloInsumoDto })
  @ApiConsumes('application/json')
  async updateWithUrl(
    @Param('id') id: string,
    @Body() dto: UpdateArticuloInsumoDto & { urlImagen?: string }
  ): Promise<SerializerArticuloInsumoDto> {
    return this.service.updateWithImage(id, dto, undefined);
  }

  @Put('upload/:id')
  @UseInterceptors(FileInterceptor('imagen', {
    storage: memoryStorage(),
    fileFilter: (req, file, callback) => {
      try {
        // Si no hay archivo, permitir la operación
        if (!file || file === null || file === undefined) {
          return callback(null, true);
        }
        
        // Verificar que el archivo tenga las propiedades necesarias
        if (!file.originalname || typeof file.originalname !== 'string') {
          return callback(new Error('Se requiere un archivo de imagen válido'), false);
        }
        
        // Si hay archivo, verificar que sea una imagen
        if (!file.originalname.match(/\.(jpg|jpeg|png|gif|webp|bmp)$/i)) {
          return callback(new Error('Solo se permiten archivos de imagen (jpg, jpeg, png, gif, webp, bmp)'), false);
        }
        
        callback(null, true);
      } catch (error) {
        console.error('Error en fileFilter:', error);
        callback(new Error('Error al procesar el archivo de imagen'), false);
      }
    }
  }))
  @ApiOperation({ summary: 'Actualizar solo la imagen de un artículo insumo' })
  @ApiParam({ name: 'id', description: 'ID del artículo insumo' })
  @ApiResponse({ status: 200, description: 'Imagen actualizada', type: SerializerArticuloInsumoDto })
  @ApiConsumes('multipart/form-data')
  async updateImage(
    @Param('id') id: string,
    @UploadedFile() imagen: Express.Multer.File
  ): Promise<SerializerArticuloInsumoDto> {
    return this.service.updateImage(id, imagen);
  }

  @Put('upload-url/:id')
  @ApiOperation({ summary: 'Actualizar solo la imagen de un artículo insumo con URL' })
  @ApiParam({ name: 'id', description: 'ID del artículo insumo' })
  @ApiResponse({ status: 200, description: 'Imagen actualizada', type: SerializerArticuloInsumoDto })
  @ApiConsumes('application/json')
  async updateImageUrl(
    @Param('id') id: string,
    @Body('urlImagen') urlImagen: string
  ): Promise<SerializerArticuloInsumoDto> {
    return this.service.updateImage(id, undefined, urlImagen);
  }

  @Post(':id/cargar-stock')
  @ApiOperation({ summary: 'Registrar una carga de stock (compra) para un artículo insumo' })
  @ApiParam({ name: 'id', description: 'ID del artículo insumo' })
  @ApiResponse({ status: 201, description: 'Carga de stock registrada exitosamente', type: CargaStockInsumoSerializerDto })
  @ApiResponse({ status: 400, description: 'Datos inválidos' })
  @ApiResponse({ status: 404, description: 'Artículo insumo no encontrado' })
  async cargarStock(
    @Param('id') articuloInsumoId: string,
    @Body() dto: Omit<CreateCargaStockInsumoDto, 'articuloInsumoId'>
  ): Promise<CargaStockInsumoSerializerDto> {
    const cargaStockDto: CreateCargaStockInsumoDto = {
      ...dto,
      articuloInsumoId
    };
    const result = await this.cargaStockService.create(cargaStockDto);
    return plainToClass(CargaStockInsumoSerializerDto, result, { excludeExtraneousValues: true });
  }

  @Patch(':id/stock')
  @ApiOperation({ summary: 'Actualizar stock de un artículo insumo' })
  @ApiParam({ name: 'id', description: 'ID del artículo insumo' })
  @ApiQuery({ name: 'cantidad', description: 'Cantidad a añadir/restar al stock (usar negativo para restar)' })
  @ApiQuery({ name: 'precio', description: 'Nuevo precio de compra (opcional)', required: false })
  @ApiResponse({ status: 200, description: 'Stock actualizado', type: SerializerArticuloInsumoDto })
  async updateStock(
    @Param('id') id: string,
    @Query('cantidad') cantidad: number,
    @Query('precio') precio?: number
  ): Promise<SerializerArticuloInsumoDto> {
    return this.service.updateStock(id, cantidad, precio);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Eliminar lógicamente un artículo insumo' })
  @ApiParam({ name: 'id', description: 'ID del artículo insumo' })
  @ApiResponse({ status: 200, description: 'Artículo insumo eliminado' })
  async remove(@Param('id') id: string): Promise<void> {
    return this.service.softDelete(id);
  }

  @Delete(':id/hard')
  @ApiOperation({ summary: 'Eliminar permanentemente un artículo insumo' })
  @ApiParam({ name: 'id', description: 'ID del artículo insumo' })
  @ApiResponse({ status: 200, description: 'Artículo insumo eliminado permanentemente' })
  async hardDelete(@Param('id') id: string): Promise<void> {
    return this.service.hardDeleteWithImage(id);
  }
}