import { Controller, Post, Body, Param, Get, Put, UseGuards, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery, ApiProperty } from '@nestjs/swagger';
import { Pedido } from 'src/domain/entities/pedido.entity';
import { CreatePedidoDto, UpdatePedidoDto } from 'src/domain/dtos/pedido/pedido.dto';
import { PedidoService, AltaPedidoDto, AltaPedidoDetallePedidoDto } from './pedido.service';
import { BaseController } from 'src/common/bases/base.controller';
import { SerializerPedidoDto } from 'src/domain/dtos/pedido/serializer-pedido.dto';
import { ValidacionStockResponseDto } from 'src/domain/dtos/pedido/validacion-stock-response.dto';
import { EstadoPedido } from 'src/domain/enums/estado-pedido.enum';
import { TipoEnvio } from 'src/domain/enums/tipo-envio.enum';
import { FormaPago } from 'src/domain/enums/forma-pago.enum';
import { Roles } from '../auth/decorator/roles.decorator';
import { RolesGuard } from '../auth/decorator/roles.guard';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PedidoCompletoDto } from 'src/domain/dtos/pedido/pedido-completo.dto';
import { 
  QueueStatsDto, 
  QueuePedidoDto, 
  QueueCompleteDto, 
  KitchenCapacityDto, 
  DeliveryForecastDto, 
  HistoricalMetricsDto 
} from 'src/domain/dtos/pedido/queue-stats.dto';

import { MercadoPagoService } from '../mercadopago/mercadopago.service';
import { PreferenceMPDto, CreatePreferenceRequestDto } from 'src/domain/dtos/mercadopago/preference-mp.dto';
import { CarritoUnificadoDto, ValidacionCarritoDto } from 'src/domain/dtos/pedido/carrito-unificado-clean.dto';
import { AltaPedidoDesdeCarritoDto } from 'src/domain/dtos/pedido/alta-pedido-carrito.dto';

// DTO para filtros de pedidos
export class GetPedidosFilterDto {
  clienteId?: string;
  estado?: EstadoPedido;
  fechaDesde?: string;
  fechaHasta?: string;
  tipoEnvio?: TipoEnvio;
  formaPago?: FormaPago;
  page?: number;
  limit?: number;
  sortBy?: string;
  order?: 'ASC' | 'DESC';
}

// DTO para validación de stock
export class ValidarStockDto {
  @ApiProperty({ 
    description: 'Lista de productos a validar', 
    type: [Object],
    example: [
      { idArticuloManufacturado: 'uuid-prod', cantidad: 2 },
      { idArticuloInsumo: 'uuid-insumo', cantidad: 1 },
      { idPromocion: 'uuid-promocion', cantidad: 1 }
    ]
  })
  productos: AltaPedidoDetallePedidoDto[];
}

@ApiTags('Pedido')
@Controller('pedidos')
//@UseGuards(JwtAuthGuard, RolesGuard)
export class PedidoController extends BaseController<Pedido, CreatePedidoDto, UpdatePedidoDto> {
  constructor(
    protected readonly service: PedidoService,
    private readonly mercadoPagoService: MercadoPagoService
  ) {
    super(service);
  }

  @Post('alta')
  @ApiOperation({ summary: 'Crear nuevo pedido' })
  @ApiResponse({ status: 201, description: 'Pedido creado exitosamente', type: SerializerPedidoDto })
  //@Roles('cliente')
  async altaPedido(@Body() altaPedidoDto: AltaPedidoDto): Promise<SerializerPedidoDto> {
    return this.service.altaPedido(altaPedidoDto);
  }

