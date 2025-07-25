import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Put,
  Delete,
  UseGuards,
  Query,
  BadRequestException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { Sucursal } from 'src/domain/entities/sucursal.entity';
import {
  CreateSucursalDto,
  UpdateSucursalDto,
} from 'src/domain/dtos/sucursal/sucursal.dto';
import { SucursalService } from './sucursal.service';
import { SerializerSucursalDto } from 'src/domain/dtos/sucursal/serializer-sucursal.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/decorator/roles.guard';
import { Roles } from '../auth/decorator/roles.decorator';

@ApiTags('Sucursal')
@Controller('sucursales')
export class SucursalController {
  constructor(private readonly service: SucursalService) {}

  @Post()
  @ApiOperation({ summary: 'Crear nueva sucursal' })
  @ApiResponse({
    status: 201,
    description: 'Sucursal creada exitosamente',
    type: SerializerSucursalDto,
  })
  async create(
    @Body() createDto: CreateSucursalDto,
  ): Promise<SerializerSucursalDto> {
    console.log(
      '🆕 Controller CREATE - Body:',
      JSON.stringify(createDto, null, 2),
    );
    return this.service.createSucursal(createDto);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Actualizar sucursal' })
  @ApiResponse({
    status: 200,
    description: 'Sucursal actualizada exitosamente',
    type: SerializerSucursalDto,
  })
  async update(
    @Param('id') id: string,
    @Body() updateDto: UpdateSucursalDto,
  ): Promise<SerializerSucursalDto> {
    try {
      console.log('[CONTROLLER] UPDATE - INICIO');
      console.log('  - ID recibido:', id, typeof id);
      console.log('  - Body completo:', JSON.stringify(updateDto, null, 2));

      // Validar que el ID es válido
      if (!id || typeof id !== 'string') {
        console.error('[CONTROLLER] ERROR: ID inválido', id);
        throw new BadRequestException('ID de sucursal inválido');
      }

      console.log('[CONTROLLER] Llamando al servicio...');
      const result = await this.service.updateSucursal(id, updateDto);
      console.log('[CONTROLLER] Resultado obtenido del servicio exitosamente');
      return result;
    } catch (error) {
      console.error('[CONTROLLER] Error en update:');
      console.error('  - Tipo:', error.constructor.name);
      console.error('  - Mensaje:', error.message);
      console.error('  - ID:', id);
      console.error('  - DTO:', JSON.stringify(updateDto, null, 2));
      throw error;
    }
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Eliminar sucursal' })
  @ApiResponse({ status: 200, description: 'Sucursal eliminada exitosamente' })
  async delete(@Param('id') id: string): Promise<string> {
    return this.service.remove(id);
  }

  @Get()
  @ApiOperation({ summary: 'Obtener todas las sucursales' })
  @ApiResponse({
    status: 200,
    description: 'Lista de sucursales',
    type: [SerializerSucursalDto],
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    description: 'Límite de resultados',
  })
  @ApiQuery({
    name: 'activa',
    required: false,
    type: Boolean,
    description: 'Filtrar por sucursales activas',
  })
  async findAll(
    @Query('limit') limit?: number,
    @Query('activa') activa?: boolean,
  ): Promise<SerializerSucursalDto[]> {
    return this.service.findAllSucursales(limit, activa);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener sucursal por ID' })
  @ApiResponse({
    status: 200,
    description: 'Sucursal encontrada',
    type: SerializerSucursalDto,
  })
  async findOne(@Param('id') id: string): Promise<SerializerSucursalDto> {
    return this.service.findOneSucursal(id);
  }

  @Get('empresa/:empresaId')
  @ApiOperation({ summary: 'Obtener sucursales por empresa' })
  @ApiResponse({
    status: 200,
    description: 'Lista de sucursales de la empresa',
    type: [SerializerSucursalDto],
  })
  async findByEmpresa(
    @Param('empresaId') empresaId: string,
  ): Promise<SerializerSucursalDto[]> {
    return this.service.findByEmpresa(empresaId);
  }
}
