import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Put,
  Query,
  UseGuards,
  BadRequestException,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiQuery,
  ApiProperty,
  ApiHeader,
} from '@nestjs/swagger';
import { Pedido } from 'src/domain/entities/pedido.entity';
import {
  CreatePedidoDto,
  UpdatePedidoDto,
} from 'src/domain/dtos/pedido/pedido.dto';
import {
  PedidoService,
  AltaPedidoDto,
  AltaPedidoDetallePedidoDto,
} from './pedido.service';
import { AltaPedidoDesdeCarritoDto } from 'src/domain/dtos/pedido/alta-pedido-carrito.dto';
import { BaseController } from 'src/common/bases/base.controller';
import { SerializerPedidoDto } from 'src/domain/dtos/pedido/serializer-pedido.dto';
import { ValidacionStockResponseDto } from 'src/domain/dtos/pedido/validacion-stock-response.dto';
import { EstadoPedido } from 'src/domain/enums/estado-pedido.enum';
import { TipoEnvio } from 'src/domain/enums/tipo-envio.enum';
import { FormaPago } from 'src/domain/enums/forma-pago.enum';
import { SucursalGuard } from 'src/common/guards/sucursal.guard';
import { SucursalId } from 'src/common/decorators/sucursal-id.decorator';
import { SkipSucursal } from 'src/common/decorators/skip-sucursal.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/decorator/roles.guard';
import { Roles } from '../auth/decorator/roles.decorator';
import { ApiBearerAuth } from '@nestjs/swagger';
import { PedidoCompletoDto } from 'src/domain/dtos/pedido/pedido-completo.dto';
import {
  QueueStatsDto,
  QueuePedidoDto,
  KitchenCapacityDto,
  DeliveryForecastDto,
} from 'src/domain/dtos/pedido/queue-stats.dto';

import { MercadoPagoService } from '../mercadopago/mercadopago.service';
import { PreferenceMPDto } from 'src/domain/dtos/mercadopago/preference-mp.dto';
import {
  CarritoUnificadoDto,
  ValidacionCarritoDto,
} from 'src/domain/dtos/pedido/carrito-unificado.dto';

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
  sucursalId?: string; // Agregado para filtro por sucursal
}

// DTO para validación de stock
export class ValidarStockDto {
  @ApiProperty({
    description: 'Lista de productos a validar',
    type: [Object],
    example: [
      { idArticuloManufacturado: 'uuid-prod', cantidad: 2 },
      { idArticuloInsumo: 'uuid-insumo', cantidad: 1 },
      { idPromocion: 'uuid-promocion', cantidad: 1 },
    ],
  })
  productos: AltaPedidoDetallePedidoDto[];
}

interface DatosAdicionalesMercadoPago {
  mpPaymentId?: string | number;
  mpMerchantOrderId?: string | number;
  mpPreferenceId?: string;
  mpPaymentType?: string;
}

@ApiTags('Pedido')
@Controller('pedidos')
@UseGuards(SucursalGuard)
@ApiHeader({
  name: 'X-Sucursal-Id',
  description: 'ID de la sucursal',
  required: true,
})
export class PedidoController extends BaseController<
  Pedido,
  CreatePedidoDto,
  UpdatePedidoDto