  @Post('validar-stock')
  @ApiOperation({ summary: 'Validar stock antes de crear un pedido' })
  @ApiResponse({ status: 200, description: 'Validación de stock realizada exitosamente', type: ValidacionStockResponseDto })
  @ApiResponse({ status: 400, description: 'Error en la validación de stock' })
  //@Roles('cliente')
  async validarStock(@Body() validarStockDto: ValidarStockDto): Promise<ValidacionStockResponseDto> {
    const validacion = await this.service.validarStockDetallado(validarStockDto.productos);
    
    return {
      esValido: validacion.esValido,
      errores: validacion.errores,
      advertencias: validacion.advertencias,
      mensaje: validacion.esValido 
        ? 'Stock disponible para todos los productos' 
        : 'Algunos productos no tienen stock suficiente'
    };
  }

  @Put(':id/estado/:estado')
  @ApiOperation({ summary: 'Actualizar estado del pedido' })
  @ApiResponse({ status: 200, description: 'Estado actualizado exitosamente', type: SerializerPedidoDto })
  //@Roles('admin', 'empleado')
  async updateEstado(
    @Param('id') id: string,
    @Param('estado') estado: EstadoPedido
  ): Promise<SerializerPedidoDto> {
    return this.service.updateEstado(id, estado);
  }

  @Get('estado/:estado')
  @ApiOperation({ summary: 'Obtener pedidos por estado' })
  @ApiResponse({ status: 200, description: 'Lista de pedidos', type: [SerializerPedidoDto] })
  //@Roles('admin', 'empleado')
  async findAllByEstado(@Param('estado') estado: EstadoPedido): Promise<SerializerPedidoDto[]> {
    return this.service.findAllByEstado(estado);
  }

  @Get('usuario/:auth0Id')
  @ApiOperation({ summary: 'Obtener pedidos por usuario' })
  @ApiResponse({ status: 200, description: 'Lista de pedidos del usuario', type: [SerializerPedidoDto] })
  //@Roles('cliente')
  async findAllByUser(@Param('auth0Id') auth0Id: string): Promise<SerializerPedidoDto[]> {
    return this.service.findAllByUser(auth0Id);
  }

  @Get('cliente/:clienteId')
  @ApiOperation({ summary: 'Obtener pedidos por cliente' })
  @ApiResponse({ status: 200, description: 'Lista de pedidos del cliente', type: [SerializerPedidoDto] })
  //@Roles('admin', 'empleado')
  async findAllByCliente(@Param('clienteId') clienteId: string): Promise<SerializerPedidoDto[]> {
    return this.service.findAllByCliente(clienteId);
  }

  @Get(':id/detalles')
  @ApiOperation({ summary: 'Obtener detalles de un pedido' })
  @ApiResponse({ status: 200, description: 'Detalles del pedido' })
  // @Roles('admin', 'empleado', 'cliente')
  async getDetallesPedido(@Param('id') id: string) {
    return this.service.getDetallesPedido(id);
  }

  @Get(':id/completo')
  @ApiOperation({ summary: 'Obtener pedido completo con todos sus detalles' })
  @ApiResponse({ status: 200, description: 'Pedido encontrado', type: PedidoCompletoDto })
  @ApiResponse({ status: 404, description: 'Pedido no encontrado' })
  async getPedidoCompleto(@Param('id') id: string): Promise<PedidoCompletoDto> {
    return this.service.getPedidoCompleto(id);
  }

  // Sobrescribir el método findAll para agregar filtros
  @Get()
  @ApiOperation({ summary: 'Obtener pedidos con filtros opcionales y paginación' })
  @ApiResponse({ status: 200, description: 'Lista de pedidos con metadatos de paginación' })
  @ApiQuery({ name: 'clienteId', required: false, description: 'ID del cliente' })
  @ApiQuery({ name: 'estado', required: false, enum: EstadoPedido, description: 'Estado del pedido' })
  @ApiQuery({ name: 'fechaDesde', required: false, description: 'Fecha desde (YYYY-MM-DD)' })
  @ApiQuery({ name: 'fechaHasta', required: false, description: 'Fecha hasta (YYYY-MM-DD)' })
  @ApiQuery({ name: 'tipoEnvio', required: false, enum: TipoEnvio, description: 'Tipo de envío' })
  @ApiQuery({ name: 'formaPago', required: false, enum: FormaPago, description: 'Forma de pago' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Número de página (default: 1)' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Elementos por página (default: 10)' })
  @ApiQuery({ name: 'sortBy', required: false, description: 'Campo para ordenar (default: fechaPedido)' })
  @ApiQuery({ name: 'order', required: false, enum: ['ASC', 'DESC'], description: 'Orden (default: DESC)' })
  async findAllWithFilters(@Query() filters: GetPedidosFilterDto) {
    return this.service.findAllWithFilters(filters);
  }

