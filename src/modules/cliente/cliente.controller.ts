import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Put,
  Delete,
  Query,
  Patch,
  NotFoundException,
  ParseUUIDPipe,
  Logger,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiQuery,
} from '@nestjs/swagger';
import { ClienteService } from './cliente.service';
import {
  CreateClienteDto,
  UpdateClienteDto,
} from '../../domain/dtos/cliente/cliente.dto';
import { SerializerClienteDto } from 'src/domain/dtos/cliente/cliente-serializer.dto';

@ApiTags('Clientes')
@Controller('clientes')
export class ClienteController {
  private readonly logger = new Logger(ClienteController.name);

  constructor(protected readonly service: ClienteService) {}

  @Get()
  @ApiOperation({ summary: 'Obtener todos los clientes' })
  @ApiResponse({
    status: 200,
    description: 'Lista de clientes',
    type: [SerializerClienteDto],
  })
  async findAll(): Promise<SerializerClienteDto[]> {
    return this.service.findAllActive();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener un cliente por ID' })
  @ApiParam({ name: 'id', description: 'ID del cliente' })
  @ApiResponse({
    status: 200,
    description: 'Cliente encontrado',
    type: SerializerClienteDto,
  })
  @ApiResponse({ status: 404, description: 'Cliente no encontrado' })
  async findOne(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<SerializerClienteDto> {
    return this.service.findOneWithRelations(id);
  }

  @Post()
  @ApiOperation({ summary: 'Crear un nuevo cliente' })
  @ApiResponse({
    status: 201,
    description: 'Cliente creado',
    type: SerializerClienteDto,
  })
  @ApiQuery({
    name: 'usuarioId',
    description: 'ID del usuario a asociar (opcional)',
    required: false,
  })
  async create(
    @Body() dto: CreateClienteDto,
    @Query('usuarioId') usuarioIdQuery?: string,
  ): Promise<SerializerClienteDto> {
    // Si se proporciona usuarioId por query, tiene prioridad sobre el del DTO
    if (usuarioIdQuery) {
      dto.usuarioId = usuarioIdQuery;
      this.logger.log(`Usando usuarioId desde query param: ${usuarioIdQuery}`);
    } else if (dto.usuarioId) {
      this.logger.log(`Usando usuarioId desde body: ${dto.usuarioId}`);
    } else {
      this.logger.log('No se proporcionó usuarioId');
    }

    // Crear el cliente con el usuarioId asignado
    return this.service.createWithUser(dto);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Actualizar un cliente' })
  @ApiParam({ name: 'id', description: 'ID del cliente' })
  @ApiResponse({
    status: 200,
    description: 'Cliente actualizado',
    type: SerializerClienteDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Email duplicado o datos inválidos',
  })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateClienteDto,
  ): Promise<SerializerClienteDto> {
    return this.service.updateWithValidation(id, dto);
  }

  @Get('usuario/:usuarioId')
  @ApiOperation({ summary: 'Obtener un cliente por ID de usuario' })
  @ApiParam({ name: 'usuarioId', description: 'ID del usuario' })
  async findByUsuarioId(@Param('usuarioId') usuarioId: string) {
    return this.service.findByUsuarioId(usuarioId);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Eliminar un cliente' })
  @ApiParam({ name: 'id', description: 'ID del cliente' })
  @ApiResponse({ status: 200, description: 'Cliente eliminado' })
  async remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    await this.service.remove(id);
  }

  @Get('auth/:authId')
  @ApiOperation({ summary: 'Obtener un cliente por su Auth0 ID' })
  @ApiParam({ name: 'authId', description: 'Auth0 ID del usuario' })
  @ApiResponse({
    status: 200,
    description: 'Cliente encontrado',
    type: SerializerClienteDto,
  })
  @ApiResponse({ status: 404, description: 'Cliente no encontrado' })
  async findByAuth0Id(
    @Param('authId') authId: string,
  ): Promise<SerializerClienteDto> {
    const cliente = await this.service.findDtoByAuth0Id(authId);
    if (!cliente) {
      throw new NotFoundException(
        `Cliente con Auth0 ID ${authId} no encontrado`,
      );
    }
    return cliente;
  }

  @Get(':id/pedidos')
  @ApiOperation({ summary: 'Obtener historial de pedidos de un cliente' })
  @ApiParam({ name: 'id', description: 'ID del cliente' })
  @ApiResponse({ status: 200, description: 'Historial de pedidos' })
  async getPedidosHistorial(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.getPedidosHistorial(id);
  }

  @Patch(':id/domicilio/:domicilioId')
  @ApiOperation({
    summary: 'Asignar un domicilio como principal para un cliente',
  })
  @ApiParam({ name: 'id', description: 'ID del cliente' })
  @ApiParam({ name: 'domicilioId', description: 'ID del domicilio a asignar' })
  @ApiResponse({
    status: 200,
    description: 'Domicilio asignado correctamente',
    type: SerializerClienteDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Cliente o domicilio no encontrado',
  })
  @ApiResponse({
    status: 400,
    description: 'El domicilio no pertenece al cliente',
  })
  async asignarDomicilio(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('domicilioId', ParseUUIDPipe) domicilioId: string,
  ): Promise<SerializerClienteDto> {
    return this.service.asignarDomicilio(id, domicilioId);
  }

  @Patch(':id/favoritos/:productoId')
  @ApiOperation({ summary: 'Agregar o quitar producto de favoritos' })
  @ApiParam({ name: 'id', description: 'ID del cliente' })
  @ApiParam({ name: 'productoId', description: 'ID del producto' })
  @ApiQuery({
    name: 'agregar',
    description: 'true para agregar, false para quitar',
    type: Boolean,
  })
  @ApiResponse({
    status: 200,
    description: 'Favorito actualizado',
    type: SerializerClienteDto,
  })
  async toggleFavorito(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('productoId', ParseUUIDPipe) productoId: string,
    @Query('agregar') agregar: boolean,
  ): Promise<SerializerClienteDto> {
    return this.service.toggleProductoFavorito(id, productoId, agregar);
  }
}
