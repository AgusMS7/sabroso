import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Request,
  HttpCode,
  HttpStatus,
  NotFoundException,
} from '@nestjs/common';
import { DeliveryService } from './delivery.service';
import {
  CreateDeliveryDto,
  UpdateDeliveryDto,
  DeliveryResponseDto,
  AsignarPedidoDeliveryDto,
} from '../../domain/dtos/delivery';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { FlexibleAuthGuard } from '../auth/flexible-auth.guard';

interface AuthenticatedUser {
  sub?: string;
  [key: string]: unknown;
}

interface AuthenticatedRequest {
  user?: AuthenticatedUser;
}

@ApiTags('delivery')
@Controller('delivery')
export class DeliveryController {
  constructor(private readonly deliveryService: DeliveryService) {}

  @Post()
  @ApiOperation({ summary: 'Crear un nuevo delivery' })
  @ApiResponse({
    status: 201,
    description: 'Delivery creado exitosamente',
    type: DeliveryResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Datos inválidos' })
  @ApiResponse({ status: 409, description: 'DNI o email ya existe' })
  async create(
    @Body() createDeliveryDto: CreateDeliveryDto,
  ): Promise<DeliveryResponseDto> {
    return this.deliveryService.create(createDeliveryDto);
  }

  @Get()
  @ApiOperation({ summary: 'Obtener todos los deliveries' })
  @ApiResponse({
    status: 200,
    description: 'Lista de deliveries',
    type: [DeliveryResponseDto],
  })
  async findAll(): Promise<DeliveryResponseDto[]> {
    return this.deliveryService.findAll();
  }

  @Get('disponibles')
  @ApiOperation({ summary: 'Obtener deliveries disponibles' })
  @ApiResponse({
    status: 200,
    description: 'Lista de deliveries disponibles',
    type: [DeliveryResponseDto],
  })
  async findDisponibles(): Promise<DeliveryResponseDto[]> {
    return this.deliveryService.findDisponibles();
  }

  @Get('debug-info')
  @ApiOperation({
    summary: 'Obtener información de debugging de todos los deliveries',
  })
  @ApiResponse({
    status: 200,
    description: 'Lista completa de deliveries con información de usuario',
  })
  async getDebugInfo(): Promise<any[]> {
    return this.deliveryService.getDebugInfo();
  }

  @Post('verificar-o-crear')
  @UseGuards(FlexibleAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary:
      'Verificar delivery del usuario autenticado, creándolo si no existe',
  })
  @ApiResponse({
    status: 200,
    description: 'Delivery verificado/encontrado',
    type: DeliveryResponseDto,
  })
  @ApiResponse({
    status: 201,
    description: 'Delivery creado exitosamente',
    type: DeliveryResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Datos insuficientes para crear delivery',
  })
  async verificarOCrearDelivery(
    @Request() req: AuthenticatedRequest,
  ): Promise<DeliveryResponseDto> {
    console.log('Usuario en verificarOCrearDelivery:', req.user);
    const auth0Id = req.user?.sub;
    if (!auth0Id) {
      throw new NotFoundException('Usuario no autenticado correctamente');
    }
    return this.deliveryService.verificarOCrearDelivery(auth0Id);
  }

  @Get('test-auth')
  @ApiOperation({ summary: 'Probar autenticación JWT' })
  @ApiResponse({ status: 200, description: 'Token válido' })
  testAuth(@Request() req: AuthenticatedRequest): {
    message: string;
    user: AuthenticatedUser | undefined;
  } {
    console.log('Usuario autenticado:', req.user);
    return {
      message: 'Autenticación exitosa',
      user: req.user,
    };
  }

  @Get('perfil')
  @UseGuards(FlexibleAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Obtener perfil del delivery autenticado' })
  @ApiResponse({
    status: 200,
    description: 'Datos del delivery',
    type: DeliveryResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Delivery no encontrado' })
  async getProfile(
    @Request() req: AuthenticatedRequest,
  ): Promise<DeliveryResponseDto> {
    console.log('Usuario en getProfile:', req.user);
    const auth0Id = req.user?.sub;
    if (!auth0Id) {
      throw new NotFoundException('Usuario no autenticado correctamente');
    }
    return this.deliveryService.findByAuth0Id(auth0Id);
  }

  @Get('mis-pedidos')
  @UseGuards(FlexibleAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Obtener pedidos asignados al delivery autenticado',
  })
  @ApiResponse({
    status: 200,
    description: 'Lista de pedidos asignados',
  })
  @ApiResponse({ status: 404, description: 'Delivery no encontrado' })
  async getMisPedidos(@Request() req: AuthenticatedRequest): Promise<any[]> {
    console.log('Usuario en getMisPedidos:', req.user);
    const auth0Id = req.user?.sub;
    if (!auth0Id) {
      throw new NotFoundException('Usuario no autenticado correctamente');
    }
    return this.deliveryService.getPedidosAsignados(auth0Id);
  }

  @Post('asignar-pedido')
  @ApiOperation({ summary: 'Asignar un pedido a un delivery' })
  @ApiResponse({
    status: 200,
    description: 'Pedido asignado exitosamente',
    type: DeliveryResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Error en la asignación' })
  @ApiResponse({ status: 404, description: 'Delivery o pedido no encontrado' })
  async asignarPedido(
    @Body() asignarPedidoDto: AsignarPedidoDeliveryDto,
  ): Promise<DeliveryResponseDto> {
    return this.deliveryService.asignarPedido(asignarPedidoDto);
  }

  @Post('completar-entrega/:pedidoId')
  @UseGuards(FlexibleAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Completar la entrega de un pedido' })
  @ApiResponse({
    status: 200,
    description: 'Entrega completada exitosamente',
  })
  @ApiResponse({ status: 400, description: 'Error al completar la entrega' })
  @ApiResponse({ status: 404, description: 'Pedido no encontrado' })
  async completarEntrega(
    @Param('pedidoId') pedidoId: string,
    @Request() req: AuthenticatedRequest,
  ): Promise<{ message: string }> {
    if (!req.user || !req.user.sub) {
      throw new NotFoundException('Usuario no autenticado correctamente');
    }
    const auth0Id = req.user.sub;
    await this.deliveryService.completarEntrega(pedidoId, auth0Id);
    return { message: 'Entrega completada exitosamente' };
  }

  @Get('usuario/:usuarioId')
  @ApiOperation({ summary: 'Obtener un delivery por ID de usuario' })
  @ApiResponse({
    status: 200,
    description: 'Datos del delivery',
    type: DeliveryResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Delivery no encontrado' })
  async findByUsuarioId(
    @Param('usuarioId') usuarioId: string,
  ): Promise<DeliveryResponseDto> {
    return this.deliveryService.findByUsuarioId(usuarioId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener un delivery por ID' })
  @ApiResponse({
    status: 200,
    description: 'Datos del delivery',
    type: DeliveryResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Delivery no encontrado' })
  async findOne(@Param('id') id: string): Promise<DeliveryResponseDto> {
    return this.deliveryService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar un delivery' })
  @ApiResponse({
    status: 200,
    description: 'Delivery actualizado exitosamente',
    type: DeliveryResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Delivery no encontrado' })
  async update(
    @Param('id') id: string,
    @Body() updateDeliveryDto: UpdateDeliveryDto,
  ): Promise<DeliveryResponseDto> {
    return this.deliveryService.update(id, updateDeliveryDto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Eliminar un delivery' })
  @ApiResponse({
    status: 204,
    description: 'Delivery eliminado exitosamente',
  })
  @ApiResponse({ status: 404, description: 'Delivery no encontrado' })
  async remove(@Param('id') id: string): Promise<void> {
    return this.deliveryService.remove(id);
  }
}