  // =============== ENDPOINTS PARA COLA DE PEDIDOS ===============

  @Get('queue/stats')
  @ApiOperation({ summary: 'Obtener estadísticas de cola de pedidos' })
  @ApiResponse({ status: 200, description: 'Estadísticas de cola obtenidas exitosamente', type: QueueStatsDto })
  //@Roles('admin', 'empleado', 'cocinero')
  async getQueueStats(): Promise<QueueStatsDto> {
    return this.service.getQueueStats();
  }

  @Get('queue/active')
  @ApiOperation({ summary: 'Obtener lista de pedidos activos en cola' })
  @ApiResponse({ status: 200, description: 'Lista de pedidos en cola obtenida exitosamente', type: [QueuePedidoDto] })
  //@Roles('admin', 'empleado', 'cocinero')
  async getQueuePedidos(): Promise<QueuePedidoDto[]> {
    return this.service.getQueuePedidos();
  }

  @Get('queue/complete')
  @ApiOperation({ summary: 'Obtener información completa de cola (estadísticas + pedidos activos)' })
  @ApiResponse({ status: 200, description: 'Información completa de cola obtenida exitosamente', type: QueueCompleteDto })
  //@Roles('admin', 'empleado', 'cocinero')
  async getQueueComplete(): Promise<QueueCompleteDto> {
    return this.service.getQueueComplete();
  }

  @Get('kitchen/capacity')
  @ApiOperation({ summary: 'Obtener información de capacidad de la cocina' })
  @ApiResponse({ status: 200, description: 'Capacidad de cocina obtenida exitosamente', type: KitchenCapacityDto })
  //@Roles('admin', 'empleado', 'cocinero')
  async getKitchenCapacity(): Promise<KitchenCapacityDto> {
    return this.service.getKitchenCapacity();
  }

  @Get('forecast')
  @ApiOperation({ summary: 'Obtener pronóstico de tiempo de entrega para nuevos pedidos' })
  @ApiResponse({ status: 200, description: 'Pronóstico de entrega calculado exitosamente', type: DeliveryForecastDto })
  @ApiQuery({ name: 'productos', required: false, type: Number, description: 'Número de productos en el pedido (default: 1)' })
  @ApiQuery({ name: 'tipoEnvio', required: false, enum: TipoEnvio, description: 'Tipo de envío (default: TAKE_AWAY)' })
  async getDeliveryForecast(
    @Query('productos') numeroProductos: number = 1,
    @Query('tipoEnvio') tipoEnvio: TipoEnvio = TipoEnvio.TAKE_AWAY
  ): Promise<DeliveryForecastDto> {
    return this.service.getDeliveryForecast(numeroProductos, tipoEnvio);
  }

  @Get('metrics/historical')
  @ApiOperation({ summary: 'Obtener métricas históricas de la cocina' })
  @ApiResponse({ status: 200, description: 'Métricas históricas obtenidas exitosamente', type: HistoricalMetricsDto })
  //@Roles('admin', 'empleado')
  async getHistoricalMetrics(): Promise<HistoricalMetricsDto> {
    return this.service.getHistoricalMetrics();
  }

  // =============== ENDPOINTS ESPECÍFICOS PARA CAJERO ===============

