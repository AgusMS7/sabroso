import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Pedido } from 'src/domain/entities/pedido.entity';
import {
  CreatePedidoDto,
  UpdatePedidoDto,
} from 'src/domain/dtos/pedido/pedido.dto';
import {
  SerializerPedidoDto,
  DetallePedidoItemDto,
} from 'src/domain/dtos/pedido/serializer-pedido.dto';
import { BaseService } from 'src/common/bases/base.service';
import { ErrorManager } from 'src/common/exception/error.manager';
import { DetallePedido } from 'src/domain/entities/detalle-pedido.entity';
import { Domicilio } from 'src/domain/entities/domicilio.entity';
import { DetalleArticuloManufacturado } from 'src/domain/entities/detalle-articulo-manufacturado.entity';
import { EstadoPedido } from 'src/domain/enums/estado-pedido.enum';
import { TipoEnvio } from 'src/domain/enums/tipo-envio.enum';
import { FormaPago } from 'src/domain/enums/forma-pago.enum';
import { TipoPromocion } from 'src/domain/enums/tipo-promocion.enum';
import { ClienteService } from '../cliente/cliente.service';
import { DomicilioService } from '../domicilio/domicilio.service';
import { ArticuloManufacturadoService } from '../articulo-manufacturado/articulo-manufacturado.service';
import { ArticuloInsumoService } from '../articulo-insumo/articulo-insumo.service';
import {
  FacturaService,
  AltaPedidoFacturaDto,
} from '../factura/factura.service';
import { DetallePedidoService } from '../detalle-pedido/detalle-pedido.service';
import { toDto, toDtoList } from 'src/common/util/transform-dto.util';
import { PedidoCompletoDto } from 'src/domain/dtos/pedido/pedido-completo.dto';
import {
  DetallePedidoSimpleDto,
  TipoProductoPedido,
} from 'src/domain/dtos/detalle-pedido/detalle-pedido.dto';
import { FindOptionsWhere, IsNull, MoreThanOrEqual, In } from 'typeorm';
import {
  QueueStatsDto,
  QueuePedidoDto,
  QueueCompleteDto,
  KitchenCapacityDto,
  DeliveryForecastDto,
  HistoricalMetricsDto,
} from 'src/domain/dtos/pedido/queue-stats.dto';
import { Promocion } from 'src/domain/entities/promocion.entity';
import {
  CarritoUnificadoDto,
  ItemCarritoDto,
  TipoItemCarrito,
  ValidacionCarritoDto,
  ItemCarritoDetalleDto,
  DetallePromocionDto,
} from 'src/domain/dtos/pedido/carrito-unificado-clean.dto';

// DTO para alta de detalle de pedido - MEJORADO
export class AltaPedidoDetallePedidoDto {
  idArticuloManufacturado?: string;
  idArticuloInsumo?: string;
  idPromocion?: string;
  cantidad: number;
  tipo?: 'ARTICULO_MANUFACTURADO' | 'ARTICULO_INSUMO' | 'PROMOCION'; // Para facilitar procesamiento
  observaciones?: string; // Campo adicional para observaciones específicas
  detallesPromocion?: DetallePromocionDto[]; // Detalles de artículos en promociones
}

// DTO para alta de pedido
export class AltaPedidoDto {
  auth0Id: string;
  tipoEnvio: TipoEnvio;
  idDomicilioEntrega?: string;
  tiempoEstimadoFinalizacion: number;
  factura: AltaPedidoFacturaDto;
  productos: AltaPedidoDetallePedidoDto[];
}

// DTO para filtros de pedidos
export interface GetPedidosFilterDto {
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

// Respuesta paginada
export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    totalItems: number;
    itemsPerPage: number;
    currentPage: number;
    totalPages: number;
  };
}

// Interfaces para validación detallada de stock
interface ErrorStock {
  idProducto: string;
  nombreProducto: string;
  mensaje: string;
  insumosProblematicos: {
    idInsumo: string;
    nombreInsumo: string;
    stockActual: number;
    stockNecesario: number;
    deficit: number;
  }[];
}

interface AdvertenciaStock {
  idProducto: string;
  nombreProducto: string;
  mensaje: string;
  insumosAdvertencia: {
    idInsumo: string;
    nombreInsumo: string;
    stockActual: number;
    stockMinimo: number;
    stockDespuesUso: number;
  }[];
}

interface ValidacionStockDetallada {
  esValido: boolean;
  errores: ErrorStock[];
  advertencias: AdvertenciaStock[];
}

type DetallePedidoLegacy = DetallePedido & {
  articuloManufacturadoId?: string;
  precioUnitario?: number;
  precio?: number;
};

@Injectable()
export class PedidoService extends BaseService<
  Pedido,
  CreatePedidoDto,
  UpdatePedidoDto
