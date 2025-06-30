import { Controller, Get, Post, Body, Param, Put, Delete, UseGuards, ParseUUIDPipe } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam } from '@nestjs/swagger';
import { RubroArticulo } from 'src/domain/entities/rubro-articulo.entity';
import { CreateRubroArticuloDto, UpdateRubroArticuloDto } from 'src/domain/dtos/rubro-articulo/rubro-articulo.dto';
import { RubroArticuloService } from './rubro-articulo.service';
import { SerializerRubroArticuloDto } from 'src/domain/dtos/rubro-articulo/serializer-rubro-articulo.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/decorator/roles.guard';
import { Roles } from '../auth/decorator/roles.decorator';

@ApiTags('Rubro Articulo')
@Controller('rubros-articulos')
//@UseGuards(JwtAuthGuard, RolesGuard)
export class RubroArticuloController {
  constructor(private readonly service: RubroArticuloService) {}

  @Post()
  @ApiOperation({ summary: 'Crear nuevo rubro de artículo' })
  @ApiResponse({ status: 201, description: 'Rubro creado exitosamente', type: SerializerRubroArticuloDto })
  //@Roles('admin')
  async create(@Body() createDto: CreateRubroArticuloDto): Promise<SerializerRubroArticuloDto> {
    return this.service.createRubro(createDto);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Actualizar rubro de artículo' })
  @ApiParam({ name: 'id', description: 'ID del rubro a actualizar' })
  @ApiResponse({ status: 200, description: 'Rubro actualizado exitosamente', type: SerializerRubroArticuloDto })
  //@Roles('admin')
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateDto: UpdateRubroArticuloDto
  ): Promise<SerializerRubroArticuloDto> {
    return this.service.updateRubro(id, updateDto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Eliminar rubro de artículo' })
  @ApiParam({ name: 'id', description: 'ID del rubro a eliminar' })
  @ApiResponse({ status: 200, description: 'Rubro eliminado exitosamente' })
  //@Roles('admin')
  async delete(@Param('id', ParseUUIDPipe) id: string): Promise<boolean> {
    return this.service.deleteRubro(id);
  }

  @Get()
  @ApiOperation({ summary: 'Obtener todos los rubros' })
  @ApiResponse({ status: 200, description: 'Lista de rubros', type: [SerializerRubroArticuloDto] })
  async findAll(): Promise<SerializerRubroArticuloDto[]> {
    return this.service.getRubroTree();
  }

  @Get('padres')
  @ApiOperation({ summary: 'Obtener rubros padres' })
  @ApiResponse({ status: 200, description: 'Lista de rubros padres', type: [SerializerRubroArticuloDto] })
  async findParents(): Promise<SerializerRubroArticuloDto[]> {
    return this.service.getAllParents();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener rubro por ID' })
  @ApiParam({ name: 'id', description: 'ID del rubro' })
  @ApiResponse({ status: 200, description: 'Rubro encontrado', type: SerializerRubroArticuloDto })
  async findOne(@Param('id', ParseUUIDPipe) id: string): Promise<SerializerRubroArticuloDto> {
    return this.service.getOne(id);
  }
}