import {
  Controller,
  Get,
  Post,
  Body,
  Put,
  Param,
  Delete,
  Query,
  ParseUUIDPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiQuery,
  ApiBody,
} from '@nestjs/swagger';
import { Domicilio } from 'src/domain/entities/domicilio.entity';
import {
  CreateDomicilioDto,
  CreateDomicilioWithAuth0IdDto,
  UpdateDomicilioDto,
  CreateDomicilioNoClienteIdDto,
} from 'src/domain/dtos/domicilio/domicilio.dto';
import { DomicilioService } from './domicilio.service';
import { BaseController } from 'src/common/bases/base.controller';
import { SerializerDomicilioDto } from 'src/domain/dtos/domicilio/serializer-domicilio.dto';

@ApiTags('Domicilio')
@Controller('domicilios')
export class DomicilioController extends BaseController<
  Domicilio,
  CreateDomicilioDto,
  UpdateDomicilioDto
> {
  constructor(protected readonly service: DomicilioService) {
    super(service);
  }

  @Post('cliente/auth')
  @ApiOperation({
    summary:
      'Crear un domicilio para un cliente usando Auth0ID (compatibilidad)',
  })
  @ApiBody({ type: CreateDomicilioWithAuth0IdDto })
  @ApiQuery({ name: 'auth0Id', description: 'Auth0ID del cliente' })
  @ApiResponse({
    status: 201,
    description: 'Domicilio creado correctamente',
    type: SerializerDomicilioDto,
  })
  async createWithAuth0Id(
    @Body() createDomicilioDto: CreateDomicilioWithAuth0IdDto,
    @Query('auth0Id') auth0Id: string,
  ): Promise<SerializerDomicilioDto> {
    return this.service.createWithAuth0Id({ ...createDomicilioDto, auth0Id });
  }

  @Post('cliente')
  @ApiOperation({
    summary: 'Crear un domicilio para un cliente usando clienteId',
  })
  @ApiBody({ type: CreateDomicilioNoClienteIdDto })
  @ApiQuery({ name: 'clienteId', description: 'ID del cliente' })
  @ApiResponse({
    status: 201,
    description: 'Domicilio creado correctamente',
    type: SerializerDomicilioDto,
  })
  async createWithClienteId(
    @Body() createDomicilioDto: CreateDomicilioNoClienteIdDto,
    @Query('clienteId') clienteId: string,
  ): Promise<SerializerDomicilioDto> {
    if (!clienteId) {
      throw new Error('clienteId query param es obligatorio');
    }
    return this.service.createWithClienteId({
      ...createDomicilioDto,
      clienteId,
    });
  }

  @Put(':id/cliente/auth')
  @ApiOperation({
    summary:
      'Actualizar un domicilio de un cliente usando Auth0ID (compatibilidad)',
  })
  @ApiParam({ name: 'id', description: 'ID del domicilio' })
  @ApiQuery({ name: 'auth0Id', description: 'Auth0ID del cliente' })
  @ApiResponse({
    status: 200,
    description: 'Domicilio actualizado correctamente',
    type: SerializerDomicilioDto,
  })
  async updateWithAuth0Id(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateDomicilioDto: UpdateDomicilioDto,
    @Query('auth0Id') auth0Id: string,
  ): Promise<SerializerDomicilioDto> {
    return this.service.updateWithAuth0Id(id, {
      ...updateDomicilioDto,
      auth0Id,
    });
  }

  @Put(':id/cliente')
  @ApiOperation({
    summary: 'Actualizar un domicilio de un cliente usando clienteId',
  })
  @ApiParam({ name: 'id', description: 'ID del domicilio' })
  @ApiQuery({ name: 'clienteId', description: 'ID del cliente' })
  @ApiResponse({
    status: 200,
    description: 'Domicilio actualizado correctamente',
    type: SerializerDomicilioDto,
  })
  async updateWithClienteId(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateDomicilioDto: UpdateDomicilioDto,
    @Query('clienteId') clienteId: string,
  ): Promise<SerializerDomicilioDto> {
    return this.service.updateWithClienteId(id, {
      ...updateDomicilioDto,
      clienteId,
    });
  }

  @Delete(':id/cliente/auth')
  @ApiOperation({
    summary:
      'Eliminar un domicilio de un cliente usando Auth0ID (compatibilidad)',
  })
  @ApiParam({ name: 'id', description: 'ID del domicilio' })
  @ApiQuery({ name: 'auth0Id', description: 'Auth0ID del cliente' })
  @ApiResponse({
    status: 200,
    description: 'Domicilio eliminado correctamente',
  })
  async deleteWithAuth0Id(
    @Param('id', ParseUUIDPipe) id: string,
    @Query('auth0Id') auth0Id: string,
  ): Promise<void> {
    return this.service.softDeleteWithAuth0Id(id, auth0Id);
  }

  @Delete(':id/cliente')
  @ApiOperation({
    summary: 'Eliminar un domicilio de un cliente usando clienteId',
  })
  @ApiParam({ name: 'id', description: 'ID del domicilio' })
  @ApiQuery({ name: 'clienteId', description: 'ID del cliente' })
  @ApiResponse({
    status: 200,
    description: 'Domicilio eliminado correctamente',
  })
  async deleteWithClienteId(
    @Param('id', ParseUUIDPipe) id: string,
    @Query('clienteId') clienteId: string,
  ): Promise<void> {
    return this.service.softDelete(id, clienteId);
  }

  @Get('cliente/auth')
  @ApiOperation({
    summary:
      'Obtener todos los domicilios de un cliente por Auth0ID (compatibilidad)',
  })
  @ApiQuery({ name: 'auth0Id', description: 'Auth0ID del cliente' })
  @ApiResponse({
    status: 200,
    description: 'Domicilios encontrados',
    type: [SerializerDomicilioDto],
  })
  async getByAuth0Id(
    @Query('auth0Id') auth0Id: string,
  ): Promise<SerializerDomicilioDto[]> {
    return this.service.findByAuth0Id(auth0Id);
  }

  @Get('cliente')
  @ApiOperation({
    summary: 'Obtener todos los domicilios de un cliente por clienteId',
  })
  @ApiQuery({ name: 'clienteId', description: 'ID del cliente' })
  @ApiResponse({
    status: 200,
    description: 'Domicilios encontrados',
    type: [SerializerDomicilioDto],
  })
  async getByClienteId(
    @Query('clienteId') clienteId: string,
  ): Promise<SerializerDomicilioDto[]> {
    return this.service.findByClienteId(clienteId);
  }

  @Get('verify/:id/auth')
  @ApiOperation({
    summary:
      'Verificar si un domicilio pertenece a un cliente (compatibilidad)',
  })
  @ApiParam({ name: 'id', description: 'ID del domicilio' })
  @ApiQuery({ name: 'auth0Id', description: 'Auth0ID del cliente' })
  @ApiResponse({ status: 200, description: 'Resultado de la verificación' })
  async verifyOwnershipWithAuth0Id(
    @Param('id', ParseUUIDPipe) id: string,
    @Query('auth0Id') auth0Id: string,
  ): Promise<{ belongs: boolean }> {
    const belongs = await this.service.belongsToCliente(id, auth0Id);
    return { belongs };
  }
  @Get('verify/:id')
  @ApiOperation({ summary: 'Verificar si un domicilio pertenece a un usuario' })
  @ApiParam({ name: 'id', description: 'ID del domicilio' })
  @ApiQuery({ name: 'auth0Id', description: 'Auth0 ID del usuario' })
  @ApiResponse({ status: 200, description: 'Resultado de la verificación' })
  async verifyOwnership(
    @Param('id', ParseUUIDPipe) id: string,
    @Query('auth0Id') auth0Id: string,
  ): Promise<{ valid: boolean }> {
    const belongs = await this.service.belongsToCliente(id, auth0Id);
    return { valid: belongs };
  }
  @Get('formatted/:id')
  @ApiOperation({ summary: 'Obtener domicilio con dirección formateada' })
  @ApiParam({ name: 'id', description: 'ID del domicilio' })
  @ApiResponse({
    status: 200,
    description: 'Domicilio con dirección formateada',
  })
  async getFormattedAddress(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<{ formattedAddress: string }> {
    return this.service.getFormattedAddress(id);
  }
}