> {
  constructor(
    protected readonly service: PedidoService,
    private readonly mercadoPagoService: MercadoPagoService,
  ) {
    super(service);
  }

  @Post('alta')
  @ApiOperation({ summary: 'Crear nuevo pedido en la sucursal' })
  @ApiResponse({
    status: 201,
    description: 'Pedido creado exitosamente',
    type: SerializerPedidoDto,
  })
  async altaPedido(
    @SucursalId() sucursalId: string,
    @Body() altaPedidoDto: AltaPedidoDto,
  ): Promise<SerializerPedidoDto> {
    return this.service.altaPedido(altaPedidoDto, sucursalId);
  }

  @Post('validar-stock')
  @ApiOperation({
    summary: 'Validar stock de productos antes de crear un pedido',
  })
  @ApiResponse({
    status: 200,
    description: 'Validación de stock realizada exitosamente',
    type: ValidacionStockResponseDto,
  })
  async validarStock(
    @SucursalId() sucursalId: string,
    @Body() validarStockDto: ValidarStockDto,
  ): Promise<ValidacionStockResponseDto> {
    const validacion = await this.service.validarStockDetallado(
      validarStockDto.productos,
    );

    return {
      esValido: validacion.esValido,
      errores: validacion.errores,
      advertencias: validacion.advertencias,
      mensaje: validacion.esValido
        ? 'Stock disponible para todos los productos'
        : 'Algunos productos no tienen stock suficiente',
    };
  }

  @Post('validar-carrito')
  @ApiOperation({
    summary:
      'Validar carrito unificado (manufacturados, insumos, promociones) antes de crear pedido',
  })
  @ApiResponse({
    status: 200,
    description: 'Resultado de la validación del carrito',
    type: Object,
  })
  async validarCarrito(
    @SucursalId() sucursalId: string,
    @Body() carrito: CarritoUnificadoDto,
  ): Promise<ValidacionCarritoDto> {
    // sucursalId podría utilizarse más adelante para filtrar stock por sucursal
    return this.service.validarCarritoUnificado(carrito);
  }

  @Put(':id/estado/:estado')
  @ApiOperation({ summary: 'Actualizar estado del pedido' })
  @ApiResponse({
    status: 200,
    description: 'Estado actualizado exitosamente',
    type: SerializerPedidoDto,
  })
  async updateEstado(
    @SucursalId() sucursalId: string,
    @Param('id') id: string,
    @Param('estado') estado: EstadoPedido,
  ): Promise<SerializerPedidoDto> {
    return this.service.updateEstado(id, estado);
  }

  @Get('estado/:estado')
  @ApiOperation({ summary: 'Obtener pedidos por estado' })
  @ApiResponse({
    status: 200,
    description: 'Lista de pedidos',
    type: [SerializerPedidoDto],
  })
  async findAllByEstado(
    @SucursalId() sucursalId: string,
    @Param('estado') estado: EstadoPedido,
  ): Promise<SerializerPedidoDto[]> {
    // TODO: Filtrar por sucursal en el futuro
    return this.service.findAllByEstado(estado);
  }

  @Get('cliente/:clienteId')
  @ApiOperation({ summary: 'Obtener pedidos por cliente' })
  @ApiResponse({
    status: 200,
    description: 'Lista de pedidos del cliente',
    type: [SerializerPedidoDto],
  })
  async findAllByCliente(
    @SucursalId() sucursalId: string,
    @Param('clienteId') clienteId: string,
  ): Promise<SerializerPedidoDto[]> {
    // TODO: Filtrar por sucursal en el futuro
    return this.service.findAllByCliente(clienteId);
  }

  @Get('usuario/:auth0Id')
  @ApiOperation({ summary: 'Obtener pedidos por usuario Auth0 ID' })
  @ApiResponse({
    status: 200,
    description: 'Lista de pedidos del usuario',
    type: [SerializerPedidoDto],
  })
  async findAllByUser(
    @Param('auth0Id') auth0Id: string,
  ): Promise<SerializerPedidoDto[]> {
    return this.service.findAllByUser(auth0Id);
  }

  @Get(':id/completo')
  @SkipSucursal()
  @ApiOperation({
    summary: 'Obtener pedido completo con validación de propietario',
  })
  @ApiResponse({
    status: 200,
    description: 'Pedido encontrado con información de sucursal incluida',
    type: PedidoCompletoDto,
  })
  @ApiQuery({
    name: 'auth0Id',
    description: 'Auth0 ID del usuario propietario',
    required: true,
  })
  async getPedidoCompleto(
    @Param('id') id: string,
    @Query('auth0Id') auth0Id: string,
  ): Promise<PedidoCompletoDto> {
    if (!auth0Id) {
      throw new BadRequestException('auth0Id es requerido');
    }
    return this.service.getPedidoCompletoByUser(id, auth0Id);
  }

  @Get(':id/admin-completo')
  @ApiOperation({
    summary:
      'Obtener pedido completo para administradores (sin validación de propietario)',
  })
  @ApiResponse({
    status: 200,
    description: 'Pedido encontrado con información de sucursal incluida',
    type: PedidoCompletoDto,
  })
  async getPedidoCompletoAdmin(
    @SucursalId() sucursalId: string,
    @Param('id') id: string,
  ): Promise<PedidoCompletoDto> {
    return this.service.getPedidoCompleto(id);
  }

  @Get()
  @ApiOperation({
    summary: 'Obtener pedidos con filtros opcionales y paginación',
  })
  @ApiResponse({
    status: 200,
    description: 'Lista de pedidos con metadatos de paginación',
  })
  @ApiQuery({
    name: 'clienteId',
    required: false,
    description: 'ID del cliente',
  })
  @ApiQuery({
    name: 'estado',
    required: false,
    enum: EstadoPedido,
    description: 'Estado del pedido',
  })
  @ApiQuery({
    name: 'fechaDesde',
    required: false,
    description: 'Fecha desde (YYYY-MM-DD)',
  })
  @ApiQuery({
    name: 'fechaHasta',
    required: false,
    description: 'Fecha hasta (YYYY-MM-DD)',
  })
  @ApiQuery({
    name: 'tipoEnvio',
    required: false,
    enum: TipoEnvio,
    description: 'Tipo de envío',
  })
  @ApiQuery({
    name: 'formaPago',
    required: false,
    enum: FormaPago,
    description: 'Forma de pago',
  })
  @ApiQuery({
    name: 'page',
    required: false,
    type: Number,
    description: 'Número de página (default: 1)',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    description: 'Elementos por página (default: 10)',
  })
  @ApiQuery({
    name: 'sortBy',
    required: false,
    description: 'Campo para ordenar (default: fechaPedido)',
  })
  @ApiQuery({
    name: 'order',
    required: false,
    enum: ['ASC', 'DESC'],
    description: 'Orden (default: DESC)',
  })
  async findAllWithFilters(
    @SucursalId() sucursalId: string,
    @Query() filters: GetPedidosFilterDto,
  ) {
    // Agregar sucursalId a los filtros
    filters.sucursalId = sucursalId;
    return this.service.findAllWithFilters(filters);
  }

  // =============== ENDPOINTS PARA COLA DE PEDIDOS ===============

  @Get('queue/stats')
  @ApiOperation({ summary: 'Obtener estadísticas de cola de pedidos' })
  @ApiResponse({
    status: 200,
    description: 'Estadísticas de cola obtenidas exitosamente',
    type: QueueStatsDto,
  })
  async getQueueStats(
    @SucursalId() _sucursalId: string,
  ): Promise<QueueStatsDto> {
    // TODO: Filtrar por sucursal en el futuro
    return this.service.getQueueStats();
  }

  @Get('queue/active')
  @ApiOperation({ summary: 'Obtener lista de pedidos activos en cola' })
  @ApiResponse({
    status: 200,
    description: 'Lista de pedidos en cola obtenida exitosamente',
    type: [QueuePedidoDto],
  })
  async getQueuePedidos(
    @SucursalId() _sucursalId: string,
  ): Promise<QueuePedidoDto[]> {
    // TODO: Filtrar por sucursal en el futuro
    return this.service.getQueuePedidos();
  }

  @Get('kitchen/capacity')
  @ApiOperation({ summary: 'Obtener información de capacidad de la cocina' })
  @ApiResponse({
    status: 200,
    description: 'Información de capacidad obtenida exitosamente',
    type: KitchenCapacityDto,
  })
  async getKitchenCapacity(
    @SucursalId() _sucursalId: string,
  ): Promise<KitchenCapacityDto> {
    // TODO: Filtrar por sucursal en el futuro
    return this.service.getKitchenCapacity();
  }

  @Get('cajero/pendientes')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('cajero', 'administrador')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Obtener pedidos pendientes para cajero' })
  @ApiResponse({
    status: 200,
    description: 'Lista de pedidos pendientes con detalles',
    type: [PedidoCompletoDto],
  })
  async getPedidosPendientesCajero(
    @SucursalId() sucursalId: string,
  ): Promise<PedidoCompletoDto[]> {
    return this.service.getPedidosPendientesCajero(sucursalId);
  }

  @Post(':id/confirmar')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('cajero', 'administrador')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Confirmar pedido (cambiar a PREPARACIÓN y descontar stock)',
  })
  @ApiResponse({
    status: 200,
    description: 'Pedido confirmado exitosamente',
    type: SerializerPedidoDto,
  })
  async confirmarPedido(
    @SucursalId() sucursalId: string,
    @Param('id') id: string,
  ): Promise<SerializerPedidoDto> {
    return this.service.confirmarPedido(id);
  }

  @Get('pendiente-entrega')
  @ApiOperation({ summary: 'Obtener pedidos en estado PENDIENTE_ENTREGA' })
  @ApiResponse({
    status: 200,
    description: 'Lista de pedidos pendientes de entrega',
    type: [PedidoCompletoDto],
  })
  async getPedidosPendienteEntrega(
    @SucursalId() sucursalId: string,
  ): Promise<PedidoCompletoDto[]> {
    return this.service.getPedidosPendienteEntrega(sucursalId);
  }

  @Get(':id/validar-confirmacion')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('cajero', 'administrador')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Validar si un pedido puede ser confirmado (verificar stock)',
  })
  @ApiResponse({
    status: 200,
    description: 'Validación de confirmación realizada',
    type: Object,
  })
  async validarConfirmacionPedido(
    @SucursalId() sucursalId: string,
    @Param('id') id: string,
  ): Promise<any> {
    return this.service.validarConfirmacionPedido(id);
  }

  @Post(':id/entregar-local')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('cajero', 'administrador')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Marcar pedido como entregado en local (TAKE_AWAY)',
  })
  @ApiResponse({
    status: 200,
    description: 'Pedido marcado como entregado',
    type: SerializerPedidoDto,
  })
  async entregarPedidoLocal(
    @SucursalId() sucursalId: string,
    @Param('id') id: string,
  ): Promise<SerializerPedidoDto> {
    return this.service.entregarPedidoLocal(id);
  }

  // =============== ENDPOINTS DE FORECAST Y CARRITO ===============

  @Get('forecast')
  @ApiOperation({ summary: 'Obtener pronóstico de tiempo de entrega' })
  @ApiResponse({
    status: 200,
    description: 'Pronóstico de entrega obtenido exitosamente',
    type: DeliveryForecastDto,
  })
  @ApiQuery({
    name: 'productos',
    required: false,
    type: Number,
    description: 'Número de productos (default: 1)',
  })
  @ApiQuery({
    name: 'tipoEnvio',
    required: false,
    enum: TipoEnvio,
    description: 'Tipo de envío (default: TAKE_AWAY)',
  })
  async getForecast(
    @SucursalId() sucursalId: string,
    @Query('productos') productos?: number,
    @Query('tipoEnvio') tipoEnvio?: TipoEnvio,
  ): Promise<DeliveryForecastDto> {
    // TODO: Filtrar por sucursal en el futuro
    return this.service.getDeliveryForecast(
      productos || 1,
      tipoEnvio || TipoEnvio.TAKE_AWAY,
    );
  }

  @Post('alta-desde-carrito')
  @ApiOperation({ summary: 'Crear pedido desde carrito unificado' })
  @ApiResponse({
    status: 201,
    description: 'Pedido creado exitosamente desde carrito',
    type: SerializerPedidoDto,
  })
  async altaPedidoDesdeCarrito(
    @SucursalId() sucursalId: string,
    @Body() altaPedidoDto: AltaPedidoDesdeCarritoDto,
  ): Promise<SerializerPedidoDto> {
    // TODO: Implementar filtro por sucursal en el futuro
    // Convertir carrito a formato de alta de pedido normal
    const carritoConvertido = this.service.convertirCarritoADetallePedido(
      altaPedidoDto.carrito,
    );

    const datosAdicionales = altaPedidoDto.factura.datosAdicionales as
      | DatosAdicionalesMercadoPago
      | undefined;

    // Función helper para convertir IDs de Mercado Pago (evita NaN)
    const convertirMpId = (
      valor: string | number | null | undefined,
      prefijo: string,
    ): number | undefined => {
      console.log(
        `🔍 [DEBUG] Convirtiendo valor: "${String(valor)}" (tipo: ${typeof valor}) con prefijo: "${prefijo}"`,
      );

      if (!valor) {
        console.log(`🔍 [DEBUG] Valor es falsy, retornando undefined`);
        return undefined;
      }

      if (typeof valor === 'number') {
        console.log(`🔍 [DEBUG] Valor ya es número: ${valor}`);
        return Number.isFinite(valor) ? valor : undefined;
      }

      let cadena = String(valor);
      if (cadena.startsWith(prefijo)) {
        cadena = cadena.slice(prefijo.length);
      }

      const numero = Number(cadena);
      console.log(
        `🔍 [DEBUG] Valor normalizado convertido a número: ${numero}`,
      );
      return Number.isFinite(numero) ? numero : undefined;
    };

    const altaPedidoNormal: AltaPedidoDto = {
      auth0Id: altaPedidoDto.auth0Id,
      tipoEnvio: altaPedidoDto.tipoEnvio,
      idDomicilioEntrega: altaPedidoDto.idDomicilioEntrega,
      tiempoEstimadoFinalizacion: altaPedidoDto.tiempoEstimadoFinalizacion,
      factura: {
        formaPago: altaPedidoDto.factura.formaPago as FormaPago,
        mpPaymentId: convertirMpId(
          datosAdicionales?.mpPaymentId,
          'MP_HARDCODED_',
        ),
        mpMerchantOrderId: convertirMpId(
          datosAdicionales?.mpMerchantOrderId,
          'MO_',
        ),
        mpPreferenceId: datosAdicionales?.mpPreferenceId,
        mpPaymentType: datosAdicionales?.mpPaymentType,
      },
      productos: carritoConvertido,
    };

    return this.service.altaPedido(altaPedidoNormal, sucursalId);
  }

  @Post('alta-desde-carrito-mercadopago-delivery')
  @ApiOperation({
    summary:
      'Crear pedido desde carrito con Mercado Pago y DELIVERY (simulado)',
  })
  @ApiResponse({
    status: 201,
    description: 'Pedido creado exitosamente con Mercado Pago y DELIVERY',
    type: SerializerPedidoDto,
  })
  async altaPedidoMercadoPagoDelivery(
    @SucursalId() sucursalId: string,
    @Body() altaPedidoDto: AltaPedidoDesdeCarritoDto,
  ): Promise<SerializerPedidoDto> {
    // Validar que sea DELIVERY
    if (altaPedidoDto.tipoEnvio !== TipoEnvio.DELIVERY) {
      throw new BadRequestException(
        'Este endpoint solo acepta pedidos con tipo de envío DELIVERY',
      );
    }

    // Validar que tenga domicilio
    if (!altaPedidoDto.idDomicilioEntrega) {
      throw new BadRequestException(
        'El campo idDomicilioEntrega es obligatorio para DELIVERY',
      );
    }

    // Validar que sea Mercado Pago
    if (altaPedidoDto.factura.formaPago !== 'MERCADO_PAGO') {
      throw new BadRequestException(
        'Este endpoint solo acepta pagos con Mercado Pago',
      );
    }

    const datosAdicionales = altaPedidoDto.factura.datosAdicionales as
      | DatosAdicionalesMercadoPago
      | undefined;

    // Debug: Log de los datos recibidos
    console.log('🔍 [DEBUG] Datos de Mercado Pago recibidos:', {
      datosAdicionales,
      mpPaymentId: datosAdicionales?.mpPaymentId,
      mpMerchantOrderId: datosAdicionales?.mpMerchantOrderId,
      mpPreferenceId: datosAdicionales?.mpPreferenceId,
      mpPaymentType: datosAdicionales?.mpPaymentType,
    });

    // Convertir carrito a formato de alta de pedido normal
    const carritoConvertido = this.service.convertirCarritoADetallePedido(
      altaPedidoDto.carrito,
    );

    // Función helper para convertir IDs de Mercado Pago (evita NaN)
    const convertirMpId = (
      valor: string | number | null | undefined,
      prefijo: string,
    ): number | undefined => {
      console.log(
        `🔍 [DEBUG] Convirtiendo valor: "${String(valor)}" (tipo: ${typeof valor}) con prefijo: "${prefijo}"`,
      );

      if (!valor) {
        console.log(`🔍 [DEBUG] Valor es falsy, retornando undefined`);
        return undefined;
      }

      if (typeof valor === 'number') {
        console.log(`🔍 [DEBUG] Valor ya es número: ${valor}`);
        return Number.isFinite(valor) ? valor : undefined;
      }

      let cadena = String(valor);
      if (cadena.startsWith(prefijo)) {
        cadena = cadena.slice(prefijo.length);
      }

      const numero = Number(cadena);
      console.log(
        `🔍 [DEBUG] Valor normalizado convertido a número: ${numero}`,
      );
      return Number.isFinite(numero) ? numero : undefined;
    };

    const mpPaymentId = convertirMpId(
      datosAdicionales?.mpPaymentId,
      'MP_HARDCODED_',
    );
    const mpMerchantOrderId = convertirMpId(
      datosAdicionales?.mpMerchantOrderId,
      'MO_',
    );

    // Debug: Log de los datos convertidos
    console.log('🔍 [DEBUG] Datos convertidos:', {
      mpPaymentId,
      mpMerchantOrderId,
      mpPreferenceId: datosAdicionales?.mpPreferenceId,
      mpPaymentType: datosAdicionales?.mpPaymentType,
    });

    const altaPedidoNormal: AltaPedidoDto = {
      auth0Id: altaPedidoDto.auth0Id,
      tipoEnvio: altaPedidoDto.tipoEnvio,
      idDomicilioEntrega: altaPedidoDto.idDomicilioEntrega,
      tiempoEstimadoFinalizacion: altaPedidoDto.tiempoEstimadoFinalizacion,
      factura: {
        formaPago: altaPedidoDto.factura.formaPago as FormaPago,
        mpPaymentId,
        mpMerchantOrderId,
        mpPreferenceId: datosAdicionales?.mpPreferenceId,
        mpPaymentType: datosAdicionales?.mpPaymentType,
      },
      productos: carritoConvertido,
    };

    return this.service.altaPedidoMercadoPagoDelivery(
      altaPedidoNormal,
      sucursalId,
    );
  }

  // =============== ENDPOINTS DE MERCADOPAGO ===============

  @Post(':id/pagar')
  @ApiOperation({
    summary: 'Crear preferencia de MercadoPago para pagar un pedido',
    description:
      'Genera una preferencia de pago en MercadoPago para un pedido específico',
  })
  @ApiResponse({
    status: 200,
    description: 'Preferencia de pago creada exitosamente',
    type: PreferenceMPDto,
  })
  async pagarPedido(
    @SucursalId() sucursalId: string,
    @Param('id') id: string,
  ): Promise<PreferenceMPDto> {
    const pedido = await this.service.findOneWithRelations(id, [
      'detallesPedido',
      'detallesPedido.articuloManufacturado',
      'detallesPedido.articuloInsumo',
      'cliente',
    ]);

    if (!pedido) {
      throw new Error('Pedido no encontrado');
    }

    // Usar el método existente del servicio de MercadoPago
    return this.mercadoPagoService.createPreference(pedido);
  }
}