  @Get('cajero/pendientes')
  @ApiOperation({ summary: 'Obtener pedidos pendientes para cajero' })
  @ApiResponse({ status: 200, description: 'Lista de pedidos pendientes con detalles', type: [PedidoCompletoDto] })
  //@Roles('cajero', 'admin', 'empleado')
  async getPedidosPendientesCajero(): Promise<PedidoCompletoDto[]> {
    return this.service.getPedidosPendientesCajero();
  }

  @Post(':id/confirmar')
  @ApiOperation({ summary: 'Confirmar pedido (cambiar a PREPARACIÓN y descontar stock)' })
  @ApiResponse({ status: 200, description: 'Pedido confirmado exitosamente', type: SerializerPedidoDto })
  @ApiResponse({ status: 400, description: 'Error al confirmar pedido (stock insuficiente)' })
  //@Roles('cajero', 'admin', 'empleado')
  async confirmarPedido(@Param('id') id: string): Promise<SerializerPedidoDto> {
    return this.service.confirmarPedido(id);
  }

  @Get(':id/validar-confirmacion')
  @ApiOperation({ summary: 'Validar si un pedido puede ser confirmado' })
  @ApiResponse({ status: 200, description: 'Validación de confirmación realizada', type: ValidacionStockResponseDto })
  //@Roles('cajero', 'admin', 'empleado')
  async validarConfirmacionPedido(@Param('id') id: string): Promise<ValidacionStockResponseDto> {
    return this.service.validarConfirmacionPedido(id);
  }

  // =============== NUEVOS ENDPOINTS PARA FUNCIONALIDADES DE DELIVERY ===============

  @Get('pendiente-entrega')
  @ApiOperation({ summary: 'Obtener pedidos en estado PENDIENTE_ENTREGA' })
  @ApiResponse({ status: 200, description: 'Lista de pedidos pendientes de entrega', type: [PedidoCompletoDto] })
  //@Roles('cajero', 'admin', 'empleado')
  async getPedidosPendienteEntrega(): Promise<PedidoCompletoDto[]> {
    return this.service.getPedidosPendienteEntrega();
  }

  @Post(':id/entregar-local')
  @ApiOperation({ summary: 'Marcar pedido como entregado en local (TAKE_AWAY)' })
  @ApiResponse({ status: 200, description: 'Pedido marcado como entregado', type: SerializerPedidoDto })
  @ApiResponse({ status: 400, description: 'Error al entregar pedido' })
  //@Roles('cajero', 'admin', 'empleado')
  async entregarPedidoLocal(@Param('id') id: string): Promise<SerializerPedidoDto> {
    return this.service.entregarPedidoLocal(id);
  }

  @Post(':id/entregar-delivery')
  @ApiOperation({ summary: 'Marcar pedido como entregado a delivery (cambia a EN_CAMINO)' })
  @ApiResponse({ status: 200, description: 'Pedido entregado a delivery', type: SerializerPedidoDto })
  @ApiResponse({ status: 400, description: 'Error al entregar a delivery' })
  //@Roles('cajero', 'admin', 'empleado')
  async entregarPedidoDelivery(@Param('id') id: string): Promise<SerializerPedidoDto> {
    return this.service.entregarPedidoDelivery(id);
  }

  // =============== ENDPOINTS DE MERCADOPAGO ===============

  @Post(':id/pagar')
  @ApiOperation({ 
    summary: 'Crear preferencia de MercadoPago para pagar un pedido',
    description: 'Genera una preferencia de pago en MercadoPago para un pedido específico'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Preferencia de pago creada exitosamente', 
    type: PreferenceMPDto 
  })
  @ApiResponse({ 
    status: 404, 
    description: 'Pedido no encontrado' 
  })
  async pagarPedido(@Param('id') id: string): Promise<PreferenceMPDto> {
    const pedido = await this.service.findOneWithRelations(id, [
      'detallesPedido',
      'detallesPedido.articuloManufacturado',
      'detallesPedido.articuloInsumo',
      'cliente'
    ]);

    if (!pedido) {
      throw new Error('Pedido no encontrado');
    }

    return this.mercadoPagoService.createPreference(pedido);
  }