> {
  constructor(
    @InjectRepository(Pedido)
    private readonly pedidoRepository: Repository<Pedido>,

    @InjectRepository(DetallePedido)
    private readonly detallePedidoRepository: Repository<DetallePedido>,

    @InjectRepository(DetalleArticuloManufacturado)
    private readonly detalleArticuloManufacturadoRepository: Repository<DetalleArticuloManufacturado>,

    private readonly clienteService: ClienteService,
    private readonly domicilioService: DomicilioService,
    private readonly articuloManufacturadoService: ArticuloManufacturadoService,
    private readonly articuloInsumoService: ArticuloInsumoService,
    private readonly facturaService: FacturaService,
    private readonly detallePedidoService: DetallePedidoService,
    // private readonly mailService: MailService, // Implementar si es necesario
  ) {
    super(pedidoRepository);
  }

  /**
   * Crear un nuevo pedido (alta)
   * IMPORTANTE: El stock NO se descuenta aquí, solo se valida.
   * El stock se descontará cuando el cajero confirme el pedido.
   */
  async altaPedido(
    altaPedidoDto: AltaPedidoDto,
    sucursalId?: string,
  ): Promise<SerializerPedidoDto> {
    try {
      // Variables para totales
      let total = 0;
      let totalCosto = 0;

      // Obtener y validar detalles
      const detallesPedido = await this.getValidDetallesPedido(
        altaPedidoDto.productos,
      );

      // VALIDAR STOCK ANTES DE CREAR EL PEDIDO
      const stockValidation = await this.validarStockDetallado(
        altaPedidoDto.productos,
      );

      if (!stockValidation.esValido) {
        // Crear mensaje detallado de los problemas de stock
        const mensajesError = stockValidation.errores
          .map((error) => `${error.nombreProducto}: ${error.mensaje}`)
          .join('\n');

        throw new BadRequestException(
          `No se puede crear el pedido debido a problemas de stock:\n${mensajesError}`,
        );
      }

      // Si hay advertencias de stock bajo, las registramos pero continuamos
      if (stockValidation.advertencias.length > 0) {
        console.warn(
          '⚠️ Advertencias de stock:',
          stockValidation.advertencias
            .map((adv) => `${adv.nombreProducto}: ${adv.mensaje}`)
            .join(', '),
        );
      }

      // Calcular totales
      for (const detalle of detallesPedido) {
        total += detalle.subtotal;
        totalCosto += detalle.subtotalCosto;
      }

      // Validar y obtener domicilio si es necesario
      let domicilio: Domicilio | null = null;
      if (
        altaPedidoDto.tipoEnvio !== TipoEnvio.TAKE_AWAY &&
        altaPedidoDto.idDomicilioEntrega
      ) {
        domicilio = await this.domicilioService.findOne(
          altaPedidoDto.idDomicilioEntrega,
        );
      }

      // Obtener cliente
      const cliente = await this.clienteService.findByAuth0Id(
        altaPedidoDto.auth0Id,
      );
      if (!cliente) {
        throw new BadRequestException(
          `No se encontró un cliente con el Auth0Id ${altaPedidoDto.auth0Id}`,
        );
      }

      // Determinar estado inicial según forma de pago
      const estadoInicial =
        altaPedidoDto.factura.formaPago === FormaPago.EFECTIVO
          ? EstadoPedido.PENDIENTE_PAGO
          : EstadoPedido.PAGADO;

      // Calcular hora estimada de finalización
      const tiempoEstimadoMinutos = Number(
        altaPedidoDto.tiempoEstimadoFinalizacion,
      );

      if (isNaN(tiempoEstimadoMinutos) || tiempoEstimadoMinutos <= 0) {
        throw new BadRequestException(
          `El valor de tiempoEstimadoFinalizacion ('${altaPedidoDto.tiempoEstimadoFinalizacion}') no es un número de minutos válido y positivo.`,
        );
      }

      const horaEstimadaFinalizacion = new Date();
      horaEstimadaFinalizacion.setMinutes(
        horaEstimadaFinalizacion.getMinutes() + tiempoEstimadoMinutos,
      );

      if (isNaN(horaEstimadaFinalizacion.getTime())) {
        throw new BadRequestException(
          'Error al calcular la horaEstimadaFinalizacion. Resultó en una fecha inválida.',
        );
      }

      // Validar que todos los valores requeridos estén definidos
      if (!cliente) throw new BadRequestException('Cliente requerido');
      if (!horaEstimadaFinalizacion)
        throw new BadRequestException('Hora estimada requerida');
      if (!altaPedidoDto.tipoEnvio)
        throw new BadRequestException('Tipo de envío requerido');
      if (!altaPedidoDto.factura.formaPago)
        throw new BadRequestException('Forma de pago requerida');
      if (!estadoInicial)
        throw new BadRequestException('Estado inicial requerido');
      if (total === undefined || total === null)
        throw new BadRequestException('Total requerido');
      if (totalCosto === undefined || totalCosto === null)
        throw new BadRequestException('Total costo requerido');
      if (!sucursalId) throw new BadRequestException('Sucursal ID requerido');

      // Crear objeto con valores garantizados
      const pedidoData = {
        cliente: cliente,
        fechaPedido: new Date(),
        horaEstimadaFinalizacion: horaEstimadaFinalizacion,
        tipoEnvio: altaPedidoDto.tipoEnvio,
        formaPago: altaPedidoDto.factura.formaPago,
        totalCosto: Number(totalCosto),
        total: Number(total),
        estado: estadoInicial,
        idSucursal: sucursalId, // Corregir: usar idSucursal en lugar de sucursalId
        ...(domicilio && { domicilioEntrega: domicilio }),
      };

      // Crear pedido con repository.create
      const pedido = this.pedidoRepository.create(pedidoData);

      // Guardar pedido
      const savedPedido = await this.pedidoRepository.save(pedido);

      if (!savedPedido) {
        throw new BadRequestException(
          'Error al crear el pedido, el guardado no retornó un pedido.',
        );
      }

      // Guardar detalles del pedido (SIN restar stock - se hará cuando el cajero confirme)
      for (const detalle of detallesPedido) {
        detalle.pedido = savedPedido;
        await this.detallePedidoRepository.save(detalle);
        // NOTA: Stock se descontará cuando el cajero confirme el pedido
      }

      // Crear factura si no es pago en efectivo
      if (altaPedidoDto.factura.formaPago !== FormaPago.EFECTIVO) {
        await this.facturaService.saveFacturaFromPedidoAlta(
          savedPedido,
          altaPedidoDto.factura,
        );
      }

      // Enviar email (implementar si es necesario)
      /*
      try {
        await this.mailService.sendAltaPedidoEmail(cliente.email, savedPedido);
      } catch (error) {
        console.error('Error enviando email:', error);
      }
      */

      // Transformar a DTO
      return toDto(SerializerPedidoDto, this.mapPedidoToDto(savedPedido));
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error instanceof Error ? error : new Error(String(error));
      }
      console.error('Error detallado en altaPedido:', error);
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Crear pedido con Mercado Pago y DELIVERY (simulado)
   * Este método simula que el pago se realizó correctamente con Mercado Pago
   */
  async altaPedidoMercadoPagoDelivery(
    altaPedidoDto: AltaPedidoDto,
    sucursalId?: string,
  ): Promise<SerializerPedidoDto> {
    try {
      console.log(
        '🚀 [altaPedidoMercadoPagoDelivery] Iniciando creación de pedido con MP y DELIVERY',
      );

      // Variables para totales
      let total = 0;
      let totalCosto = 0;

      // Obtener y validar detalles
      const detallesPedido = await this.getValidDetallesPedido(
        altaPedidoDto.productos,
      );

      // VALIDAR STOCK ANTES DE CREAR EL PEDIDO
      const stockValidation = await this.validarStockDetallado(
        altaPedidoDto.productos,
      );
      if (!stockValidation.esValido) {
        throw new BadRequestException(
          `Stock insuficiente: ${stockValidation.errores
            .map((error) => error.mensaje)
            .join(', ')}`,
        );
      }

      // Calcular totales
      for (const detalle of detallesPedido) {
        total += detalle.subtotal;
        totalCosto += detalle.subtotalCosto;
      }

      // Obtener cliente
      const cliente = await this.clienteService.findByAuth0Id(
        altaPedidoDto.auth0Id,
      );
      if (!cliente) {
        throw new BadRequestException('Cliente no encontrado');
      }

      // Validar sucursalId (siguiendo patrón de altaPedido)
      if (!sucursalId) throw new BadRequestException('Sucursal ID requerido');

      // Obtener domicilio si es DELIVERY
      let domicilioEntrega: Domicilio | null = null;
      if (
        altaPedidoDto.tipoEnvio === TipoEnvio.DELIVERY &&
        altaPedidoDto.idDomicilioEntrega
      ) {
        domicilioEntrega = await this.domicilioService.findOne(
          altaPedidoDto.idDomicilioEntrega,
        );
        if (!domicilioEntrega) {
          throw new BadRequestException('Domicilio de entrega no encontrado');
        }
      }

      // Calcular hora estimada (corregido nombre de campo)
      const horaEstimadaFinalizacion = new Date();
      horaEstimadaFinalizacion.setMinutes(
        horaEstimadaFinalizacion.getMinutes() +
          Number(altaPedidoDto.tiempoEstimadoFinalizacion || 0),
      );

      // Crear pedido con estado PAGADO (simulando pago exitoso) siguiendo el patrón de altaPedido
      const pedidoData = {
        cliente: cliente,
        fechaPedido: new Date(),
        horaEstimadaFinalizacion: horaEstimadaFinalizacion,
        tipoEnvio: altaPedidoDto.tipoEnvio,
        formaPago: altaPedidoDto.factura.formaPago,
        totalCosto: Number(totalCosto),
        total: Number(total),
        estado: EstadoPedido.PENDIENTE_PAGO,
        idSucursal: sucursalId,
        ...(domicilioEntrega && { domicilioEntrega }),
      };

      const pedido = this.pedidoRepository.create(pedidoData);
      const savedPedido = await this.pedidoRepository.save(pedido);
      console.log(
        '✅ [altaPedidoMercadoPagoDelivery] Pedido creado exitosamente:',
        savedPedido.id,
      );

      // Debug: Log de los datos de factura recibidos
      console.log(
        '🔍 [DEBUG] Datos de factura recibidos en servicio:',
        altaPedidoDto.factura,
      );

      // Crear factura con datos de Mercado Pago
      if (altaPedidoDto.factura.formaPago) {
        await this.facturaService.saveFacturaFromPedidoAlta(
          savedPedido,
          altaPedidoDto.factura,
        );
      }

      console.log(
        '✅ [altaPedidoMercadoPagoDelivery] Factura creada exitosamente',
      );

      // Guardar detalles del pedido (SIN restar stock - se hará cuando el cajero confirme)
      for (const detalle of detallesPedido) {
        detalle.pedido = savedPedido;
        await this.detallePedidoRepository.save(detalle);
      }

      // Transformar a DTO
      return toDto(SerializerPedidoDto, this.mapPedidoToDto(savedPedido));
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error instanceof Error ? error : new Error(String(error));
      }
      console.error(
        '❌ [altaPedidoMercadoPagoDelivery] Error detallado:',
        error,
      );
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Validar y construir detalles de pedido
   */
  private async getValidDetallesPedido(
    productos: AltaPedidoDetallePedidoDto[],
  ): Promise<DetallePedido[]> {
    if (!productos?.length) {
      throw new BadRequestException(
        'Debe seleccionar al menos un producto para realizar un pedido.',
      );
    }

    const detallesPedido: DetallePedido[] = [];

    for (const prod of productos) {
      const {
        idArticuloManufacturado,
        idArticuloInsumo,
        idPromocion,
        cantidad,
      } = prod;

      // Validar cantidad
      if (!cantidad || cantidad <= 0) {
        throw new BadRequestException('La cantidad debe ser mayor a cero.');
      }

      // Asegurar que sólo venga 1 tipo de producto por línea
      const tiposInformados = [
        idArticuloManufacturado,
        idArticuloInsumo,
        idPromocion,
      ].filter(Boolean);
      if (tiposInformados.length !== 1) {
        throw new BadRequestException(
          'Cada ítem debe contener exactamente un tipo de producto (manufacturado, insumo o promoción).',
        );
      }

      const detalle = new DetallePedido();
      detalle.cantidad = cantidad;

      /* === ARTÍCULO MANUFACTURADO === */
      if (idArticuloManufacturado) {
        const articulo = await this.articuloManufacturadoService.findOne(
          idArticuloManufacturado,
        );
        detalle.articuloManufacturado = articulo;
        detalle.subtotal = (articulo.precioVenta || 0) * cantidad;
        detalle.subtotalCosto = (articulo.costo || 0) * cantidad;
      }

      /* === ARTÍCULO INSUMO === */
      if (idArticuloInsumo) {
        const insumo =
          await this.articuloInsumoService.findOne(idArticuloInsumo);

        // VALIDAR QUE EL INSUMO NO SEA SOLO PARA ELABORAR
        if (insumo.esParaElaborar) {
          throw new BadRequestException(
            `El insumo "${insumo.denominacion}" es exclusivamente para elaborar y no puede venderse directamente`,
          );
        }

        // VALIDAR QUE TENGA PRECIO DE VENTA
        if (!insumo.precioVenta || insumo.precioVenta <= 0) {
          throw new BadRequestException(
            `El insumo "${insumo.denominacion}" no tiene precio de venta configurado`,
          );
        }

        detalle.articuloInsumo = insumo; // cast para mantener compatibilidad
        detalle.subtotal = Number(insumo.precioVenta) * cantidad;
        detalle.subtotalCosto = Number(insumo.precioCompra) * cantidad;
      }

      /* === PROMOCIÓN === */
      if (idPromocion) {
        const promocionRepo =
          this.detallePedidoRepository.manager.getRepository(Promocion);
        const promocion = await promocionRepo.findOne({
          where: { id: idPromocion },
          // IMPORTANTE: incluir tambien articuloInsumo para que los detalles de insumo no queden nulos
          relations: [
            'detalles',
            'detalles.articuloManufacturado',
            'detalles.articuloInsumo',
          ],
        });
        if (!promocion) {
          throw new NotFoundException(
            `Promoción con ID ${idPromocion} no encontrada`,
          );
        }
        // Debug rápido para detectar detalles sin vínculos
        console.log(
          '[PROMO_DEBUG] Promo',
          promocion.id,
          'detalles:',
          promocion.detalles?.map((d) => ({
            id: d.id,
            cant: d.cantidad,
            manufacturado:
              !!d.articuloManufacturado && d.articuloManufacturado.id,
            insumo: !!d.articuloInsumo && d.articuloInsumo.id,
          })),
        );
        detalle.promocion = promocion;
        // Precio
        const precioPromo = promocion.precioPromocional ?? 0;
        if (precioPromo === 0) {
          // Calcular a partir de artículos si no tiene precio promocional (manufacturados + insumos)
          const totalPromo = promocion.detalles.reduce(
            (acc, d) =>
              acc +
              (d.articuloManufacturado?.precioVenta ||
                d.articuloInsumo?.precioVenta ||
                0) *
                d.cantidad,
            0,
          );
          detalle.subtotal = totalPromo * cantidad;
        } else {
          // Calcular según el tipo de promoción
          if (promocion.tipoPromocion === TipoPromocion.PRECIO_FIJO) {
            detalle.subtotal = Number(precioPromo) * cantidad;
          } else if (promocion.tipoPromocion === TipoPromocion.DESCUENTO) {
            const totalOriginal = promocion.detalles.reduce(
              (acc, d) =>
                acc +
                (d.articuloManufacturado?.precioVenta ||
                  d.articuloInsumo?.precioVenta ||
                  0) *
                  d.cantidad,
              0,
            );
            const porcentajeDescuento = Number(precioPromo);
            const precioConDescuento =
              totalOriginal * (1 - porcentajeDescuento / 100);
            detalle.subtotal = precioConDescuento * cantidad;
          } else {
            detalle.subtotal = Number(precioPromo) * cantidad;
          }
        }
        // Costo = sumatoria de costos de manufacturados (costo) + insumos (precioCompra)
        const totalCostoPromo = promocion.detalles.reduce(
          (acc, d) =>
            acc +
            (d.articuloManufacturado?.costo ||
              d.articuloInsumo?.precioCompra ||
              0) *
              d.cantidad,
          0,
        );
        detalle.subtotalCosto = totalCostoPromo * cantidad;
      }

      detallesPedido.push(detalle);
    }

    return detallesPedido;
  }

  /**
   * Actualizar estado de un pedido
   */
  async updateEstado(
    id: string,
    estado: EstadoPedido,
  ): Promise<SerializerPedidoDto> {
    try {
      const pedido = await this.findOne(id);

      if (!estado) {
        throw new BadRequestException('El estado nuevo no puede ser nulo.');
      }

      const _estadoAnterior = pedido.estado;

      // Manejar según forma de pago
      if (pedido.formaPago === FormaPago.EFECTIVO) {
        await this.updateEstadoEfectivo(estado, pedido);
      } else {
        await this.updateEstadoMercadoPago(estado, pedido);
      }

      // Enviar email (implementar si es necesario)
      /*
      try {
        await this.mailService.sendEmail(
          pedido.cliente.email,
          'Actualización pedido Sabroso',
          `Tu pedido ha cambiado de estado: ${estadoAnterior} -> ${estado}`
        );
      } catch (error) {
        console.error('Error enviando email:', error);
      }
      */

      // Para pedidos cancelados, no buscar el pedido actualizado ya que está soft-deleted
      let updatedPedido: Pedido;
      if (estado === EstadoPedido.CANCELADO) {
        // Usar el pedido actual con el estado actualizado
        pedido.estado = estado;
        updatedPedido = pedido;
      } else {
        // Buscar pedido actualizado para otros estados
        updatedPedido = await this.findOne(id);
      }

      // Transformar a DTO
      return toDto(SerializerPedidoDto, this.mapPedidoToDto(updatedPedido));
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Actualizar estado para pedidos con pago en efectivo
   */
  private async updateEstadoEfectivo(
    newEstado: EstadoPedido,
    pedido: Pedido,
  ): Promise<void> {
    // Validar transición de estado
    this.validateStateTransition(
      pedido.estado,
      newEstado,
      FormaPago.EFECTIVO,
      pedido.tipoEnvio,
    );

    switch (newEstado) {
      case EstadoPedido.PAGADO:
      case EstadoPedido.COMPLETADO:
        pedido.estado = EstadoPedido.COMPLETADO;
        pedido = await this.pedidoRepository.save(pedido);
        await this.facturaService.saveFacturaAfterPagoEfectivo(pedido);
        break;

      case EstadoPedido.PENDIENTE_PAGO:
      case EstadoPedido.PENDIENTE_ENTREGA:
      case EstadoPedido.PREPARACION:
      case EstadoPedido.EN_CAMINO:
        pedido.estado = newEstado;
        await this.pedidoRepository.save(pedido);
        break;

      case EstadoPedido.CANCELADO:
        await this.retornarStock(pedido);
        pedido.estado = newEstado;
        await this.pedidoRepository.softDelete(pedido.id);
        break;

      case EstadoPedido.NOTA_CREDITO:
        await this.retornarStock(pedido);
        pedido.estado = newEstado;
        pedido = await this.pedidoRepository.save(pedido);
        await this.facturaService.crearNotaCredito(pedido);
        break;

      default:
        throw new BadRequestException('Estado inválido');
    }
  }

  /**
   * Actualizar estado para pedidos con pago por MercadoPago
   */
  private async updateEstadoMercadoPago(
    newEstado: EstadoPedido,
    pedido: Pedido,
  ): Promise<void> {
    // Validar transición de estado
    this.validateStateTransition(
      pedido.estado,
      newEstado,
      FormaPago.MERCADO_PAGO,
      pedido.tipoEnvio,
    );

    switch (newEstado) {
      case EstadoPedido.PAGADO:
      case EstadoPedido.PREPARACION:
      case EstadoPedido.PENDIENTE_ENTREGA:
      case EstadoPedido.EN_CAMINO:
      case EstadoPedido.COMPLETADO:
        pedido.estado = newEstado;
        await this.pedidoRepository.save(pedido);
        break;

      case EstadoPedido.NOTA_CREDITO:
        // Devolver stock si el pedido tenía stock descontado
        await this.retornarStock(pedido);
        pedido.estado = newEstado;
        pedido = await this.pedidoRepository.save(pedido);
        await this.facturaService.crearNotaCredito(pedido);
        break;

      case EstadoPedido.PENDIENTE_PAGO:
        throw new BadRequestException(
          'Estado PENDIENTE_PAGO en pedidos de MERCADO_PAGO no implementado a través de método updateEstado.',
        );

      case EstadoPedido.CANCELADO:
        throw new BadRequestException(
          'Estado CANCELADO en pedidos de MERCADO_PAGO no implementado a través de método updateEstado.',
        );

      default:
        throw new BadRequestException('Estado seleccionado inválido.');
    }
  }

  /**
   * Validar transición de estado
   */
  private validateStateTransition(
    currentState: EstadoPedido,
    newState: EstadoPedido,
    formaPago: FormaPago,
    tipoEnvio: TipoEnvio,
  ): void {
    // Esta funci��n simula el comportamiento del método isValidNextState() en Java
    // Aquí se implementarían todas las reglas de validación de transiciones

    // Ejemplo simplificado de validación:
    const validTransitions: Partial<Record<EstadoPedido, EstadoPedido[]>> = {
      [EstadoPedido.PENDIENTE_PAGO]: [
        EstadoPedido.PAGADO,
        EstadoPedido.CANCELADO,
      ],
      [EstadoPedido.PAGADO]: [
        EstadoPedido.PREPARACION,
        EstadoPedido.NOTA_CREDITO,
      ],
      [EstadoPedido.PREPARACION]: [EstadoPedido.PENDIENTE_ENTREGA],
      [EstadoPedido.PENDIENTE_ENTREGA]: [
        EstadoPedido.EN_CAMINO,
        EstadoPedido.COMPLETADO,
      ],
      [EstadoPedido.EN_CAMINO]: [EstadoPedido.COMPLETADO],
      [EstadoPedido.COMPLETADO]: [EstadoPedido.NOTA_CREDITO],
    };

    const isValid = validTransitions[currentState]?.includes(newState);

    if (!isValid) {
      throw new BadRequestException(
        `${currentState} -> ${newState} es una transición de estados inválida para pedidos con forma de pago ${formaPago}`,
      );
    }

    // Validaciones específicas por tipo de envío
    if (
      tipoEnvio === TipoEnvio.TAKE_AWAY &&
      newState === EstadoPedido.EN_CAMINO
    ) {
      throw new BadRequestException(
        `${currentState} -> ${newState} es una transición de estados inválida en pedidos TAKE_AWAY`,
      );
    }

    if (
      tipoEnvio === TipoEnvio.DELIVERY &&
      currentState === EstadoPedido.PENDIENTE_ENTREGA &&
      (newState === EstadoPedido.PAGADO || newState === EstadoPedido.COMPLETADO)
    ) {
      throw new BadRequestException(
        `${currentState} -> ${newState} es una transición de estados inválida en pedidos DELIVERY`,
      );
    }
  }

  /**
   * Buscar todos los pedidos, filtrados por estado opcionalmente
   */
  async findAllByEstado(estado?: EstadoPedido): Promise<SerializerPedidoDto[]> {
    try {
      let pedidos: Pedido[];

      if (estado) {
        pedidos = await this.pedidoRepository.find({
          where: { estado },
          relations: ['cliente', 'domicilioEntrega'],
        });
      } else {
        pedidos = await this.pedidoRepository.find({
          relations: ['cliente', 'domicilioEntrega'],
        });
      }

      // Transformar a DTOs
      return toDtoList(
        SerializerPedidoDto,
        pedidos.map((p) => this.mapPedidoToDto(p)),
      );
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Validar stock para productos de un pedido
   */
  async validarStock(
    productos: AltaPedidoDetallePedidoDto[],
  ): Promise<boolean> {
    try {
      console.log(
        `📦 Validando stock rápido para ${productos.length} productos`,
      );

      const productosEntity = await this.getValidDetallesPedido(productos);

      for (const detallePedido of productosEntity) {
        const resultado = await this.validarStockUnProducto(detallePedido);
        if (!resultado.tieneStock) {
          console.log(`❌ Stock insuficiente detectado para producto`);
          return false;
        }
      }

      console.log(`✅ Stock suficiente para todos los productos`);
      return true;
    } catch (error) {
      console.error('❌ Error en validación de stock:', error);
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Validar stock con información detallada de problemas y advertencias
   */
  async validarStockDetallado(
    productos: AltaPedidoDetallePedidoDto[],
  ): Promise<ValidacionStockDetallada> {
    try {
      const validacion: ValidacionStockDetallada = {
        esValido: true,
        errores: [],
        advertencias: [],
      };

      const productosEntity = await this.getValidDetallesPedido(productos);

      for (const detallePedido of productosEntity) {
        const resultadoProducto =
          await this.validarStockUnProducto(detallePedido);

        if (!resultadoProducto.tieneStock) {
          validacion.esValido = false;
          validacion.errores.push(resultadoProducto.error!);
        }

        if (resultadoProducto.advertencia) {
          validacion.advertencias.push(resultadoProducto.advertencia);
        }
      }

      return validacion;
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Validar stock para un producto específico con información detallada
   */
  private async validarStockUnProducto(detallePedido: DetallePedido): Promise<{
    tieneStock: boolean;
    error?: ErrorStock;
    advertencia?: AdvertenciaStock;
  }> {
    try {
      // === Si es Artículo Manufacturado ===
      if (detallePedido.articuloManufacturado) {
        return this.validarStockArticuloManufacturado(detallePedido);
      }

      // === Si es Artículo Insumo ===
      if (detallePedido.articuloInsumo) {
        const insumo = detallePedido.articuloInsumo;
        const stockActual = insumo.stockActual;
        const cantidadNecesaria = detallePedido.cantidad;
        const stockDespuesUso = stockActual - cantidadNecesaria;

        const resultado: {
          tieneStock: boolean;
          error?: ErrorStock;
          advertencia?: AdvertenciaStock;
        } = { tieneStock: stockActual >= cantidadNecesaria };

        if (stockActual < cantidadNecesaria) {
          resultado.tieneStock = false;
          resultado.error = {
            idProducto: insumo.id,
            nombreProducto: insumo.denominacion,
            mensaje: `Stock insuficiente para el insumo.`,
            insumosProblematicos: [
              {
                idInsumo: insumo.id,
                nombreInsumo: insumo.denominacion,
                stockActual,
                stockNecesario: cantidadNecesaria,
                deficit: cantidadNecesaria - stockActual,
              },
            ],
          };
        } else if (stockDespuesUso < insumo.stockMinimo) {
          resultado.advertencia = {
            idProducto: insumo.id,
            nombreProducto: insumo.denominacion,
            mensaje: `El stock quedará por debajo del mínimo luego de esta venta.`,
            insumosAdvertencia: [
              {
                idInsumo: insumo.id,
                nombreInsumo: insumo.denominacion,
                stockActual,
                stockMinimo: insumo.stockMinimo,
                stockDespuesUso,
              },
            ],
          };
        }
        return resultado;
      }

      // === Si es Promoción ===
      if (detallePedido.promocion) {
        // Validar que la promoción tenga detalles cargados
        if (
          !detallePedido.promocion.detalles ||
          !Array.isArray(detallePedido.promocion.detalles)
        ) {
          return {
            tieneStock: false,
            error: {
              idProducto: detallePedido.promocion.id,
              nombreProducto: detallePedido.promocion.denominacion,
              mensaje: `La promoción no tiene detalles válidos configurados.`,
              insumosProblematicos: [],
            },
          };
        }

        if (detallePedido.promocion.detalles.length === 0) {
          return {
            tieneStock: false,
            error: {
              idProducto: detallePedido.promocion.id,
              nombreProducto: detallePedido.promocion.denominacion,
              mensaje: `La promoción no tiene artículos configurados.`,
              insumosProblematicos: [],
            },
          };
        }

        // Validar cada artículo manufacturado incluido en la promo
        let esValido = true;
        const errores: ErrorStock[] = [];
        const advertencias: AdvertenciaStock[] = [];

        for (const det of detallePedido.promocion.detalles) {
          // Caso 1: Artículo manufacturado
          if (det.articuloManufacturado) {
            const detalleTemp = new DetallePedido();
            detalleTemp.articuloManufacturado = det.articuloManufacturado;
            detalleTemp.cantidad = det.cantidad * detallePedido.cantidad; // multiplicar por cantidad de promos
            const res =
              await this.validarStockArticuloManufacturado(detalleTemp);
            if (!res.tieneStock) {
              esValido = false;
              errores.push(res.error as ErrorStock);
            }
            if (res.advertencia) advertencias.push(res.advertencia);
            continue;
          }
          // Caso 2: Artículo insumo directo (vendible)
          if (det.articuloInsumo) {
            const insumo = det.articuloInsumo;
            const cantidadTotal = det.cantidad * detallePedido.cantidad; // total por promos solicitadas
            const stockActual = insumo.stockActual ?? 0;
            const stockDespues = stockActual - cantidadTotal;
            if (stockActual < cantidadTotal) {
              esValido = false;
              errores.push({
                idProducto: detallePedido.promocion.id,
                nombreProducto: detallePedido.promocion.denominacion,
                mensaje: `Insumo insuficiente: ${insumo.denominacion} (req: ${cantidadTotal}, disp: ${stockActual})`,
                insumosProblematicos: [
                  {
                    idInsumo: insumo.id,
                    nombreInsumo: insumo.denominacion,
                    stockActual,
                    stockNecesario: cantidadTotal,
                    deficit: cantidadTotal - stockActual,
                  },
                ],
              });
            } else if (
              insumo.stockMinimo !== undefined &&
              stockDespues < insumo.stockMinimo
            ) {
              advertencias.push({
                idProducto: detallePedido.promocion.id,
                nombreProducto: detallePedido.promocion.denominacion,
                mensaje: `Insumo quedará por debajo del stock mínimo: ${insumo.denominacion}`,
                insumosAdvertencia: [
                  {
                    idInsumo: insumo.id,
                    nombreInsumo: insumo.denominacion,
                    stockActual,
                    stockMinimo: insumo.stockMinimo,
                    stockDespuesUso: stockDespues,
                  },
                ],
              });
            }
            continue;
          }
          // Caso 3: Detalle sin referencias válidas
          esValido = false;
          errores.push({
            idProducto: detallePedido.promocion.id,
            nombreProducto: detallePedido.promocion.denominacion,
            mensaje: `Detalle de promoción sin artículo válido (ni manufacturado ni insumo)`,
            insumosProblematicos: [],
          });
        }

        return {
          tieneStock: esValido,
          error: errores.length ? errores[0] : undefined, // devolvemos primer error para simplicidad
          advertencia: advertencias.length ? advertencias[0] : undefined,
        };
      }

      throw new BadRequestException(
        'El detalle no contiene un producto válido.',
      );
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  // Auxiliar para validar stock de un Artículo Manufacturado
  private async validarStockArticuloManufacturado(
    detallePedido: DetallePedido,
  ): Promise<{
    tieneStock: boolean;
    error?: ErrorStock;
    advertencia?: AdvertenciaStock;
  }> {
    // Obtenemos ingredientes
    const ingredientes = await this.detalleArticuloManufacturadoRepository.find(
      {
        where: {
          articuloManufacturado: { id: detallePedido.articuloManufacturado.id },
        },
        relations: [
          'articuloInsumo',
          'articuloInsumo.rubroArticulo',
          'articuloInsumo.unidadMedida',
        ],
      },
    );

    const insumosProblematicos: ErrorStock['insumosProblematicos'] = [];
    const insumosAdvertencia: (AdvertenciaStock['insumosAdvertencia'][number] & {
      motivo?: string;
    })[] = [];
    let tieneStock = true;

    for (const ingrediente of ingredientes) {
      const insumo = ingrediente.articuloInsumo;
      const stockActual = insumo.stockActual;
      const cantidadNecesaria = ingrediente.cantidad * detallePedido.cantidad;
      const stockDespuesUso = stockActual - cantidadNecesaria;

      // Advertencia si ya está por debajo del mínimo antes de consumir
      if (stockActual < insumo.stockMinimo) {
        insumosAdvertencia.push({
          idInsumo: insumo.id,
          nombreInsumo: insumo.denominacion,
          stockActual,
          stockMinimo: insumo.stockMinimo,
          stockDespuesUso: stockDespuesUso,
          motivo: 'STOCK_ACTUAL_DEBAJO_MINIMO',
        });
      }

      if (stockActual < cantidadNecesaria) {
        tieneStock = false;
        insumosProblematicos.push({
          idInsumo: insumo.id,
          nombreInsumo: insumo.denominacion,
          stockActual,
          stockNecesario: cantidadNecesaria,
          deficit: cantidadNecesaria - stockActual,
        });
      } else if (stockDespuesUso < insumo.stockMinimo) {
        insumosAdvertencia.push({
          idInsumo: insumo.id,
          nombreInsumo: insumo.denominacion,
          stockActual,
          stockMinimo: insumo.stockMinimo,
          stockDespuesUso,
        });
      }
    }

    const resultado: {
      tieneStock: boolean;
      error?: ErrorStock;
      advertencia?: AdvertenciaStock;
    } = { tieneStock };
    if (!tieneStock) {
      resultado.error = {
        idProducto: detallePedido.articuloManufacturado.id,
        nombreProducto: detallePedido.articuloManufacturado.denominacion,
        mensaje: `Stock insuficiente.`,
        insumosProblematicos,
      };
    }
    if (insumosAdvertencia.length > 0) {
      resultado.advertencia = {
        idProducto: detallePedido.articuloManufacturado.id,
        nombreProducto: detallePedido.articuloManufacturado.denominacion,
        mensaje: `Algunos insumos quedarán por debajo del mínimo.`,
        insumosAdvertencia,
      };
    }

    return resultado;
  }

  /**
   * Verificar si un pedido tiene stock descontado
   * Solo los pedidos confirmados (PREPARACION o posterior) tienen stock descontado
   */
  private tieneStockDescontado(estado: EstadoPedido): boolean {
    const estadosConStockDescontado = [
      EstadoPedido.PREPARACION,
      EstadoPedido.PENDIENTE_ENTREGA,
      EstadoPedido.EN_CAMINO,
      EstadoPedido.COMPLETADO,
    ];
    return estadosConStockDescontado.includes(estado);
  }

  /**
   * Devolver stock de artículos de un pedido
   * Solo devuelve stock si el pedido había sido confirmado anteriormente
   */
  private async retornarStock(pedido: Pedido): Promise<void> {
    // Solo devolver stock si el pedido tenía stock descontado
    if (!this.tieneStockDescontado(pedido.estado)) {
      console.log(
        `⚠️ No se devuelve stock para pedido ${pedido.id} en estado ${pedido.estado} - Stock no había sido descontado`,
      );
      return;
    }

    console.log(
      `🔄 Devolviendo stock para pedido ${pedido.id} en estado ${pedido.estado}`,
    );

    const detallesPedidos = await this.detallePedidoRepository.find({
      where: { pedido: { id: pedido.id } },
      relations: [
        'articuloManufacturado',
        'articuloInsumo',
        'promocion',
        'promocion.detalles',
        'promocion.detalles.articuloManufacturado',
      ],
    });

    for (const det of detallesPedidos) {
      if (det.articuloManufacturado) {
        await this.articuloInsumoService.retornarStock(det);
      } else if (det.articuloInsumo) {
        // Devolver stock al insumo directamente
        await this.articuloInsumoService.updateStock(
          det.articuloInsumo.id,
          det.cantidad,
        );
      } else if (det.promocion) {
        for (const dp of det.promocion.detalles) {
          // Si el detalle corresponde a manufacturado, devolver stock de insumos componentes
          if (dp.articuloManufacturado) {
            const detTemp = new DetallePedido();
            detTemp.articuloManufacturado = dp.articuloManufacturado;
            detTemp.cantidad = dp.cantidad * det.cantidad;
            await this.articuloInsumoService.retornarStock(detTemp);
          } else if (dp.articuloInsumo) {
            // Si es un insumo vendible, simplemente reponer su stock directo
            const insumo = dp.articuloInsumo;
            await this.articuloInsumoService.updateStock(
              insumo.id,
              dp.cantidad * det.cantidad,
            );
          }
        }
      }
    }
  }

  /**
   * Obtener detalles de un pedido
   */
  async getDetallesPedido(pedidoId: string): Promise<DetallePedidoSimpleDto[]> {
    try {
      const _pedido = await this.findOne(pedidoId);

      const detalles = await this.detallePedidoRepository.find({
        where: { pedido: { id: pedidoId } },
        relations: [
          'articuloManufacturado',
          'articuloInsumo',
          'promocion',
          'promocion.detalles',
          'promocion.detalles.articuloManufacturado',
          'promocion.detalles.articuloInsumo',
        ],
      });

      // 🔍 Debug: Log para verificar si se cargan las relaciones
      console.log('🔍 DEBUG - Detalles encontrados:', detalles.length);
      detalles.forEach((detalle, index) => {
        if (detalle.promocion) {
          console.log(`🔍 DEBUG - Detalle ${index} tiene promoción:`, {
            promocionId: detalle.promocion.id,
            promocionDenominacion: detalle.promocion.denominacion,
            tieneDetalles: !!detalle.promocion.detalles,
            cantidadDetalles: detalle.promocion.detalles?.length || 0,
          });
        }
      });

      // Transformar a DTOs usando class-transformer
      return detalles.map((detalle) => {
        const dto = new DetallePedidoSimpleDto();
        dto.id = detalle.id;
        dto.cantidad = detalle.cantidad;
        dto.subtotal = detalle.subtotal;
        dto.subtotalCosto = detalle.subtotalCosto;

        // Determinar tipo de producto y mapear datos
        if (detalle.articuloManufacturado) {
          dto.tipoProducto = TipoProductoPedido.ARTICULO_MANUFACTURADO;
          dto.articuloManufacturado = {
            id: detalle.articuloManufacturado.id,
            denominacion: detalle.articuloManufacturado.denominacion,
            precioVenta: detalle.articuloManufacturado.precioVenta || 0,
            urlImagen: detalle.articuloManufacturado.urlImagen || undefined,
          };
        } else if (detalle.articuloInsumo) {
          dto.tipoProducto = TipoProductoPedido.ARTICULO_INSUMO;
          dto.articuloInsumo = {
            id: detalle.articuloInsumo.id,
            denominacion: detalle.articuloInsumo.denominacion,
            precioCompra: detalle.articuloInsumo.precioCompra,
          };
        } else if (detalle.promocion) {
          dto.tipoProducto = TipoProductoPedido.PROMOCION;
          dto.promocion = {
            id: detalle.promocion.id,
            denominacion: detalle.promocion.denominacion,
            precioPromocional: detalle.promocion.precioPromocional || 0,
            urlImagen: detalle.promocion.urlImagen || undefined,
            // ✨ NUEVO: Incluir detalles de productos en la promoción
            detalles:
              detalle.promocion.detalles?.map((promoDetalle) => ({
                cantidad: promoDetalle.cantidad,
                articuloManufacturado: promoDetalle.articuloManufacturado
                  ? {
                      id: promoDetalle.articuloManufacturado.id,
                      denominacion:
                        promoDetalle.articuloManufacturado.denominacion,
                      precioVenta:
                        promoDetalle.articuloManufacturado.precioVenta || 0,
                      urlImagen:
                        promoDetalle.articuloManufacturado.urlImagen ||
                        undefined,
                    }
                  : undefined,
                articuloInsumo: promoDetalle.articuloInsumo
                  ? {
                      id: promoDetalle.articuloInsumo.id,
                      denominacion: promoDetalle.articuloInsumo.denominacion,
                      precioCompra: promoDetalle.articuloInsumo.precioCompra,
                    }
                  : undefined,
              })) || [],
          };
        } else {
          // ⚠️ DETALLE SIN PRODUCTO ASOCIADO - ESTO ES UN ERROR DE DATOS
          console.error(
            `❌ Detalle de pedido sin producto asociado: ${detalle.id} en pedido ${pedidoId}`,
          );

          // Intentar recuperar información desde el campo articuloManufacturadoId si existe
          // Esto es para casos legacy donde puede haber quedado la referencia
          const detalleLegacy = detalle as DetallePedidoLegacy;
          if (detalleLegacy.articuloManufacturadoId) {
            console.log(
              `🔄 Intentando recuperar artículo manufacturado por ID: ${detalleLegacy.articuloManufacturadoId}`,
            );
            // Este caso se manejará con una migración de datos por separado
          }

          // Por ahora, crear un detalle genérico para no romper el flujo
          dto.tipoProducto = TipoProductoPedido.ARTICULO_MANUFACTURADO;
          dto.articuloManufacturado = {
            id: 'producto-no-encontrado',
            denominacion: 'Producto no identificado',
            precioVenta: dto.subtotal / dto.cantidad,
            urlImagen: undefined,
          };
        }

        return dto;
      });
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Buscar pedidos por usuario (Auth0Id)
   */
  async findAllByUser(auth0Id: string): Promise<SerializerPedidoDto[]> {
    try {
      if (!auth0Id) {
        throw new BadRequestException('Debe proporcionar un Auth0Id.');
      }

      const pedidos = await this.pedidoRepository
        .createQueryBuilder('pedido')
        .leftJoinAndSelect('pedido.cliente', 'cliente')
        .innerJoin('cliente.usuario', 'usuario')
        .where('usuario.auth0Id = :auth0Id', { auth0Id })
        .leftJoinAndSelect('pedido.domicilioEntrega', 'domicilioEntrega')
        // Añadimos los joins para cargar los detalles del pedido y sus artículos manufacturados
        .leftJoinAndSelect('pedido.detallesPedido', 'detallePedido')
        .leftJoinAndSelect(
          'detallePedido.articuloManufacturado',
          'articuloManufacturado',
        )
        .leftJoinAndSelect('detallePedido.articuloInsumo', 'articuloInsumo')
        .leftJoinAndSelect('detallePedido.promocion', 'promocion')
        // Si también necesitas cargar articuloInsumo en los detalles:
        // .leftJoinAndSelect('detallePedido.articuloInsumo', 'articuloInsumo')
        .orderBy('pedido.fechaPedido', 'DESC')
        .addOrderBy('detallePedido.createdAt', 'ASC') // Opcional: para ordenar los detalles
        .getMany();

      if (!pedidos || pedidos.length === 0) {
        return [];
      }

      return toDtoList(
        SerializerPedidoDto,
        pedidos.map((p) => this.mapPedidoToDto(p)),
      );
    } catch (error) {
      console.error(
        `Error detallado en findAllByUser para auth0Id ${auth0Id}:`,
        error,
      );
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  async findAllByCliente(clienteId: string): Promise<SerializerPedidoDto[]> {
    try {
      // Usar relación correcta en el where
      const pedidos = await this.pedidoRepository.find({
        where: {
          cliente: { id: clienteId },
        },
        relations: [
          'domicilioEntrega',
          'cliente',
          'detallesPedido',
          'detallesPedido.articuloManufacturado',
          'detallesPedido.articuloInsumo',
          'detallesPedido.promocion',
        ],
        order: { fechaPedido: 'DESC' },
      });

      return pedidos.map((p) => this.mapPedidoToDto(p));
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Buscar un pedido con relaciones específicas
   */
  async findOneWithRelations(
    id: string,
    relations: string[],
  ): Promise<Pedido | null> {
    try {
      return await this.pedidoRepository.findOne({
        where: { id, deletedAt: IsNull() },
        relations: relations,
      });
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Mapear pedido a DTO
   */
  private mapPedidoToDto(pedido: Pedido): SerializerPedidoDto {
    const dto = new SerializerPedidoDto();

    dto.id = pedido.id;
    dto.estado = pedido.estado;
    dto.total = pedido.total;
    dto.totalCosto = pedido.totalCosto || 0; // Agregar campo faltante
    dto.fechaPedido = new Date(pedido.fechaPedido);
    dto.horaEstimadaFinalizacion = new Date(pedido.horaEstimadaFinalizacion);
    dto.tipoEnvio = pedido.tipoEnvio;
    dto.formaPago = pedido.formaPago;
    dto.createdAt = new Date(pedido.createdAt as string | Date);
    dto.updatedAt = new Date(pedido.updatedAt as string | Date);

    if (pedido.domicilioEntrega) {
      dto.domicilioEntrega = {
        id: pedido.domicilioEntrega.id,
        calle: pedido.domicilioEntrega.calle,
      };
    }

    if (pedido.cliente) {
      dto.cliente = {
        id: pedido.cliente.id,
        nombre: pedido.cliente.nombre || 'Cliente',
      };
    }

    if (pedido.detallesPedido && pedido.detallesPedido.length > 0) {
      dto.detalles = pedido.detallesPedido.map((detalle) => {
        const detalleDto = new DetallePedidoItemDto();
        detalleDto.id = detalle.id;
        detalleDto.cantidad = detalle.cantidad;
        detalleDto.subtotal = detalle.subtotal;
        if (detalle.articuloManufacturado) {
          detalleDto.articuloManufacturado = {
            id: detalle.articuloManufacturado.id,
            denominacion: detalle.articuloManufacturado.denominacion,
            precioVenta:
              detalle.articuloManufacturado.precioVenta !== undefined &&
              detalle.articuloManufacturado.precioVenta !== null
                ? Number(detalle.articuloManufacturado.precioVenta)
                : 0,
          };
        }
        if (detalle.articuloInsumo) {
          detalleDto.articuloInsumo = {
            id: detalle.articuloInsumo.id,
            denominacion: detalle.articuloInsumo.denominacion,
            precioVenta:
              detalle.articuloInsumo.precioVenta ??
              detalle.articuloInsumo.precioCompra,
          };
        }
        if (detalle.promocion) {
          detalleDto.promocion = {
            id: detalle.promocion.id,
            denominacion: detalle.promocion.denominacion,
            precioPromocional: detalle.promocion.precioPromocional ?? 0,
          };
        }
        return detalleDto;
      });
    } else {
      dto.detalles = [];
    }
    return dto;
  }

  /**
   * Obtiene un pedido completo con todos sus detalles y relaciones
   */
  async getPedidoCompleto(id: string): Promise<PedidoCompletoDto> {
    try {
      const pedido = await this.pedidoRepository.findOne({
        where: { id },
        relations: [
          'cliente',
          'domicilioEntrega',
          'sucursal',
          'detallesPedido',
          'detallesPedido.articuloManufacturado',
          'detallesPedido.articuloInsumo',
          'detallesPedido.promocion',
          'detallesPedido.promocion.detalles',
          'detallesPedido.promocion.detalles.articuloManufacturado',
        ],
      });

      if (!pedido) {
        throw new NotFoundException(`Pedido con ID ${id} no encontrado`);
      }

      // Obtener detalles del pedido usando el repositorio directamente
      const _detalles = await this.detallePedidoRepository.find({
        where: {
          pedido: { id },
          deletedAt: IsNull(),
        },
        relations: ['articuloManufacturado', 'articuloInsumo'],
        order: { createdAt: 'ASC' },
      });

      // Mapear a DTO
      const dto = new PedidoCompletoDto();
      dto.id = pedido.id;
      dto.estado = pedido.estado;
      dto.total = pedido.total;
      dto.fechaPedido = pedido.fechaPedido;
      dto.horaEstimadaFinalizacion = pedido.horaEstimadaFinalizacion;
      dto.tipoEnvio = pedido.tipoEnvio;
      dto.formaPago = pedido.formaPago;

      // Mapear detalles usando el método existente
      dto.detalles = await this.getDetallesPedido(id);

      // Mapear datos del cliente
      if (pedido.cliente) {
        dto.cliente = {
          id: pedido.cliente.id,
          nombre: pedido.cliente.nombre,
          apellido: pedido.cliente.apellido,
          email: pedido.cliente.email,
          telefono: pedido.cliente.telefono,
        };
      }

      // Mapear domicilio de entrega si existe
      if (pedido.domicilioEntrega) {
        // Crear dirección completa formateada
        let direccionCompleta =
          `${pedido.domicilioEntrega.calle} ${pedido.domicilioEntrega.numero || ''}`.trim();

        if (
          pedido.domicilioEntrega.pisoDpto ||
          pedido.domicilioEntrega.numeroDpto
        ) {
          const pisoInfo: string[] = [];
          if (pedido.domicilioEntrega.pisoDpto)
            pisoInfo.push(`Piso ${pedido.domicilioEntrega.pisoDpto}`);
          if (pedido.domicilioEntrega.numeroDpto)
            pisoInfo.push(`Depto ${pedido.domicilioEntrega.numeroDpto}`);
          direccionCompleta += `, ${pisoInfo.join(' ')}`;
        }

        direccionCompleta += `, ${pedido.domicilioEntrega.localidad}, CP ${pedido.domicilioEntrega.codigoPostal}`;

        dto.domicilioEntrega = {
          id: pedido.domicilioEntrega.id,
          calle: pedido.domicilioEntrega.calle,
          numero: pedido.domicilioEntrega.numero,
          localidad: pedido.domicilioEntrega.localidad,
          codigoPostal: pedido.domicilioEntrega.codigoPostal,
          numeroDpto: pedido.domicilioEntrega.numeroDpto,
          pisoDpto: pedido.domicilioEntrega.pisoDpto,
          direccionCompleta: direccionCompleta,
        };
      }

      // Mapear información de la sucursal
      if (pedido.sucursal) {
        dto.sucursal = {
          id: pedido.sucursal.id,
          nombre: pedido.sucursal.nombre,
          horarioApertura: pedido.sucursal.horarioApertura,
          horarioCierre: pedido.sucursal.horarioCierre,
        };
      }

      return dto;
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Obtener pedido completo validando que pertenece al usuario
   */
  async getPedidoCompletoByUser(
    id: string,
    auth0Id: string,
  ): Promise<PedidoCompletoDto> {
    try {
      const pedido = await this.pedidoRepository.findOne({
        where: { id },
        relations: [
          'cliente',
          'cliente.usuario',
          'domicilioEntrega',
          'sucursal',
          'detallesPedido',
          'detallesPedido.articuloManufacturado',
          'detallesPedido.articuloInsumo',
          'detallesPedido.promocion',
          'detallesPedido.promocion.detalles',
          'detallesPedido.promocion.detalles.articuloManufacturado',
        ],
      });

      if (!pedido) {
        throw new NotFoundException(`Pedido con ID ${id} no encontrado`);
      }

      // Validar que el pedido pertenece al usuario autenticado
      if (
        !pedido.cliente ||
        !pedido.cliente.usuario ||
        pedido.cliente.usuario.auth0Id !== auth0Id
      ) {
        throw new ForbiddenException(`No tienes permisos para ver este pedido`);
      }

      // Usar el método existente para mapear el DTO
      return this.getPedidoCompleto(id);
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Obtener pedidos con filtros y paginación
   */
  async findAllWithFilters(
    filters: GetPedidosFilterDto,
  ): Promise<PaginatedResponse<SerializerPedidoDto>> {
    try {
      // Configurar valores por defecto
      const page = filters.page || 1;
      const limit = filters.limit || 10;
      const sortBy = filters.sortBy || 'fechaPedido';
      const order = filters.order || 'DESC';

      // Construir query con QueryBuilder para mayor flexibilidad
      const queryBuilder = this.pedidoRepository
        .createQueryBuilder('pedido')
        .leftJoinAndSelect('pedido.cliente', 'cliente')
        .leftJoinAndSelect('pedido.domicilioEntrega', 'domicilioEntrega')
        .leftJoinAndSelect('pedido.sucursal', 'sucursal')
        .leftJoinAndSelect('pedido.detallesPedido', 'detallesPedido')
        .leftJoinAndSelect(
          'detallesPedido.articuloManufacturado',
          'articuloManufacturado',
        )
        .leftJoinAndSelect('detallesPedido.articuloInsumo', 'articuloInsumo')
        .leftJoinAndSelect('detallesPedido.promocion', 'promocion')
        .where('pedido.deletedAt IS NULL'); // Solo pedidos no eliminados

      // Aplicar filtros si están presentes
      if (filters.clienteId) {
        queryBuilder.andWhere('cliente.id = :clienteId', {
          clienteId: filters.clienteId,
        });
      }

      if (filters.estado) {
        queryBuilder.andWhere('pedido.estado = :estado', {
          estado: filters.estado,
        });
      }

      if (filters.tipoEnvio) {
        queryBuilder.andWhere('pedido.tipoEnvio = :tipoEnvio', {
          tipoEnvio: filters.tipoEnvio,
        });
      }

      if (filters.formaPago) {
        queryBuilder.andWhere('pedido.formaPago = :formaPago', {
          formaPago: filters.formaPago,
        });
      }

      // Filtrar por sucursal si se proporciona
      if (filters.sucursalId) {
        queryBuilder.andWhere('pedido.sucursal.id = :sucursalId', {
          sucursalId: filters.sucursalId,
        });
      }

      // Filtros de fecha
      if (filters.fechaDesde && filters.fechaHasta) {
        const fechaDesde = new Date(filters.fechaDesde);
        const fechaHasta = new Date(filters.fechaHasta);
        fechaHasta.setHours(23, 59, 59, 999); // Incluir todo el día final

        queryBuilder.andWhere(
          'pedido.fechaPedido BETWEEN :fechaDesde AND :fechaHasta',
          {
            fechaDesde,
            fechaHasta,
          },
        );
      } else if (filters.fechaDesde) {
        const fechaDesde = new Date(filters.fechaDesde);
        queryBuilder.andWhere('pedido.fechaPedido >= :fechaDesde', {
          fechaDesde,
        });
      } else if (filters.fechaHasta) {
        const fechaHasta = new Date(filters.fechaHasta);
        fechaHasta.setHours(23, 59, 59, 999);
        queryBuilder.andWhere('pedido.fechaPedido <= :fechaHasta', {
          fechaHasta,
        });
      }

      // Ordenamiento
      const allowedSortFields = [
        'fechaPedido',
        'total',
        'estado',
        'tipoEnvio',
        'formaPago',
        'createdAt',
      ];
      const finalSortBy = allowedSortFields.includes(sortBy)
        ? sortBy
        : 'fechaPedido';
      queryBuilder.orderBy(`pedido.${finalSortBy}`, order);

      // Paginación
      const offset = (page - 1) * limit;
      queryBuilder.skip(offset).take(limit);

      // Obtener resultados y total
      const [pedidos, totalItems] = await queryBuilder.getManyAndCount();

      // Calcular metadatos de paginación
      const totalPages = Math.ceil(totalItems / limit);

      // Mapear a DTOs
      const pedidosDto = pedidos.map((pedido) => this.mapPedidoToDto(pedido));

      return {
        data: pedidosDto,
        meta: {
          totalItems,
          itemsPerPage: limit,
          currentPage: page,
          totalPages,
        },
      };
    } catch (error) {
      console.error('Error en findAllWithFilters:', error);
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  // =============== MÉTODOS PARA COLA DE PEDIDOS ===============

  /**
   * Obtiene estadísticas completas de la cola de pedidos
   */
  async getQueueStats(): Promise<QueueStatsDto> {
    try {
      const now = new Date();
      const estadosActivos = [
        EstadoPedido.PREPARACION,
        EstadoPedido.PENDIENTE_ENTREGA,
        EstadoPedido.EN_CAMINO,
      ];

      // Obtener pedidos activos
      const pedidosActivos = await this.pedidoRepository.find({
        where: {
          estado: In(estadosActivos),
          deletedAt: IsNull(),
        },
        relations: ['detallesPedido'],
      });

      // Calcular estadísticas básicas
      const totalActivePedidos = pedidosActivos.length;
      const pedidosEnPreparacion = pedidosActivos.filter(
        (p) => p.estado === EstadoPedido.PREPARACION,
      ).length;
      const pedidosPendientesEntrega = pedidosActivos.filter(
        (p) => p.estado === EstadoPedido.PENDIENTE_ENTREGA,
      ).length;
      const pedidosEnCamino = pedidosActivos.filter(
        (p) => p.estado === EstadoPedido.EN_CAMINO,
      ).length;

      // Contar por tipo de envío
      const delivery = pedidosActivos.filter(
        (p) => p.tipoEnvio === TipoEnvio.DELIVERY,
      ).length;
      const takeaway = pedidosActivos.filter(
        (p) => p.tipoEnvio === TipoEnvio.TAKE_AWAY,
      ).length;

      // Calcular tiempo promedio de preparación (basado en pedidos completados recientes)
      const tiempoPromedioPreparacion =
        await this.calculateAveragePreparationTime();

      // Calcular tiempo estimado de espera para nuevos pedidos
      const tiempoEstimadoEspera =
        this.calculateEstimatedWaitTime(pedidosActivos);

      // Determinar si es periodo pico
      const esPeriodoPico = this.isPeakTime(now);

      return {
        totalActivePedidos,
        pedidosEnPreparacion,
        pedidosPendientesEntrega,
        pedidosEnCamino,
        tiempoPromedioPreparacion,
        tiempoEstimadoEspera,
        pedidosPorTipoEnvio: {
          delivery,
          takeaway,
        },
        esPeriodoPico,
        ultimaActualizacion: now,
      };
    } catch (error) {
      throw ErrorManager.createSignatureError(
        `Error obteniendo estadísticas de cola: ${(error as Error).message}`,
      );
    }
  }

  /**
   * Obtiene la lista detallada de pedidos en cola
   */
  async getQueuePedidos(): Promise<QueuePedidoDto[]> {
    try {
      const estadosActivos = [
        EstadoPedido.PENDIENTE_PAGO,
        EstadoPedido.PAGADO,
        EstadoPedido.PREPARACION,
        EstadoPedido.PENDIENTE_ENTREGA,
        EstadoPedido.EN_CAMINO,
      ];

      const pedidosActivos = await this.pedidoRepository.find({
        where: {
          estado: In(estadosActivos),
          deletedAt: IsNull(),
        },
        relations: [
          'detallesPedido',
          'detallesPedido.articuloManufacturado',
          'cliente',
        ],
        order: { fechaPedido: 'ASC' },
      });

      const now = new Date();

      return pedidosActivos.map((pedido) => {
        const tiempoTranscurrido = Math.floor(
          (now.getTime() - pedido.fechaPedido.getTime()) / (1000 * 60),
        );
        const tiempoRestante = Math.max(
          0,
          Math.floor(
            (pedido.horaEstimadaFinalizacion.getTime() - now.getTime()) /
              (1000 * 60),
          ),
        );
        const numeroProductos =
          pedido.detallesPedido?.reduce(
            (sum, detalle) => sum + detalle.cantidad,
            0,
          ) || 0;
        const complejidad = this.calculateOrderComplexity(pedido);
        const prioridad = this.calculateOrderPriority(
          pedido,
          tiempoTranscurrido,
        );

        return {
          id: pedido.id,
          fechaPedido: pedido.fechaPedido,
          horaEstimadaFinalizacion: pedido.horaEstimadaFinalizacion,
          estado: pedido.estado,
          tipoEnvio: pedido.tipoEnvio,
          tiempoTranscurrido,
          tiempoRestante,
          numeroProductos,
          complejidad,
          prioridad,
          total:
            pedido.total && pedido.total > 0
              ? pedido.total
              : (pedido.detallesPedido || []).reduce((acc, d) => {
                  const detalleLegacy = d as DetallePedidoLegacy;
                  const precio =
                    detalleLegacy.precioUnitario ||
                    detalleLegacy.precio ||
                    d.articuloManufacturado?.precioVenta ||
                    0;
                  return acc + precio * d.cantidad;
                }, 0),
          clienteNombre: pedido.cliente
            ? `${pedido.cliente.nombre} ${pedido.cliente.apellido}`.trim()
            : undefined,
          formaPago: pedido.formaPago,
          fechaCreacion:
            (pedido.createdAt as unknown as Date) || pedido.fechaPedido,
        };
      });
    } catch (error) {
      throw ErrorManager.createSignatureError(
        `Error obteniendo pedidos en cola: ${(error as Error).message}`,
      );
    }
  }

  /**
   * Obtiene información completa de la cola (estadísticas + pedidos)
   */
  async getQueueComplete(): Promise<QueueCompleteDto> {
    try {
      const [estadisticas, pedidosActivos] = await Promise.all([
        this.getQueueStats(),
        this.getQueuePedidos(),
      ]);

      return {
        estadisticas,
        pedidosActivos,
      };
    } catch (error) {
      throw ErrorManager.createSignatureError(
        `Error obteniendo información completa de cola: ${(error as Error).message}`,
      );
    }
  }

  /**
   * Obtiene información de capacidad de la cocina
   */
  async getKitchenCapacity(): Promise<KitchenCapacityDto> {
    try {
      // Configuración de cocina (en un sistema real esto vendría de configuración/base de datos)
      const cocinerosDisponibles = 2; // Por defecto según especificaciones
      const capacidadMaxima = 8; // Máximo de pedidos simultáneos

      const pedidosEnPreparacion = await this.pedidoRepository.count({
        where: {
          estado: EstadoPedido.PREPARACION,
          deletedAt: IsNull(),
        },
      });

      const porcentajeUtilizacion = Math.round(
        (pedidosEnPreparacion / capacidadMaxima) * 100,
      );
      const eficienciaPromedio = 0.85; // Por defecto según especificaciones
      const tiempoPromedioPorPedido =
        await this.calculateAveragePreparationTime();

      return {
        cocinerosDisponibles,
        capacidadMaxima,
        pedidosEnPreparacion,
        porcentajeUtilizacion,
        eficienciaPromedio,
        tiempoPromedioPorPedido,
      };
    } catch (error) {
      throw ErrorManager.createSignatureError(
        `Error obteniendo capacidad de cocina: ${(error as Error).message}`,
      );
    }
  }

  /**
   * Calcula pronóstico de tiempo de entrega para nuevos pedidos
   */
  async getDeliveryForecast(
    numeroProductos: number = 1,
    tipoEnvio: TipoEnvio = TipoEnvio.TAKE_AWAY,
  ): Promise<DeliveryForecastDto> {
    try {
      const tiempoBase = 15; // 15 minutos base según especificaciones
      const estadisticas = await this.getQueueStats();

      // Calcular factores
      const factorCola = Math.min(estadisticas.totalActivePedidos * 2, 20); // Max 20 min por cola
      const factorHorarioPico = estadisticas.esPeriodoPico ? 10 : 0;

      // Factor de complejidad basado en número de productos
      let factorComplejidad = 0;
      if (numeroProductos <= 2) {
        factorComplejidad = 0; // Baja complejidad
      } else if (numeroProductos <= 4) {
        factorComplejidad = 5; // Media complejidad
      } else {
        factorComplejidad = 10; // Alta complejidad
      }

      const capacidad = await this.getKitchenCapacity();
      const factorCapacidad = capacidad.porcentajeUtilizacion > 80 ? 15 : 0;

      // Tiempo total estimado
      let tiempoTotalEstimado =
        tiempoBase +
        factorCola +
        factorHorarioPico +
        factorComplejidad +
        factorCapacidad;

      // Agregar tiempo de delivery si es necesario
      if (tipoEnvio === TipoEnvio.DELIVERY) {
        tiempoTotalEstimado += 15; // 15 minutos adicionales para delivery
      }

      // Aplicar eficiencia de cocina
      tiempoTotalEstimado = Math.round(
        tiempoTotalEstimado * (2 - capacidad.eficienciaPromedio),
      );

      const horaEstimadaFinalizacion = new Date();
      horaEstimadaFinalizacion.setMinutes(
        horaEstimadaFinalizacion.getMinutes() + tiempoTotalEstimado,
      );

      return {
        tiempoBase,
        factorCola,
        factorHorarioPico,
        factorComplejidad,
        factorCapacidad,
        tiempoTotalEstimado,
        horaEstimadaFinalizacion,
        rangoConfianza: 5, // ±5 minutos
      };
    } catch (error) {
      throw ErrorManager.createSignatureError(
        `Error calculando pronóstico de entrega: ${(error as Error).message}`,
      );
    }
  }

  /**
   * Obtiene métricas históricas de la cocina
   */
  async getHistoricalMetrics(): Promise<HistoricalMetricsDto> {
    try {
      const now = new Date();
      const unaHoraAtras = new Date(now.getTime() - 60 * 60 * 1000);
      const inicioDelDia = new Date(now);
      inicioDelDia.setHours(0, 0, 0, 0);
      const dosHorasAtras = new Date(now.getTime() - 2 * 60 * 60 * 1000);

      // Obtener pedidos completados en diferentes periodos
      const [pedidosUltimaHora, pedidosHoy, pedidosUltimas2Horas] =
        await Promise.all([
          this.pedidoRepository.find({
            where: {
              estado: EstadoPedido.COMPLETADO,
              fechaPedido: MoreThanOrEqual(unaHoraAtras),
              deletedAt: IsNull(),
            },
          }),
          this.pedidoRepository.find({
            where: {
              estado: EstadoPedido.COMPLETADO,
              fechaPedido: MoreThanOrEqual(inicioDelDia),
              deletedAt: IsNull(),
            },
          }),
          this.pedidoRepository.find({
            where: {
              estado: EstadoPedido.COMPLETADO,
              fechaPedido: MoreThanOrEqual(dosHorasAtras),
              deletedAt: IsNull(),
            },
          }),
        ]);

      // Calcular tiempos promedio
      const tiempoPromedioUltimaHora =
        this.calculateAverageTimeFromPedidos(pedidosUltimaHora);
      const tiempoPromedioHoy =
        this.calculateAverageTimeFromPedidos(pedidosHoy);

      // Calcular eficiencia (pedidos completados vs tiempo transcurrido)
      const eficienciaUltimas2Horas = pedidosUltimas2Horas.length / 120; // pedidos por minuto * 100

      // Calcular tendencia de demanda
      const pedidosHora1 = pedidosUltimas2Horas.filter(
        (p) => p.fechaPedido >= unaHoraAtras,
      ).length;
      const pedidosHora2 = pedidosUltimas2Horas.filter(
        (p) => p.fechaPedido < unaHoraAtras,
      ).length;
      let tendenciaDemanda = 0;
      if (pedidosHora1 > pedidosHora2) tendenciaDemanda = 1;
      else if (pedidosHora1 < pedidosHora2) tendenciaDemanda = -1;

      return {
        tiempoPromedioUltimaHora,
        tiempoPromedioHoy,
        pedidosCompletadosUltimaHora: pedidosUltimaHora.length,
        pedidosCompletadosHoy: pedidosHoy.length,
        eficienciaUltimas2Horas: Math.min(eficienciaUltimas2Horas, 1.0),
        tendenciaDemanda,
      };
    } catch (error) {
      throw ErrorManager.createSignatureError(
        `Error obteniendo métricas históricas: ${(error as Error).message}`,
      );
    }
  }

  // =============== MÉTODOS AUXILIARES PARA COLA ===============

  /**
   * Calcula el tiempo promedio de preparación basado en pedidos recientes
   */
  private async calculateAveragePreparationTime(): Promise<number> {
    try {
      const hace24Horas = new Date();
      hace24Horas.setHours(hace24Horas.getHours() - 24);

      const pedidosCompletados = await this.pedidoRepository.find({
        where: {
          estado: EstadoPedido.COMPLETADO,
          fechaPedido: MoreThanOrEqual(hace24Horas),
          deletedAt: IsNull(),
        },
        take: 50, // Limitar para mejor performance
      });

      if (pedidosCompletados.length === 0) {
        return 20; // Tiempo por defecto
      }

      return this.calculateAverageTimeFromPedidos(pedidosCompletados);
    } catch (error) {
      console.error('Error calculando tiempo promedio:', error);
      return 20; // Tiempo por defecto en caso de error
    }
  }

  /**
   * Calcula tiempo promedio de una lista de pedidos
   */
  private calculateAverageTimeFromPedidos(pedidos: Pedido[]): number {
    if (pedidos.length === 0) return 20;

    const tiempoTotal = pedidos.reduce((sum, pedido) => {
      const diferencia =
        pedido.horaEstimadaFinalizacion.getTime() -
        pedido.fechaPedido.getTime();
      return sum + diferencia / (1000 * 60); // Convertir a minutos
    }, 0);

    return Math.round(tiempoTotal / pedidos.length);
  }

  /**
   * Calcula el tiempo estimado de espera considerando la cola actual
   */
  private calculateEstimatedWaitTime(pedidosActivos: Pedido[]): number {
    const pedidosEnPreparacion = pedidosActivos.filter(
      (p) => p.estado === EstadoPedido.PREPARACION,
    ).length;
    const tiempoBasePorPedido = 15; // minutos
    const cocinerosDisponibles = 2;

    return Math.round(
      (pedidosEnPreparacion * tiempoBasePorPedido) / cocinerosDisponibles,
    );
  }

  /**
   * Determina si es horario pico según las especificaciones
   * ��️ COMENTADO TEMPORALMENTE - FUNCIONAMIENTO 24 HORAS
   */
  private isPeakTime(_fecha: Date): boolean {
    // ⚠️ DETECCIÓN DE HORARIO PICO COMENTADA - FUNCIONAMIENTO 24 HORAS
    // DESCOMENTAR LAS LÍNEAS SIGUIENTES PARA ACTIVAR DETECCIÓN DE HORARIOS PICO

    /*
    const hora = fecha.getHours();
    const diaSemana = fecha.getDay(); // 0 = domingo, 6 = sábado
    
    // Horarios pico según especificaciones:
    // L-V: 20:00-00:00 (solo cena)
    // S-D: 11:00-15:00 (almuerzo) y 20:00-00:00 (cena)
    
    if (diaSemana >= 1 && diaSemana <= 5) {
      // Lunes a viernes: solo horario de cena es pico
      return hora >= 20 || hora < 1; // 20:00 a 00:00
    } else {
      // Sábado y domingo: almuerzo y cena son pico
      return (hora >= 11 && hora < 15) || (hora >= 20 || hora < 1);
    }
    */

    // 🕐 MODO 24 HORAS ACTIVADO - NO HAY HORARIOS PICO
    return false;
  }

  /**
   * Calcula la complejidad de un pedido basado en sus productos
   */
  private calculateOrderComplexity(pedido: Pedido): 'low' | 'medium' | 'high' {
    const totalProductos =
      pedido.detallesPedido?.reduce(
        (sum, detalle) => sum + detalle.cantidad,
        0,
      ) || 0;

    if (totalProductos <= 2) return 'low';
    if (totalProductos <= 4) return 'medium';
    return 'high';
  }

  /**
   * Calcula la prioridad de un pedido
   */
  private calculateOrderPriority(
    pedido: Pedido,
    tiempoTranscurrido: number,
  ): number {
    let prioridad = 3; // Prioridad base

    // Aumentar prioridad si está retrasado
    const tiempoEstimado = Math.floor(
      (pedido.horaEstimadaFinalizacion.getTime() -
        pedido.fechaPedido.getTime()) /
        (1000 * 60),
    );
    if (tiempoTranscurrido > tiempoEstimado) {
      prioridad = 5; // Alta prioridad
    } else if (tiempoTranscurrido > tiempoEstimado * 0.8) {
      prioridad = 4; // Prioridad alta-media
    }

    // Delivery tiene menor prioridad que takeaway
    if (pedido.tipoEnvio === TipoEnvio.DELIVERY && prioridad > 1) {
      prioridad -= 1;
    }

    return Math.max(1, Math.min(5, prioridad));
  }

  // =============== MÉTODOS ESPECÍFICOS PARA CAJERO ===============

  /**
   * Obtener pedidos pendientes para el cajero filtrados por sucursal
   */
  async getPedidosPendientesCajero(
    sucursalId?: string,
  ): Promise<PedidoCompletoDto[]> {
    try {
      const whereCondition: FindOptionsWhere<Pedido> = {
        estado: EstadoPedido.PENDIENTE_PAGO,
        deletedAt: IsNull(),
      };

      // Filtrar por sucursal si se proporciona
      if (sucursalId) {
        whereCondition.sucursal = { id: sucursalId };
      }

      const pedidos = await this.pedidoRepository.find({
        where: whereCondition,
        relations: [
          'cliente',
          'domicilioEntrega',
          'sucursal',
          'factura',
          'detallesPedido',
          'detallesPedido.articuloManufacturado',
        ],
        order: { fechaPedido: 'ASC' },
      });

      const pedidosCompletos: PedidoCompletoDto[] = [];

      for (const pedido of pedidos) {
        const pedidoCompleto = await this.getPedidoCompleto(pedido.id);
        pedidosCompletos.push(pedidoCompleto);
      }

      return pedidosCompletos;
    } catch (error) {
      throw ErrorManager.createSignatureError(
        `Error al obtener pedidos pendientes: ${(error as Error).message}`,
      );
    }
  }

  /**
   * Validar si un pedido puede ser confirmado (verificar stock)
   */
  async validarConfirmacionPedido(id: string): Promise<{
    esValido: boolean;
    errores: ErrorStock[];
    advertencias: AdvertenciaStock[];
    mensaje: string;
  }> {
    try {
      const pedido = await this.pedidoRepository.findOne({
        where: { id, deletedAt: IsNull() },
        relations: [
          'detallesPedido',
          'detallesPedido.articuloManufacturado',
          'detallesPedido.articuloInsumo',
          'detallesPedido.promocion',
          'detallesPedido.promocion.detalles', // Cargar detalles de promoción
          'detallesPedido.promocion.detalles.articuloManufacturado', // Cargar artículos de la promoción
        ],
      });

      if (!pedido) {
        throw new NotFoundException(`Pedido con ID ${id} no encontrado`);
      }

      if (pedido.estado !== EstadoPedido.PENDIENTE_PAGO) {
        return {
          esValido: false,
          errores: [
            {
              idProducto: 'pedido',
              nombreProducto: 'Estado del pedido',
              mensaje: `El pedido está en estado ${pedido.estado}. Solo se pueden confirmar pedidos PENDIENTE_PAGO.`,
              insumosProblematicos: [],
            },
          ],
          advertencias: [],
          mensaje: 'El pedido no puede ser confirmado',
        };
      }

      // Convertir detalles del pedido al formato esperado
      const productos: AltaPedidoDetallePedidoDto[] = pedido.detallesPedido.map(
        (det) => {
          const producto: AltaPedidoDetallePedidoDto = {
            idArticuloManufacturado: det.articuloManufacturado?.id,
            idArticuloInsumo: det.articuloInsumo?.id,
            idPromocion: det.promocion?.id,
            cantidad: det.cantidad,
          };

          // Verificar que al menos uno de los IDs esté presente
          const tiposPresentes = [
            producto.idArticuloManufacturado,
            producto.idArticuloInsumo,
            producto.idPromocion,
          ].filter(Boolean);

          if (tiposPresentes.length === 0) {
            // Caso legacy: buscar en el campo articuloManufacturadoId si existe
            const detalleLegacy = det as DetallePedidoLegacy;
            if (detalleLegacy.articuloManufacturadoId) {
              console.log(
                `🔄 Recuperando artículo manufacturado legacy en validación: ${detalleLegacy.articuloManufacturadoId}`,
              );
              producto.idArticuloManufacturado =
                detalleLegacy.articuloManufacturadoId;
            }
          }

          return producto;
        },
      );

      // Validar stock actual
      const validacion = await this.validarStockDetallado(productos);

      return {
        esValido: validacion.esValido,
        errores: validacion.errores,
        advertencias: validacion.advertencias,
        mensaje: validacion.esValido
          ? 'El pedido puede ser confirmado'
          : 'El pedido no puede ser confirmado por falta de stock',
      };
    } catch (error) {
      throw ErrorManager.createSignatureError(
        `Error al validar confirmación del pedido: ${(error as Error).message}`,
      );
    }
  }

  /**
   * Confirmar pedido: cambiar estado a PREPARACIÓN y descontar stock automáticamente
   * ESTE ES EL ÚNICO LUGAR DONDE SE DESCUENTA EL STOCK DE LOS INSUMOS
   * CON PROTECCIÓN CONTRA CONFIRMACIONES MÚLTIPLES
   */
  async confirmarPedido(id: string): Promise<SerializerPedidoDto> {
    console.log(`🔒 Iniciando confirmación de pedido: ${id}`);

    try {
      // 1. OBTENER PEDIDO CON VALIDACIONES BÁSICAS (SIN TRANSACCIÓN PRIMERO)
      const pedido = await this.pedidoRepository.findOne({
        where: { id, deletedAt: IsNull() },
        relations: [
          'detallesPedido',
          'detallesPedido.articuloManufacturado',
          'detallesPedido.articuloInsumo',
          'detallesPedido.promocion',
          'detallesPedido.promocion.detalles', // Cargar detalles de promoción
          'detallesPedido.promocion.detalles.articuloManufacturado', // Cargar artículos manufacturados de la promoción
          'detallesPedido.promocion.detalles.articuloInsumo', // Cargar insumos de la promoción
          'cliente',
          'domicilioEntrega',
          'factura',
        ],
      });

      if (!pedido) {
        console.error(`[ERROR] Pedido no encontrado con ID: ${id}`);
        throw new NotFoundException(`Pedido con ID ${id} no encontrado`);
      }

      // 2. VALIDACIÓN DE ESTADO
      if (pedido.estado !== EstadoPedido.PENDIENTE_PAGO) {
        console.warn(
          `⚠️ Intento de confirmar pedido en estado ${pedido.estado}: ${id}`,
        );
        throw new BadRequestException(
          `No se puede confirmar el pedido. Estado actual: ${pedido.estado}. ` +
            `Solo se pueden confirmar pedidos en estado PENDIENTE_PAGO.`,
        );
      }

      console.log(
        `✅ Pedido válido para confirmación: ${id}, estado: ${pedido.estado}`,
      );

      // 3. VALIDAR STOCK PREVIO (SIN TRANSACCIÓN)
      const productos: AltaPedidoDetallePedidoDto[] = pedido.detallesPedido.map(
        (det) => ({
          idArticuloManufacturado: det.articuloManufacturado?.id,
          idArticuloInsumo: det.articuloInsumo?.id,
          idPromocion: det.promocion?.id,
          cantidad: det.cantidad,
        }),
      );

      const stockValido = await this.validarStock(productos);
      if (!stockValido) {
        console.error(
          `[ERROR] Stock insuficiente para confirmar el pedido: ${id}`,
        );
        throw new BadRequestException(
          `No se puede confirmar el pedido debido a problemas de stock`,
        );
      }

      // 4. TRANSACCIÓN SIMPLIFICADA Y RÁPIDA
      await this.pedidoRepository.manager.transaction(
        async (transactionalEntityManager) => {
          console.log(`🔄 Ejecutando transacción para pedido: ${id}`);

          // Obtener pedido actualizado con lock mínimo
          const pedidoActual = await transactionalEntityManager.findOne(
            Pedido,
            {
              where: { id },
              lock: { mode: 'pessimistic_write' },
            },
          );

          if (!pedidoActual) {
            console.error(`[ERROR] Pedido no encontrado en transacción: ${id}`);
            throw new NotFoundException(
              `Pedido ${id} no encontrado en transacción`,
            );
          }

          // Verificar estado una vez más dentro de la transacción
          if (pedidoActual.estado !== EstadoPedido.PENDIENTE_PAGO) {
            console.warn(
              `[ERROR] El pedido ${id} ya fue procesado. Estado actual: ${pedidoActual.estado}`,
            );
            throw new BadRequestException(
              `El pedido ${id} ya fue procesado. Estado actual: ${pedidoActual.estado}`,
            );
          }

          // CAMBIAR ESTADO PRIMERO
          pedidoActual.estado = EstadoPedido.PREPARACION;
          pedidoActual.updatedAt = new Date().toISOString();

          // GUARDAR CAMBIO DE ESTADO
          await transactionalEntityManager.save(Pedido, pedidoActual);

          console.log(`✅ Estado cambiado a PREPARACION para pedido: ${id}`);

          return pedidoActual;
        },
      );

      // 5. DESCONTAR STOCK (AGREGADO OPTIMIZADO)
      console.log(`💰 Descontando stock (optimizado) para pedido: ${id}`);
      try {
        await this.descontarStockOptimizado(pedido);
      } catch (error) {
        console.error(
          `[ERROR] Error al descontar stock optimizado para pedido ${id}:`,
          error,
        );
        // Revertir estado si el stock falla
        try {
          await this.pedidoRepository.update(id, {
            estado: EstadoPedido.PENDIENTE_PAGO,
          });
        } catch (revertErr) {
          console.error(
            '❌ Error intentando revertir estado tras fallo de stock:',
            revertErr,
          );
        }
        if (error instanceof Error) {
          throw new BadRequestException(`[STOCK] ${error.message}`);
        }
        throw error instanceof Error ? error : new Error(String(error));
      }

      // 6. GENERAR FACTURA SI ES NECESARIO (FUERA DE TRANSACCIÓN)
      if (!pedido.factura && pedido.formaPago === FormaPago.EFECTIVO) {
        try {
          console.log(
            '💰 Generando factura automática para pedido:',
            pedido.id,
          );
          // Recargar pedido con estado actualizado
          const pedidoParaFactura = await this.pedidoRepository.findOne({
            where: { id },
            relations: ['cliente', 'domicilioEntrega'],
          });
          if (pedidoParaFactura) {
            await this.facturaService.saveFacturaAfterPagoEfectivo(
              pedidoParaFactura,
            );
          }
        } catch (facturaError) {
          console.warn(
            '⚠️ Error al generar factura automática:',
            (facturaError as Error).message,
          );
          // No fallar la confirmación por un error de facturación
        }
      }

      // 7. RETORNAR PEDIDO ACTUALIZADO
      const pedidoFinal = await this.pedidoRepository.findOne({
        where: { id },
        relations: [
          'cliente',
          'domicilioEntrega',
          'detallesPedido',
          'detallesPedido.articuloManufacturado',
          'detallesPedido.articuloInsumo',
          'detallesPedido.promocion',
          'detallesPedido.promocion.detalles', // Cargar detalles de promoción
          'detallesPedido.promocion.detalles.articuloManufacturado', // Cargar artículos de la promoción
        ],
      });

      if (!pedidoFinal) {
        console.error(
          `[ERROR] Pedido no encontrado después de la confirmación: ${id}`,
        );
        throw new NotFoundException(
          `Pedido ${id} no encontrado después de la confirmación`,
        );
      }

      console.log(`✅ Pedido confirmado exitosamente: ${id}`);
      return this.mapPedidoToDto(pedidoFinal);
    } catch (error) {
      console.error(`❌ Error al confirmar pedido ${id}:`, error);
      if (
        error instanceof BadRequestException ||
        error instanceof NotFoundException
      ) {
        throw error instanceof Error ? error : new Error(String(error));
      }
      // Devuelve el mensaje real del error para depuración
      throw new BadRequestException(
        `[INTERNAL] ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  /**
   * Descuento de stock optimizado: agrega todo el consumo de insumos en memoria y descuenta en bloque
   * - Artículos manufacturados: suma ingredientes * cantidad
   * - Promociones: suma ingredientes de cada artículo manufacturado incluido * cantidad * repeticiones en promoción
   * - Insumos vendidos directamente: descuenta cantidad directa
   */
  private async descontarStockOptimizado(pedido: Pedido): Promise<void> {
    console.log(
      `⚙️ [STOCK] Iniciando descuento de stock para pedido ${pedido.id}`,
    );
    console.log(
      `📦 [STOCK] Analizando ${pedido.detallesPedido.length} detalles del pedido`,
    );

    const consumo = new Map<string, number>();

    const agregarConsumo = (
      insumoId: string,
      cantidad: number,
      origen: string,
    ) => {
      if (!insumoId || cantidad <= 0) return;
      const anterior = consumo.get(insumoId) || 0;
      const nuevo = anterior + cantidad;
      consumo.set(insumoId, nuevo);
      console.log(
        `📝 [STOCK] ${origen}: Insumo ${insumoId} - Cantidad: +${cantidad} (Total acumulado: ${nuevo})`,
      );
    };

    // Procesar cada detalle
    for (let i = 0; i < pedido.detallesPedido.length; i++) {
      const detalle = pedido.detallesPedido[i];
      console.log(
        `\n🔍 [STOCK] Procesando detalle ${i + 1}/${pedido.detallesPedido.length}`,
      );

      // Insumo directo
      if (detalle.articuloInsumo) {
        console.log(
          `🥤 [STOCK] Insumo directo: ${detalle.articuloInsumo.denominacion} (${detalle.articuloInsumo.id})`,
        );
        agregarConsumo(
          detalle.articuloInsumo.id,
          detalle.cantidad,
          `Insumo directo: ${detalle.articuloInsumo.denominacion}`,
        );
        continue;
      }

      // Artículo manufacturado
      if (detalle.articuloManufacturado) {
        console.log(
          `🍔 [STOCK] Artículo manufacturado: ${detalle.articuloManufacturado.denominacion} (${detalle.articuloManufacturado.id})`,
        );
        console.log(`📊 [STOCK] Cantidad del producto: ${detalle.cantidad}`);

        const ingredientes =
          await this.detalleArticuloManufacturadoRepository.find({
            where: {
              articuloManufacturado: { id: detalle.articuloManufacturado.id },
            },
            relations: ['articuloInsumo'],
          });

        console.log(
          `🧪 [STOCK] Ingredientes encontrados: ${ingredientes.length}`,
        );
        for (const ing of ingredientes) {
          const cantidadTotal = ing.cantidad * detalle.cantidad;
          console.log(
            `   • ${ing.articuloInsumo.denominacion}: ${ing.cantidad} × ${detalle.cantidad} = ${cantidadTotal}`,
          );
          agregarConsumo(
            ing.articuloInsumo.id,
            cantidadTotal,
            `Ingrediente de ${detalle.articuloManufacturado.denominacion}: ${ing.articuloInsumo.denominacion}`,
          );
        }
        continue;
      }

      // Promoción
      if (detalle.promocion) {
        console.log(
          `🎁 [STOCK] Promoción: ${detalle.promocion.denominacion} (${detalle.promocion.id})`,
        );
        console.log(`📊 [STOCK] Cantidad de promociones: ${detalle.cantidad}`);
        console.log(
          `📋 [STOCK] Detalles de promoción disponibles: ${detalle.promocion.detalles?.length || 0}`,
        );

        if (
          !detalle.promocion.detalles ||
          detalle.promocion.detalles.length === 0
        ) {
          console.warn(
            `⚠️ [STOCK] ADVERTENCIA: Promoción ${detalle.promocion.denominacion} no tiene detalles cargados`,
          );
          continue;
        }

        for (let j = 0; j < detalle.promocion.detalles.length; j++) {
          const detPromo = detalle.promocion.detalles[j];
          const factor = detPromo.cantidad * detalle.cantidad; // cantidad del producto en la promo × cantidad de promociones
          console.log(
            `   📦 [STOCK] Producto ${j + 1}: Cantidad base ${detPromo.cantidad} × ${detalle.cantidad} promociones = ${factor} unidades totales`,
          );

          // Manufacturado dentro de la promoción
          if (detPromo.articuloManufacturado) {
            console.log(
              `   🍔 [STOCK] → Manufacturado en promoción: ${detPromo.articuloManufacturado.denominacion} (${detPromo.articuloManufacturado.id})`,
            );

            const ingredientes =
              await this.detalleArticuloManufacturadoRepository.find({
                where: {
                  articuloManufacturado: {
                    id: detPromo.articuloManufacturado.id,
                  },
                },
                relations: ['articuloInsumo'],
              });

            console.log(
              `   🧪 [STOCK] Ingredientes del manufacturado: ${ingredientes.length}`,
            );
            for (const ing of ingredientes) {
              const cantidadTotal = ing.cantidad * factor;
              console.log(
                `      • ${ing.articuloInsumo.denominacion}: ${ing.cantidad} × ${factor} = ${cantidadTotal}`,
              );
              agregarConsumo(
                ing.articuloInsumo.id,
                cantidadTotal,
                `Promoción ${detalle.promocion.denominacion} → ${detPromo.articuloManufacturado.denominacion} → ${ing.articuloInsumo.denominacion}`,
              );
            }
          }
          // Insumo directo dentro de la promoción
          else if (detPromo.articuloInsumo) {
            const insumo = detPromo.articuloInsumo;
            console.log(
              `   🥤 [STOCK] → Insumo directo en promoción: ${insumo.denominacion} (${insumo.id})`,
            );
            console.log(`      • Cantidad total: ${factor}`);
            agregarConsumo(
              insumo.id,
              factor,
              `Promoción ${detalle.promocion.denominacion} → Insumo directo: ${insumo.denominacion}`,
            );
          } else {
            console.warn(
              `   ⚠️ [STOCK] Detalle de promoción sin producto válido (ni manufacturado ni insumo)`,
            );
          }
        }
        continue;
      }

      console.warn(
        `⚠️ [STOCK] ADVERTENCIA: Detalle sin tipo de producto válido`,
      );
    }

    if (consumo.size === 0) {
      console.log(
        'ℹ️ [STOCK] No hay insumos a descontar - pedido sin productos que requieran stock.',
      );
      return;
    }

    console.log('\n📋 [STOCK] RESUMEN DE CONSUMO TOTAL:');
    for (const [insumoId, cantidad] of consumo.entries()) {
      console.log(`   • Insumo ${insumoId}: ${cantidad} unidades`);
    }

    // Validar stocks antes del descuento y mostrar comparación
    console.log('\n🔍 [STOCK] VALIDANDO STOCKS DISPONIBLES:');
    for (const [insumoId, cantidad] of consumo.entries()) {
      const insumo = await this.articuloInsumoService.findOne(insumoId);
      if (!insumo) {
        console.error(`❌ [STOCK] ERROR: Insumo ${insumoId} no encontrado`);
        throw new BadRequestException(
          `Insumo ${insumoId} no encontrado al descontar stock`,
        );
      }

      const stockActual = Number(insumo.stockActual);
      const stockFinal = stockActual - cantidad;

      console.log(`   📊 [STOCK] ${insumo.denominacion}:`);
      console.log(`      • Stock actual: ${stockActual}`);
      console.log(`      • Cantidad a descontar: ${cantidad}`);
      console.log(`      • Stock resultante: ${stockFinal}`);

      if (stockActual < cantidad) {
        console.error(
          `❌ [STOCK] ERROR: Stock insuficiente para ${insumo.denominacion}`,
        );
        throw new BadRequestException(
          `Stock insuficiente del insumo ${insumo.denominacion} (requiere ${cantidad}, hay ${stockActual})`,
        );
      }
    }

    // Aplicar descuentos con logging detallado
    console.log('\n💾 [STOCK] APLICANDO DESCUENTOS:');
    for (const [insumoId, cantidad] of consumo.entries()) {
      const insumoAntes = await this.articuloInsumoService.findOne(insumoId);
      const stockAnterior = Number(insumoAntes.stockActual);

      await this.articuloInsumoService.updateStock(insumoId, -cantidad);

      const insumoDespues = await this.articuloInsumoService.findOne(insumoId);
      const stockActual = Number(insumoDespues.stockActual);

      console.log(
        `✅ [STOCK] ${insumoAntes.denominacion}: Stock anterior (${stockAnterior}) vs Stock actual (${stockActual})`,
      );
    }

    console.log(
      `\n🎉 [STOCK] ¡Descuento de stock completado exitosamente para pedido ${pedido.id}!`,
    );
  }

  /**
   * Determina el tipo de producto de un detalle de pedido
   * Asegura que cada detalle tenga exactamente UN tipo de producto
   */
  private determinarTipoProducto(
    detalle: DetallePedido,
  ):
    | 'ARTICULO_MANUFACTURADO'
    | 'ARTICULO_INSUMO'
    | 'PROMOCION'
    | 'DESCONOCIDO' {
    const tipos: string[] = [];

    if (detalle.articuloManufacturado) tipos.push('ARTICULO_MANUFACTURADO');
    if (detalle.articuloInsumo) tipos.push('ARTICULO_INSUMO');
    if (detalle.promocion) tipos.push('PROMOCION');

    if (tipos.length === 0) {
      return 'DESCONOCIDO';
    }

    if (tipos.length > 1) {
      console.error(
        `❌ Detalle ${detalle.id} tiene múltiples tipos de producto:`,
        tipos,
      );
      throw new BadRequestException(
        `El detalle ${detalle.id} tiene múltiples tipos de producto: ${tipos.join(', ')}. ` +
          `Cada detalle debe tener exactamente un tipo de producto.`,
      );
    }

    return tipos[0] as
      | 'ARTICULO_MANUFACTURADO'
      | 'ARTICULO_INSUMO'
      | 'PROMOCION';
  }

  // =============== NUEVOS MÉTODOS PARA CARRITO UNIFICADO ===============

  /**
   * Validar carrito unificado con todos los tipos de productos
   * Este método proporciona una validaci��n completa y escalable
   */
  async validarCarritoUnificado(
    carritoDto: CarritoUnificadoDto,
  ): Promise<ValidacionCarritoDto> {
    try {
      const validacion: ValidacionCarritoDto = {
        esValido: true,
        total: 0,
        totalCosto: 0,
        cantidadItems: carritoDto.items.length,
        errores: [],
        advertencias: [],
        itemsDetalle: [],
      };

      // Validar que el carrito no esté vacío
      if (!carritoDto.items || carritoDto.items.length === 0) {
        validacion.esValido = false;
        validacion.errores.push('El carrito no puede estar vacío');
        return validacion;
      }

      // Procesar cada ítem del carrito
      for (const item of carritoDto.items) {
        const itemDetalle = await this.validarItemCarrito(item);
        validacion.itemsDetalle.push(itemDetalle);

        // Sumar totales
        validacion.total += itemDetalle.subtotal;
        validacion.totalCosto += itemDetalle.subtotalCosto;

        // Acumular errores
        if (itemDetalle.errores.length > 0) {
          validacion.esValido = false;
          validacion.errores.push(...itemDetalle.errores);
        }

        // Acumular advertencias
        if (itemDetalle.advertencias.length > 0) {
          validacion.advertencias.push(...itemDetalle.advertencias);
        }
      }

      return validacion;
    } catch (error) {
      throw ErrorManager.createSignatureError(
        `Error al validar carrito: ${(error as Error).message}`,
      );
    }
  }

  /**
   * Validar un ítem individual del carrito
   */
  private async validarItemCarrito(
    item: ItemCarritoDto,
  ): Promise<ItemCarritoDetalleDto> {
    const itemDetalle: ItemCarritoDetalleDto = {
      tipo: item.tipo,
      idProducto: item.idProducto,
      nombre: '',
      cantidad: item.cantidad,
      precioUnitario: 0,
      subtotal: 0,
      subtotalCosto: 0,
      hayStock: false,
      observaciones: item.observaciones,
      errores: [],
      advertencias: [],
    };

    try {
      // Validar cantidad
      if (item.cantidad <= 0) {
        itemDetalle.errores.push('La cantidad debe ser mayor a cero');
        return itemDetalle;
      }

      switch (item.tipo) {
        case TipoItemCarrito.ARTICULO_MANUFACTURADO:
          await this.validarItemArticuloManufacturado(item, itemDetalle);
          break;

        case TipoItemCarrito.ARTICULO_INSUMO:
          await this.validarItemArticuloInsumo(item, itemDetalle);
          break;

        case TipoItemCarrito.PROMOCION:
          await this.validarItemPromocion(item, itemDetalle);
          break;

        default:
          itemDetalle.errores.push(
            `Tipo de ítem no válido: ${String(item.tipo)}`,
          );
      }
    } catch (error) {
      itemDetalle.errores.push(
        `Error al validar ítem: ${(error as Error).message}`,
      );
    }

    return itemDetalle;
  }

  /**
   * Validar ítem de artículo manufacturado
   */
  private async validarItemArticuloManufacturado(
    item: ItemCarritoDto,
    itemDetalle: ItemCarritoDetalleDto,
  ): Promise<void> {
    try {
      const articulo = await this.articuloManufacturadoService.findOne(
        item.idProducto,
      );

      itemDetalle.nombre = articulo.denominacion;
      itemDetalle.precioUnitario = articulo.precioVenta || 0;
      itemDetalle.subtotal = itemDetalle.precioUnitario * item.cantidad;
      itemDetalle.subtotalCosto = (articulo.costo || 0) * item.cantidad;

      // Validar stock de ingredientes
      const detalleTemporal = new DetallePedido();
      detalleTemporal.articuloManufacturado = articulo;
      detalleTemporal.cantidad = item.cantidad;

      const validacionStock =
        await this.validarStockArticuloManufacturado(detalleTemporal);
      itemDetalle.hayStock = validacionStock.tieneStock;

      if (!validacionStock.tieneStock && validacionStock.error) {
        itemDetalle.errores.push(validacionStock.error.mensaje);
      }

      if (validacionStock.advertencia) {
        itemDetalle.advertencias.push(validacionStock.advertencia.mensaje);
      }
    } catch {
      itemDetalle.errores.push(
        `Artículo manufacturado no encontrado: ${item.idProducto}`,
      );
    }
  }

  /**
   * Validar ítem de artículo insumo
   */
  private async validarItemArticuloInsumo(
    item: ItemCarritoDto,
    itemDetalle: ItemCarritoDetalleDto,
  ): Promise<void> {
    try {
      const insumo = await this.articuloInsumoService.findOne(item.idProducto);

      // Verificar si el insumo es para elaborar (no se puede vender directamente)
      if (insumo.esParaElaborar) {
        itemDetalle.errores.push(
          `El insumo "${insumo.denominacion}" es para elaborar y no se puede vender directamente`,
        );
        return;
      }

      itemDetalle.nombre = insumo.denominacion;
      itemDetalle.precioUnitario = insumo.precioVenta ?? insumo.precioCompra;
      itemDetalle.subtotal = itemDetalle.precioUnitario * item.cantidad;
      itemDetalle.subtotalCosto = insumo.precioCompra * item.cantidad;

      // Validar stock
      const stockActual = insumo.stockActual;
      const stockDespuesVenta = stockActual - item.cantidad;

      itemDetalle.hayStock = stockActual >= item.cantidad;

      if (!itemDetalle.hayStock) {
        itemDetalle.errores.push(
          `Stock insuficiente para "${insumo.denominacion}". ` +
            `Disponible: ${stockActual}, Solicitado: ${item.cantidad}`,
        );
      } else {
        // Advertencia si el stock actual ya está por debajo del mínimo
        if (stockActual < insumo.stockMinimo) {
          itemDetalle.advertencias.push(
            `El insumo "${insumo.denominacion}" ya está por debajo del stock mínimo (${stockActual} < ${insumo.stockMinimo}).`,
          );
        }
        // Advertencia si después de la venta cae por debajo del mínimo
        if (
          stockDespuesVenta < insumo.stockMinimo &&
          stockActual >= insumo.stockMinimo
        ) {
          itemDetalle.advertencias.push(
            `El stock de "${insumo.denominacion}" quedará por debajo del mínimo (${insumo.stockMinimo}) ` +
              `después de esta venta. Stock resultante: ${stockDespuesVenta}`,
          );
        }
      }
    } catch {
      itemDetalle.errores.push(
        `Artículo insumo no encontrado: ${item.idProducto}`,
      );
    }
  }

  /**
   * Validar ítem de promoción
   */
  private async validarItemPromocion(
    item: ItemCarritoDto,
    itemDetalle: ItemCarritoDetalleDto,
  ): Promise<void> {
    try {
      const promocionRepo =
        this.detallePedidoRepository.manager.getRepository(Promocion);
      const promocion = await promocionRepo.findOne({
        where: { id: item.idProducto },
        // Incluir insumos para validar correctamente
        relations: [
          'detalles',
          'detalles.articuloManufacturado',
          'detalles.articuloInsumo',
        ],
      });

      if (!promocion) {
        itemDetalle.errores.push(`Promoción no encontrada: ${item.idProducto}`);
        return;
      }

      // Verificar fechas de validez
      const ahora = new Date();
      if (promocion.fechaDesde && ahora < new Date(promocion.fechaDesde)) {
        itemDetalle.errores.push(
          `La promoción "${promocion.denominacion}" aún no está vigente`,
        );
        return;
      }

      if (promocion.fechaHasta && ahora > new Date(promocion.fechaHasta)) {
        itemDetalle.errores.push(
          `La promoción "${promocion.denominacion}" ya no está vigente`,
        );
        return;
      }

      itemDetalle.nombre = promocion.denominacion;

      // Calcular precio
      if (promocion.precioPromocional && promocion.precioPromocional > 0) {
        // Calcular según el tipo de promoción
        if (promocion.tipoPromocion === TipoPromocion.PRECIO_FIJO) {
          // Para precio fijo, usar directamente el precio promocional
          itemDetalle.precioUnitario = promocion.precioPromocional;
        } else if (promocion.tipoPromocion === TipoPromocion.DESCUENTO) {
          // Para descuento, calcular precio original y aplicar descuento
          const totalOriginal = promocion.detalles.reduce(
            (total, detalle) =>
              total +
              (detalle.articuloManufacturado?.precioVenta ||
                detalle.articuloInsumo?.precioVenta ||
                0) *
                detalle.cantidad,
            0,
          );
          const porcentajeDescuento = promocion.precioPromocional;
          const precioConDescuento =
            totalOriginal * (1 - porcentajeDescuento / 100);
          itemDetalle.precioUnitario = precioConDescuento;
        } else {
          // Fallback para otros tipos no definidos
          itemDetalle.precioUnitario = promocion.precioPromocional;
        }
      } else {
        // Calcular precio sumando los precios de los artículos incluidos
        itemDetalle.precioUnitario = promocion.detalles.reduce(
          (total, detalle) =>
            total +
            (detalle.articuloManufacturado?.precioVenta ||
              detalle.articuloInsumo?.precioVenta ||
              0) *
              detalle.cantidad,
          0,
        );
      }

      itemDetalle.subtotal = itemDetalle.precioUnitario * item.cantidad;

      // Calcular costo sumando costos de manufacturados (costo) + insumos (precioCompra)
      itemDetalle.subtotalCosto = promocion.detalles.reduce(
        (total, detalle) =>
          total +
          (detalle.articuloManufacturado?.costo ||
            detalle.articuloInsumo?.precioCompra ||
            0) *
            detalle.cantidad *
            item.cantidad,
        0,
      );

      // Validar stock de cada artículo en la promoción
      let todosConStock = true;
      for (const detallePromo of promocion.detalles) {
        if (detallePromo.articuloManufacturado) {
          const detalleTemporal = new DetallePedido();
          detalleTemporal.articuloManufacturado =
            detallePromo.articuloManufacturado;
          detalleTemporal.cantidad = detallePromo.cantidad * item.cantidad;
          const validacionStock =
            await this.validarStockArticuloManufacturado(detalleTemporal);
          if (!validacionStock.tieneStock) {
            todosConStock = false;
            if (validacionStock.error) {
              itemDetalle.errores.push(
                `En promoción "${promocion.denominacion}": ${validacionStock.error.mensaje}`,
              );
            }
          }
          if (validacionStock.advertencia) {
            itemDetalle.advertencias.push(
              `En promoción "${promocion.denominacion}": ${validacionStock.advertencia.mensaje}`,
            );
          }
        } else if (detallePromo.articuloInsumo) {
          // Para insumos vendibles asumimos stock directo en articuloInsumo (ya validado previamente si se requiere)
          // Aquí podríamos agregar validación de stock propio si existiera método similar
        }
      }

      itemDetalle.hayStock = todosConStock;
    } catch (error) {
      itemDetalle.errores.push(
        `Error al validar promoción: ${(error as Error).message}`,
      );
    }
  }

  /**
   * Convertir carrito unificado a formato de alta de pedido
   */
  convertirCarritoADetallePedido(
    carritoDto: CarritoUnificadoDto,
  ): AltaPedidoDetallePedidoDto[] {
    const productos: AltaPedidoDetallePedidoDto[] = [];

    for (const item of carritoDto.items) {
      const producto: AltaPedidoDetallePedidoDto = {
        cantidad: item.cantidad,
        observaciones: item.observaciones,
        tipo: item.tipo,
      };

      switch (item.tipo) {
        case TipoItemCarrito.ARTICULO_MANUFACTURADO:
          producto.idArticuloManufacturado = item.idProducto;
          break;
        case TipoItemCarrito.ARTICULO_INSUMO:
          producto.idArticuloInsumo = item.idProducto;
          break;
        case TipoItemCarrito.PROMOCION:
          producto.idPromocion = item.idProducto;
          // Incluir detalles de la promoción si están disponibles
          if (item.detallesPromocion && item.detallesPromocion.length > 0) {
            producto.detallesPromocion = item.detallesPromocion;
          }
          break;
      }

      productos.push(producto);
    }

    return productos;
  }

  // =============== MÉTODOS PARA FUNCIONALIDADES DE DELIVERY ===============

  /**
   * Obtener pedidos en estado PENDIENTE_ENTREGA filtrados por sucursal
   */
  async getPedidosPendienteEntrega(
    sucursalId?: string,
  ): Promise<PedidoCompletoDto[]> {
    try {
      const whereCondition: FindOptionsWhere<Pedido> = {
        estado: EstadoPedido.PENDIENTE_ENTREGA,
        deletedAt: IsNull(),
      };

      // Filtrar por sucursal si se proporciona
      if (sucursalId) {
        whereCondition.sucursal = { id: sucursalId };
      }

      const pedidos = await this.pedidoRepository.find({
        where: whereCondition,
        relations: [
          'cliente',
          'domicilioEntrega',
          'sucursal',
          'factura',
          'detallesPedido',
          'detallesPedido.articuloManufacturado',
          'detallesPedido.articuloInsumo',
          'detallesPedido.promocion',
        ],
        order: { fechaPedido: 'ASC' },
      });

      const pedidosCompletos: PedidoCompletoDto[] = [];

      for (const pedido of pedidos) {
        const pedidoCompleto = await this.getPedidoCompleto(pedido.id);
        pedidosCompletos.push(pedidoCompleto);
      }

      return pedidosCompletos;
    } catch (error) {
      throw ErrorManager.createSignatureError(
        `Error al obtener pedidos pendientes de entrega: ${(error as Error).message}`,
      );
    }
  }

  /**
   * Entregar pedido en local (TAKE_AWAY) - cambiar estado a COMPLETADO
   */
  async entregarPedidoLocal(id: string): Promise<SerializerPedidoDto> {
    try {
      const pedido = await this.findOne(id);

      if (pedido.estado !== EstadoPedido.PENDIENTE_ENTREGA) {
        throw new BadRequestException(
          `No se puede entregar el pedido. Estado actual: ${pedido.estado}. ` +
            `Solo se pueden entregar pedidos en estado PENDIENTE_ENTREGA.`,
        );
      }

      if (pedido.tipoEnvio !== TipoEnvio.TAKE_AWAY) {
        throw new BadRequestException(
          `Este pedido es de tipo ${pedido.tipoEnvio}, no se puede entregar como TAKE_AWAY.`,
        );
      }

      // Cambiar estado a COMPLETADO
      pedido.estado = EstadoPedido.COMPLETADO;
      pedido.updatedAt = new Date().toISOString();

      const pedidoActualizado = await this.pedidoRepository.save(pedido);

      return this.mapPedidoToDto(pedidoActualizado);
    } catch (error) {
      throw ErrorManager.createSignatureError(
        `Error al entregar pedido local: ${(error as Error).message}`,
      );
    }
  }

  /**
   * Entregar pedido a delivery (cambiar estado a EN_CAMINO)
   */
  async entregarPedidoDelivery(id: string): Promise<SerializerPedidoDto> {
    try {
      const pedido = await this.findOne(id);

      if (pedido.estado !== EstadoPedido.PENDIENTE_ENTREGA) {
        throw new BadRequestException(
          `No se puede entregar el pedido a delivery. Estado actual: ${pedido.estado}. ` +
            `Solo se pueden entregar pedidos en estado PENDIENTE_ENTREGA.`,
        );
      }

      if (pedido.tipoEnvio !== TipoEnvio.DELIVERY) {
        throw new BadRequestException(
          `Este pedido es de tipo ${pedido.tipoEnvio}, no se puede entregar como DELIVERY.`,
        );
      }

      // Cambiar estado a EN_CAMINO
      pedido.estado = EstadoPedido.EN_CAMINO;
      pedido.updatedAt = new Date().toISOString();

      const pedidoActualizado = await this.pedidoRepository.save(pedido);

      return this.mapPedidoToDto(pedidoActualizado);
    } catch (error) {
      throw ErrorManager.createSignatureError(
        `Error al entregar pedido a delivery: ${(error as Error).message}`,
      );
    }
  }
}
