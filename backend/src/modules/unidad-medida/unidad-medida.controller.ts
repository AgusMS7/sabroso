import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Put,
  Delete,
  Patch,
  Query,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { UnidadMedida } from 'src/domain/entities/unidad-medida.entity';
import {
  CreateUnidadMedidaDto,
  UpdateUnidadMedidaDto,
} from 'src/domain/dtos/unidad-medida/unidad-medida.dto';
import { UnidadMedidaService } from './unidad-medida.service';
import { SerializerUnidadMedidaDto } from 'src/domain/dtos/unidad-medida/serializer-unidad-medida.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/decorator/roles.guard';
import { Roles } from '../auth/decorator/roles.decorator';

@ApiTags('Unidad Medida')
@Controller('unidades-medida')
//@UseGuards(JwtAuthGuard, RolesGuard)
export class UnidadMedidaController {
  constructor(private readonly service: UnidadMedidaService) {}

  @Post()
  @ApiOperation({ summary: 'Crear nueva unidad de medida' })
  @ApiResponse({
    status: 201,
    description: 'Unidad de medida creada exitosamente',
    type: SerializerUnidadMedidaDto,
  })
  //@Roles('admin')
  async create(
    @Body() createDto: CreateUnidadMedidaDto,
  ): Promise<SerializerUnidadMedidaDto> {
    return this.service.createUnidadMedida(createDto);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Actualizar unidad de medida' })
  @ApiResponse({
    status: 200,
    description: 'Unidad de medida actualizada exitosamente',
    type: SerializerUnidadMedidaDto,
  })
  //@Roles('admin')
  async update(
    @Param('id') id: string,
    @Body() updateDto: UpdateUnidadMedidaDto,
  ): Promise<SerializerUnidadMedidaDto> {
    return this.service.updateUnidadMedida(id, updateDto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Eliminar unidad de medida' })
  @ApiResponse({
    status: 200,
    description: 'Unidad de medida eliminada exitosamente',
  })
  //@Roles('admin')
  async delete(@Param('id') id: string): Promise<void> {
    return this.service.softDeleteUnidadMedida(id);
  }

  @Get()
  @ApiOperation({ summary: 'Obtener todas las unidades de medida activas' })
  @ApiResponse({
    status: 200,
    description: 'Lista de unidades de medida',
    type: [SerializerUnidadMedidaDto],
  })
  async findAll(): Promise<SerializerUnidadMedidaDto[]> {
    return this.service.findAllActive();
  }

  @Get('paginated')
  @ApiOperation({ summary: 'Obtener unidades de medida paginadas' })
  @ApiResponse({
    status: 200,
    description: 'Listado paginado',
    type: [SerializerUnidadMedidaDto],
  })
  async findAllPaginated(
    @Query('page') page: string,
    @Query('limit') limit: string,
    @Query('search') search?: string,
    @Query('includeDeleted') includeDeleted?: string,
    @Query('onlyDeleted') onlyDeleted?: string,
  ) {
    const pageNum = parseInt(page || '1', 10);
    const limitNum = parseInt(limit || '10', 10);
    return this.service.findAllPaginated(
      pageNum,
      limitNum,
      search,
      includeDeleted === 'true',
      onlyDeleted === 'true',
    );
  }

  @Get('search')
  @ApiOperation({ summary: 'Buscar unidades de medida por texto' })
  @ApiResponse({
    status: 200,
    description: 'Lista de unidades de medida encontradas',
    type: [SerializerUnidadMedidaDto],
  })
  async search(
    @Query('text') text: string,
  ): Promise<SerializerUnidadMedidaDto[]> {
    return this.service.searchByText(text);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener unidad de medida por ID' })
  @ApiResponse({
    status: 200,
    description: 'Unidad de medida encontrada',
    type: SerializerUnidadMedidaDto,
  })
  async findOne(@Param('id') id: string): Promise<SerializerUnidadMedidaDto> {
    return this.service.findOneById(id);
  }

  @Patch(':id/restore')
  @ApiOperation({ summary: 'Restaurar unidad de medida eliminada' })
  @ApiResponse({
    status: 200,
    description: 'Unidad de medida restaurada',
    type: SerializerUnidadMedidaDto,
  })
  async restore(@Param('id') id: string) {
    return this.service.restoreUnidadMedida(id);
  }

  @Get(':id/dependencies')
  @ApiOperation({
    summary:
      'Obtener dependencias (insumos y manufacturados) que usan la unidad de medida',
  })
  async getDependencies(@Param('id') id: string) {
    return this.service.getDependencies(id);
  }
}
