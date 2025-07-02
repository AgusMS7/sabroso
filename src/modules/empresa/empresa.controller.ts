import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Put,
  ParseUUIDPipe,
  Query,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiQuery,
} from '@nestjs/swagger';
import { Empresa } from 'src/domain/entities/empresa.entity';
import {
  CreateEmpresaDto,
  UpdateEmpresaDto,
} from 'src/domain/dtos/empresa/empresa.dto';
import { EmpresaService } from './empresa.service';
import { BaseController } from 'src/common/bases/base.controller';
import {
  SerializerEmpresaDto,
  EmpresaSimpleDto,
} from 'src/domain/dtos/empresa/serializer-empresa.dto';
import { PaginationDto } from 'src/common/dtos/pagination-common.dto';
import { PaginationMetadata } from 'src/common/util/pagination-data.util';

@ApiTags('Empresa')
@Controller('empresa')
export class EmpresaController extends BaseController<
  Empresa,
  CreateEmpresaDto,
  UpdateEmpresaDto
> {
  constructor(protected readonly service: EmpresaService) {
    super(service);
  }

  @Get('management')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Obtener todas las empresas con información de sucursales para gestión',
  })
  @ApiQuery({
    name: 'page',
    type: Number,
    required: false,
    description: 'Número de página (default: 1)',
  })
  @ApiQuery({
    name: 'limit',
    type: Number,
    required: false,
    description: 'Límite por página (default: 10)',
  })
  @ApiResponse({
    status: 200,
    description: 'Empresas obtenidas exitosamente',
    type: [SerializerEmpresaDto],
  })
  async findAllForManagement(
    @Query() paginationDto: PaginationDto,
  ): Promise<{ data: SerializerEmpresaDto[]; meta: PaginationMetadata }> {
    return await this.service.findAllWithSucursales(paginationDto);
  }

  @Get('principal')
  @ApiOperation({ summary: 'Obtener la empresa principal del sistema' })
  @ApiResponse({
    status: 200,
    description: 'Empresa principal encontrada',
    type: SerializerEmpresaDto,
  })
  async getEmpresaPrincipal(): Promise<SerializerEmpresaDto> {
    return this.service.getEmpresaPrincipal();
  }

  @Get('info')
  @ApiOperation({
    summary:
      'Obtener información básica de la empresa para mostrar en la página principal',
  })
  @ApiResponse({
    status: 200,
    description: 'Información básica de la empresa',
    type: EmpresaSimpleDto,
  })
  async getEmpresaInfo(): Promise<EmpresaSimpleDto> {
    return this.service.getEmpresaInfo();
  }

  @Get(':id/sucursales')
  @ApiOperation({ summary: 'Obtener empresa con todas sus sucursales' })
  @ApiParam({ name: 'id', description: 'ID de la empresa' })
  @ApiResponse({
    status: 200,
    description: 'Empresa con sucursales encontrada',
    type: SerializerEmpresaDto,
  })
  async getEmpresaWithSucursales(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<SerializerEmpresaDto> {
    return this.service.getEmpresaWithSucursales(id);
  }

  @Put(':id/configuracion')
  @ApiOperation({ summary: 'Actualizar configuración principal de la empresa' })
  @ApiParam({ name: 'id', description: 'ID de la empresa' })
  @ApiResponse({
    status: 200,
    description: 'Configuración actualizada correctamente',
    type: SerializerEmpresaDto,
  })
  async updateConfiguracion(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateDto: UpdateEmpresaDto,
  ): Promise<SerializerEmpresaDto> {
    return this.service.updateConfiguracion(id, updateDto);
  }
}