  @Post('create-preference')
  @ApiOperation({ 
    summary: 'Crear preferencia de MercadoPago desde el carrito',
    description: 'Crea una preferencia de pago en MercadoPago basada en los datos del carrito'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Preferencia creada exitosamente', 
    schema: {
      type: 'object',
      properties: {
        preferenceId: { type: 'string' },
        init_point: { type: 'string' },
        sandbox_init_point: { type: 'string' }
      }
    }
  })
  @ApiResponse({ 
    status: 400, 
    description: 'Error en los datos de entrada' 
  })
  async crearPreferenciaMercadoPago(@Body() pedidoData: any): Promise<any> {
    try {
      console.log('Datos recibidos para preferencia MP:', pedidoData);
      
      // Validar que tenemos los datos necesarios
      if (!pedidoData.total || pedidoData.total <= 0) {
        throw new Error('El total del pedido debe ser mayor a 0');
      }

      if (!pedidoData.productos || !Array.isArray(pedidoData.productos) || pedidoData.productos.length === 0) {
        throw new Error('El pedido debe tener al menos un producto');
      }

      // Crear preferencia usando el servicio de MercadoPago
      const preference = await this.mercadoPagoService.createSimplePreference(
        null, // No tenemos ID de pedido todavía
        pedidoData.total
      );

      // Devolver en el formato que espera el frontend
      return {
        preferenceId: preference.id,
        init_point: preference.init_point,
        sandbox_init_point: preference.sandbox_init_point,
        statusCode: preference.statusCode
      };
    } catch (error) {
      console.error('Error al crear preferencia:', error);
      throw error;
    }
  }

  @Post('validar-carrito')
  @ApiOperation({ summary: 'Validar carrito unificado con todos los tipos de productos' })
  @ApiResponse({ status: 200, description: 'Validación de carrito realizada exitosamente', type: ValidacionCarritoDto })
  @ApiResponse({ status: 400, description: 'Error en la validación del carrito' })
  //@Roles('cliente')
  async validarCarritoUnificado(@Body() carritoDto: CarritoUnificadoDto): Promise<ValidacionCarritoDto> {
    return this.service.validarCarritoUnificado(carritoDto);
  }

  @Post('alta-desde-carrito')
  @ApiOperation({ summary: 'Crear pedido desde carrito unificado' })
  @ApiResponse({ status: 201, description: 'Pedido creado exitosamente desde carrito', type: SerializerPedidoDto })
  @ApiResponse({ status: 400, description: 'Error al crear pedido desde carrito' })
  //@Roles('cliente')
  async altaPedidoDesdeCarrito(@Body() altaPedidoDto: AltaPedidoDesdeCarritoDto): Promise<SerializerPedidoDto> {
    // Convertir carrito a formato de alta de pedido
    const productos = await this.service.convertirCarritoADetallePedido(altaPedidoDto.carrito);
    
    // Convertir la factura al formato correcto
    const facturaConvertida = {
      formaPago: altaPedidoDto.factura.formaPago as any, // Cast temporal hasta que arreglemos los tipos
      ...altaPedidoDto.factura.datosAdicionales
    };
    
    const altaPedidoTransformado: AltaPedidoDto = {
      auth0Id: altaPedidoDto.auth0Id,
      tipoEnvio: altaPedidoDto.tipoEnvio,
      idDomicilioEntrega: altaPedidoDto.idDomicilioEntrega,
      tiempoEstimadoFinalizacion: altaPedidoDto.tiempoEstimadoFinalizacion,
      factura: facturaConvertida,
      productos: productos
    };

    return this.service.altaPedido(altaPedidoTransformado);
  }
}