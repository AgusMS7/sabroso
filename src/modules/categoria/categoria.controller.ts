import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Put,
  Delete,
  Query,
  UseInterceptors,
  UploadedFile,
  ParseUUIDPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiQuery,
  ApiConsumes,
} from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { CategoriaService } from './categoria.service';
import {
  CreateCategoriaDto,
  UpdateCategoriaDto,
} from 'src/domain/dtos/categoria/categoria.dto';
import { SerializerCategoriaDto } from 'src/domain/dtos/categoria/serializer-categoria.dto';

@ApiTags('Categorias')
@Controller('categorias')
export class CategoriaController {
  constructor(protected readonly service: CategoriaService) {}

  @Get()
  @ApiOperation({ summary: 'Obtener todas las categorías' })
  @ApiQuery({
    name: 'nombre',
    required: false,
    description: 'Filtrar por nombre de categoría',
  })
  @ApiResponse({
    status: 200,
    description: 'Lista de categorías',
    type: [SerializerCategoriaDto],
  })
  async findAll(
    @Query('nombre') nombre?: string,
  ): Promise<SerializerCategoriaDto[]> {
    return this.service.findAllActive(nombre);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener una categoría por ID' })
  @ApiParam({ name: 'id', description: 'ID de la categoría' })
  @ApiResponse({
    status: 200,
    description: 'Categoría encontrada',
    type: SerializerCategoriaDto,
  })
  @ApiResponse({ status: 404, description: 'Categoría no encontrada' })
  async findOne(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<SerializerCategoriaDto> {
    return this.service.findOneWithRelations(id);
  }

  @Post()
  @ApiOperation({ summary: 'Crear una nueva categoría' })
  @ApiResponse({
    status: 201,
    description: 'Categoría creada',
    type: SerializerCategoriaDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Categoría duplicada o datos inválidos',
  })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('imagen'))
  async create(
    @Body() dto: CreateCategoriaDto,
    @UploadedFile() imagen?: Express.Multer.File,
  ): Promise<SerializerCategoriaDto> {
    console.log('🎯 Controller create - DTO recibido:', JSON.stringify(dto, null, 2));
    console.log('🖼️ Controller create - imagen recibida:', imagen ? 'SÍ' : 'NO');
    console.log('🔗 Controller create - urlImagen:', dto.urlImagen);
    return this.service.createUnificado(dto, imagen, dto.urlImagen);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Actualizar una categoría' })
  @ApiParam({ name: 'id', description: 'ID de la categoría' })
  @ApiResponse({
    status: 200,
    description: 'Categoría actualizada',
    type: SerializerCategoriaDto,
  })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('imagen'))
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCategoriaDto,
    @UploadedFile() imagen?: Express.Multer.File,
  ): Promise<SerializerCategoriaDto> {
    console.log('🎯 Controller update - ID:', id);
    console.log('🎯 Controller update - DTO recibido:', JSON.stringify(dto, null, 2));
    console.log('🖼️ Controller update - imagen recibida:', imagen ? 'SÍ' : 'NO');
    console.log('🔗 Controller update - urlImagen:', dto.urlImagen);
    return this.service.updateUnificado(id, dto, imagen, dto.urlImagen);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Eliminar una categoría' })
  @ApiParam({ name: 'id', description: 'ID de la categoría' })
  @ApiResponse({ status: 200, description: 'Categoría eliminada' })
  @ApiResponse({
    status: 400,
    description: 'No se puede eliminar porque tiene productos asociados',
  })
  async remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.service.softDelete(id);
  }

  @Get('check-name/:nombre')
  @ApiOperation({ summary: 'Verificar si un nombre de categoría ya existe' })
  @ApiParam({ name: 'nombre', description: 'Nombre de categoría a verificar' })
  @ApiQuery({
    name: 'excludeId',
    required: false,
    description: 'ID a excluir de la verificación',
  })
  @ApiResponse({
    status: 200,
    description: 'Resultado de la verificación',
    type: Boolean,
  })
  async checkNameExists(
    @Param('nombre') nombre: string,
    @Query('excludeId') excludeId?: string,
  ): Promise<boolean> {
    return this.service.existsByDenominacion(nombre, excludeId);
  }
}
