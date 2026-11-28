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
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiQuery,
  ApiConsumes,
  ApiHeader,
} from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { SucursalGuard } from 'src/common/guards/sucursal.guard';
import { SucursalId } from 'src/common/decorators/sucursal-id.decorator';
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
  @UseGuards(SucursalGuard)
  @ApiOperation({ summary: 'Obtener todas las categorías de una sucursal' })
  @ApiHeader({
    name: 'X-Sucursal-Id',
    description: 'ID de la sucursal',
    required: true,
  })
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
    @SucursalId() sucursalId?: string,
  ): Promise<SerializerCategoriaDto[]> {
    return this.service.findAllActive(nombre, sucursalId);
  }

  @Get('paginated')
  @UseGuards(SucursalGuard)
  @ApiOperation({ summary: 'Obtener categorías paginadas de una sucursal' })
  @ApiHeader({
    name: 'X-Sucursal-Id',
    description: 'ID de la sucursal',
    required: true,
  })
  @ApiQuery({
    name: 'page',
    required: false,
    description: 'Número de página (inicia en 1)',
    example: 1,
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    description: 'Cantidad de elementos por página',
    example: 10,
  })
  @ApiQuery({
    name: 'search',
    required: false,
    description: 'Búsqueda por denominación',
  })
  @ApiResponse({
    status: 200,
    description: 'Lista paginada de categorías',
  })
  async findAllPaginated(
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10,
    @Query('search') search?: string,
    @Query('includeDeleted') includeDeleted?: string,
    @Query('onlyDeleted') onlyDeleted?: string,
    @SucursalId() sucursalId?: string,
  ) {
    return this.service.findAllPaginated(
      Number(page),
      Number(limit),
      search,
      sucursalId,
      includeDeleted === 'true',
      onlyDeleted === 'true',
    );
  }

  @Get(':id')
  @UseGuards(SucursalGuard)
  @ApiOperation({ summary: 'Obtener una categoría por ID' })
  @ApiHeader({
    name: 'X-Sucursal-Id',
    description: 'ID de la sucursal',
    required: true,
  })
  @ApiParam({ name: 'id', description: 'ID de la categoría' })
  @ApiResponse({
    status: 200,
    description: 'Categoría encontrada',
    type: SerializerCategoriaDto,
  })
  @ApiResponse({ status: 404, description: 'Categoría no encontrada' })
  async findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @SucursalId() sucursalId?: string,
  ): Promise<SerializerCategoriaDto> {
    return this.service.findOneWithRelations(id, sucursalId);
  }

  @Post()
  @UseGuards(SucursalGuard)
  @ApiOperation({ summary: 'Crear una nueva categoría' })
  @ApiHeader({
    name: 'X-Sucursal-Id',
    description: 'ID de la sucursal',
    required: true,
  })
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
    @SucursalId() sucursalId?: string,
  ): Promise<SerializerCategoriaDto> {
    console.log(
      '🎯 Controller create - DTO recibido:',
      JSON.stringify(dto, null, 2),
    );
    console.log(
      '🖼️ Controller create - imagen recibida:',
      imagen ? 'SÍ' : 'NO',
    );
    console.log('🔗 Controller create - urlImagen:', dto.urlImagen);
    console.log('🏢 Controller create - sucursalId:', sucursalId);

    // Asignar sucursal al DTO si no viene especificada
    if (!dto.idSucursal && sucursalId) {
      dto.idSucursal = sucursalId;
    }

    return this.service.createUnificado(dto, imagen, dto.urlImagen);
  }

  @Put(':id')
  @UseGuards(SucursalGuard)
  @ApiOperation({ summary: 'Actualizar una categoría' })
  @ApiHeader({
    name: 'X-Sucursal-Id',
    description: 'ID de la sucursal',
    required: true,
  })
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
    @SucursalId() sucursalId?: string,
  ): Promise<SerializerCategoriaDto> {
    console.log('🎯 Controller update - ID:', id);
    console.log(
      '🎯 Controller update - DTO recibido:',
      JSON.stringify(dto, null, 2),
    );
    console.log(
      '🖼️ Controller update - imagen recibida:',
      imagen ? 'SÍ' : 'NO',
    );
    console.log('🔗 Controller update - urlImagen:', dto.urlImagen);
    console.log('🏢 Controller update - sucursalId:', sucursalId);
    return this.service.updateUnificado(id, dto, imagen, dto.urlImagen);
  }

  @Delete(':id')
  @UseGuards(SucursalGuard)
  @ApiOperation({ summary: 'Eliminar una categoría' })
  @ApiHeader({
    name: 'X-Sucursal-Id',
    description: 'ID de la sucursal',
    required: true,
  })
  @ApiParam({ name: 'id', description: 'ID de la categoría' })
  @ApiResponse({ status: 200, description: 'Categoría eliminada' })
  @ApiResponse({
    status: 400,
    description: 'No se puede eliminar porque tiene productos asociados',
  })
  async remove(
    @Param('id', ParseUUIDPipe) id: string,
    @SucursalId() _sucursalId?: string,
  ): Promise<void> {
    return this.service.softDelete(id);
  }

  @Put(':id/restore')
  @UseGuards(SucursalGuard)
  @ApiOperation({ summary: 'Restaurar una categoría eliminada' })
  @ApiHeader({
    name: 'X-Sucursal-Id',
    description: 'ID de la sucursal',
    required: true,
  })
  @ApiParam({ name: 'id', description: 'ID de la categoría' })
  @ApiResponse({
    status: 200,
    description: 'Categoría restaurada',
    type: SerializerCategoriaDto,
  })
  async restore(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<SerializerCategoriaDto> {
    return this.service.restoreCategoria(id);
  }

  @Get('check-name/:nombre')
  @UseGuards(SucursalGuard)
  @ApiOperation({
    summary: 'Verificar si un nombre de categoría ya existe en la sucursal',
  })
  @ApiHeader({
    name: 'X-Sucursal-Id',
    description: 'ID de la sucursal',
    required: true,
  })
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
    @SucursalId() sucursalId?: string,
  ): Promise<boolean> {
    return this.service.existsByDenominacionAndSucursal(
      nombre,
      sucursalId,
      excludeId,
    );
  }
}
