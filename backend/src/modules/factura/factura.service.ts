import {
  Injectable,
  BadRequestException,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Factura } from 'src/domain/entities/factura.entity';
import {
  CreateFacturaDto,
  UpdateFacturaDto,
} from 'src/domain/dtos/factura/factura.dto';
import { BaseService } from 'src/common/bases/base.service';
import { DetalleFacturaService } from '../detalle-factura/detalle-factura.service';
import { DetallePedido } from 'src/domain/entities/detalle-pedido.entity';
import { Pedido } from 'src/domain/entities/pedido.entity';
import { FormaPago } from 'src/domain/enums/forma-pago.enum';
import { ErrorManager } from 'src/common/exception/error.manager';
import { SerializerFacturaDto } from 'src/domain/dtos/factura/serializer-factura.dto';
import { toDto } from 'src/common/util/transform-dto.util';

// DTO para alta de pedido con factura
export class AltaPedidoFacturaDto {
  mpPaymentId?: number;
  mpMerchantOrderId?: number;
  mpPreferenceId?: string;
  mpPaymentType?: string;
  formaPago: FormaPago;
}

// Tipos auxiliares para resultados crudos de consultas SQL
type NumericRaw = string | number;

interface EstadisticasBasicasRaw {
  totalFacturas?: NumericRaw;
  totalfacturas?: NumericRaw;
  ingresosTotales?: NumericRaw;
  ingresostotales?: NumericRaw;
  promedioFactura?: NumericRaw;
  promediofactura?: NumericRaw;
  facturaMinima?: NumericRaw;
  facturaminima?: NumericRaw;
  facturaMaxima?: NumericRaw;
  facturamaxima?: NumericRaw;
}

interface FacturacionFormaPagoRaw {
  formaPago?: string;
  formapago?: string;
  cantidad?: NumericRaw;
  CANTIDAD?: NumericRaw;
  total?: NumericRaw;
  TOTAL?: NumericRaw;
}

interface FacturacionPorDiaRaw {
  fecha?: string;
  cantidad?: NumericRaw;
  total?: NumericRaw;
}

interface RankingProductoRaw {
  productoId?: string;
  productoid?: string;
  nombreProducto?: string;
  nombreproducto?: string;
  cantidadFacturada?: NumericRaw;
  cantidadfacturada?: NumericRaw;
  ingresosTotales?: NumericRaw;
  ingresostotales?: NumericRaw;
  precioPromedio?: NumericRaw;
  preciopromedio?: NumericRaw;
}

interface ReporteFacturaRaw {
  f_id?: string;
  f_fechaFacturacion?: string | Date;
  f_totalVenta?: NumericRaw;
  f_formaPago?: string;
  f_estado?: string;
  f_mpPaymentId?: string | number;
  pedidoId?: string;
  clienteNombre?: string;
  clienteApellido?: string;
}

interface MetricaPeriodoRaw {
  periodo?: string;
  cantidadFacturas?: NumericRaw;
  cantidadfacturas?: NumericRaw;
  ingresosTotales?: NumericRaw;
  ingresostotales?: NumericRaw;
  promedioFactura?: NumericRaw;
  promediofactura?: NumericRaw;
}

interface TopClienteRaw {
  clienteId?: string;
  clienteid?: string;
  clienteNombre?: string;
  clientenombre?: string;
  clienteApellido?: string;
  clienteapellido?: string;
  clienteEmail?: string;
  clienteemail?: string;
  cantidadFacturas?: NumericRaw;
  cantidadfacturas?: NumericRaw;
  totalFacturado?: NumericRaw;
  totalfacturado?: NumericRaw;
}

export interface EstadisticasFacturacion {
  periodo: { desde: Date; hasta: Date };
  estadisticasBasicas: {
    totalFacturas: number;
    ingresosTotales: number;
    promedioFactura: number;
    facturaMinima: number;
    facturaMaxima: number;
  };
  facturacionPorFormaPago: Array<{
    formaPago: string;
    cantidad: number;
    total: number;
  }>;
  facturacionPorDia: Array<{ fecha: string; cantidad: number; total: number }>;
}

export interface RankingProductoFacturado {
  posicion: number;
  productoId?: string;
  nombreProducto: string;
  cantidadFacturada: number;
  ingresosTotales: number;
  precioPromedio: number;
}

export interface MetricaPeriodo {
  periodo?: string;
  cantidadFacturas: number;
  ingresosTotales: number;
  promedioFactura: number;
}

export interface TopClienteFacturacion {
  posicion: number;
  clienteId?: string;
  nombre?: string;
  apellido?: string;
  email?: string;
  cantidadFacturas: number;
  totalFacturado: number;
  promedioFactura: number;
}

interface FacturaFilters {
  estado?: string;
  fechaDesde?: string;
  fechaHasta?: string;
  formaPago?: FormaPago;
  clienteId?: string;
  nroFactura?: string;
  page?: number;
  limit?: number;
}

interface SucursalConDomicilio {
  domicilio?: {
    calle?: string;
    numero?: string | number;
    localidad?: string;
    codigoPostal?: string;
  };
}

export interface ReporteFacturaDto {
  id?: string;
  fechaFacturacion?: string | Date;
  totalVenta: number;
  formaPago?: string;
  estado?: string;
  mpPaymentId?: string | number;
  pedido: { id?: string };
  cliente: { nombre?: string; apellido?: string };
}

@Injectable()
export class FacturaService extends BaseService<
  Factura,
  CreateFacturaDto,
  UpdateFacturaDto
> {
  constructor(
    @InjectRepository(Factura)
    private readonly facturaRepository: Repository<Factura>,

    @InjectRepository(DetallePedido)
    private readonly detallePedidoRepository: Repository<DetallePedido>,

    @Inject(forwardRef(() => DetalleFacturaService))
    private readonly detalleFacturaService: DetalleFacturaService,
  ) {
    super(facturaRepository);
  }

  /**
   * Sobrescribir findOne para incluir todas las relaciones necesarias y transformar domicilios
   */
  async findOne(id: string): Promise<Factura> {
    const factura = await this.facturaRepository.findOne({
      where: { id },
      relations: [
        'pedido',
        'pedido.cliente',
        'pedido.domicilioEntrega',
        'pedido.sucursal',
        'pedido.sucursal.domicilios',
        'pedido.sucursal.empresa',
        'pedido.detallesPedido',
        'pedido.detallesPedido.articuloManufacturado',
        'pedido.detallesPedido.articuloInsumo',
      ],
    });

    if (!factura) {
      throw new Error(`Factura con ID ${id} no encontrada`);
    }

    // Transformar domicilios array a domicilio objeto para compatibilidad con frontend
    if (
      factura.pedido?.sucursal?.domicilios &&
      factura.pedido.sucursal.domicilios.length > 0
    ) {
      const primerDomicilio = factura.pedido.sucursal.domicilios[0];
      (factura.pedido.sucursal as unknown as SucursalConDomicilio).domicilio = {
        calle: primerDomicilio.calle,
        numero: primerDomicilio.numero,
        localidad: primerDomicilio.localidad,
        codigoPostal: primerDomicilio.codigoPostal,
      };
    }

    return factura;
  }

  /**
   * Crea una factura a partir de un pedido con alta
   */
  async saveFacturaFromPedidoAlta(
    pedido: Pedido,
    facturaAltaDto: AltaPedidoFacturaDto,
  ): Promise<Factura> {
    try {
      const normalizeNumber = (value?: number): number | undefined =>
        typeof value === 'number' && Number.isFinite(value) ? value : undefined;

      // Crear factura
      const factura = this.facturaRepository.create({
        mpMerchantOrderId: normalizeNumber(facturaAltaDto.mpMerchantOrderId),
        mpPaymentId: normalizeNumber(facturaAltaDto.mpPaymentId),
        mpPreferenceId: facturaAltaDto.mpPreferenceId,
        mpPaymentType: facturaAltaDto.mpPaymentType,
        formaPago: facturaAltaDto.formaPago,
        fechaFacturacion: pedido.fechaPedido,
        totalVenta: pedido.total,
        pedido: pedido,
      });

      // Guardar factura
      const savedFactura = await this.facturaRepository.save(factura);

      // Buscar los detalles de pedido reales basados en los DTOs
      const detallesPedido = await this.detallePedidoRepository.find({
        where: { pedido: { id: pedido.id } },
        relations: ['articuloManufacturado', 'articuloInsumo'],
      });

      // Crear detalles de factura
      for (const detallePedido of detallesPedido) {
        await this.detalleFacturaService.saveDetalleFromPedido(
          detallePedido,
          savedFactura,
        );
      }

      return savedFactura;
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Crea una factura después de pago en efectivo
   */
  async saveFacturaAfterPagoEfectivo(pedido: Pedido): Promise<Factura> {
    try {
      // Verificar que no exista una factura para este pedido
      const existeFactura = await this.facturaRepository.findOne({
        where: { pedido: { id: pedido.id } },
      });

      if (existeFactura) {
        throw new BadRequestException(
          'Ya existe una factura para el pedido dado.',
        );
      }

      // Crear factura
      const factura = this.facturaRepository.create({
        fechaFacturacion: pedido.fechaPedido,
        totalVenta: pedido.total,
        pedido: pedido,
        formaPago: FormaPago.EFECTIVO,
      });

      // Guardar factura
      const savedFactura = await this.facturaRepository.save(factura);

      // Obtener detalles del pedido
      const detallesPedido = await this.detallePedidoRepository.find({
        where: { pedido: { id: pedido.id } },
        relations: ['articuloManufacturado', 'articuloInsumo', 'promocion'],
      });

      // Crear detalles de factura
      for (const detallePedido of detallesPedido) {
        try {
          const detalleFactura =
            await this.detalleFacturaService.saveDetalleFromPedido(
              detallePedido,
              savedFactura,
            );
          if (detalleFactura) {
            console.log(
              `✅ Detalle de factura creado para: ${detalleFactura.id}`,
            );
          } else {
            console.log(
              `⚠️ Detalle de pedido omitido en factura: ${detallePedido.id} (promoción o sin producto)`,
            );
          }
        } catch (detalleError) {
          console.error(
            `❌ Error al crear detalle de factura para pedido ${detallePedido.id}:`,
            (detalleError as Error).message,
          );
          // Continuar con los otros detalles, no fallar toda la factura
        }
      }

      return savedFactura;
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Crea una nota de crédito (anulación de factura)
   */
  async crearNotaCredito(pedido: Pedido): Promise<SerializerFacturaDto> {
    try {
      const factura = await this.facturaRepository.findOne({
        where: { pedido: { id: pedido.id } },
        relations: [
          'pedido',
          'pedido.sucursal',
          'pedido.sucursal.domicilios',
          'pedido.sucursal.empresa',
        ],
      });

      if (!factura) {
        throw new BadRequestException(
          'No se encontró factura para el pedido dado.',
        );
      }

      if (factura.estado === 'anulada') {
        throw new BadRequestException('La factura ya está anulada.');
      }

      factura.estado = 'anulada';
      await this.facturaRepository.save(factura);

      return toDto(SerializerFacturaDto, {
        ...factura,
        pedido: {
          id: factura.pedido.id,
          numero: factura.pedido.id.toString().substring(0, 8),
          sucursal: factura.pedido.sucursal
            ? {
                id: factura.pedido.sucursal.id,
                nombre: factura.pedido.sucursal.nombre,
                horarioApertura: factura.pedido.sucursal.horarioApertura,
                horarioCierre: factura.pedido.sucursal.horarioCierre,
                domicilio:
                  factura.pedido.sucursal.domicilios &&
                  factura.pedido.sucursal.domicilios.length > 0
                    ? {
                        calle: factura.pedido.sucursal.domicilios[0].calle,
                        numero: factura.pedido.sucursal.domicilios[0].numero,
                        localidad:
                          factura.pedido.sucursal.domicilios[0].localidad,
                        codigoPostal:
                          factura.pedido.sucursal.domicilios[0].codigoPostal,
                      }
                    : undefined,
                empresa: factura.pedido.sucursal.empresa
                  ? {
                      nombre: factura.pedido.sucursal.empresa.nombre,
                    }
                  : undefined,
              }
            : undefined,
        },
      });
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  async findFacturasByEstado(estado: string): Promise<Factura[]> {
    return this.facturaRepository.find({
      where: { estado },
      relations: [
        'pedido',
        'pedido.sucursal',
        'pedido.sucursal.domicilios',
        'pedido.sucursal.empresa',
      ],
    });
  }

  async findFacturasByPedido(pedidoId: string): Promise<Factura[]> {
    return this.facturaRepository.find({
      where: { pedido: { id: pedidoId } },
      relations: [
        'pedido',
        'pedido.sucursal',
        'pedido.sucursal.domicilios',
        'pedido.sucursal.empresa',
      ],
    });
  }

  // ================== NUEVOS MÉTODOS PARA REPORTES Y ESTADÍSTICAS ==================

  /**
   * Obtener estadísticas generales de facturación
   */
  async getEstadisticasFacturacion(
    fechaDesde?: Date,
    fechaHasta?: Date,
  ): Promise<EstadisticasFacturacion> {
    try {
      const desde = fechaDesde || new Date(new Date().getFullYear(), 0, 1); // Inicio del año
      const hasta = fechaHasta || new Date(); // Hoy

      const queryBuilder = this.facturaRepository
        .createQueryBuilder('f')
        .leftJoin('f.pedido', 'p')
        .where('f.fechaFacturacion BETWEEN :desde AND :hasta', { desde, hasta })
        // Importante: incluir estados NULL (facturas nuevas sin estado) y sólo excluir las anuladas
        .andWhere('(f.estado IS NULL OR f.estado != :estadoAnulada)', {
          estadoAnulada: 'anulada',
        });

      // Estadísticas básicas
      const estadisticasBasicasRaw = await queryBuilder
        .select([
          'COUNT(f.id) as totalFacturas',
          'SUM(f.totalVenta) as ingresosTotales',
          'AVG(f.totalVenta) as promedioFactura',
          'MIN(f.totalVenta) as facturaMinima',
          'MAX(f.totalVenta) as facturaMaxima',
        ])
        .getRawOne<EstadisticasBasicasRaw>();

      // Algunos drivers (MySQL) retornan aliases en minúsculas
      const estadisticasBasicas = {
        totalFacturas:
          estadisticasBasicasRaw?.totalFacturas ??
          estadisticasBasicasRaw?.totalfacturas,
        ingresosTotales:
          estadisticasBasicasRaw?.ingresosTotales ??
          estadisticasBasicasRaw?.ingresostotales,
        promedioFactura:
          estadisticasBasicasRaw?.promedioFactura ??
          estadisticasBasicasRaw?.promediofactura,
        facturaMinima:
          estadisticasBasicasRaw?.facturaMinima ??
          estadisticasBasicasRaw?.facturaminima,
        facturaMaxima:
          estadisticasBasicasRaw?.facturaMaxima ??
          estadisticasBasicasRaw?.facturamaxima,
      };

      // Facturación por forma de pago
      const facturacionPorFormaPagoRaw = await this.facturaRepository
        .createQueryBuilder('f')
        .select([
          'f.formaPago as formaPago',
          'COUNT(f.id) as cantidad',
          'SUM(f.totalVenta) as total',
        ])
        .where('f.fechaFacturacion BETWEEN :desde AND :hasta', { desde, hasta })
        .andWhere('(f.estado IS NULL OR f.estado != :estadoAnulada)', {
          estadoAnulada: 'anulada',
        })
        .groupBy('f.formaPago')
        .getRawMany<FacturacionFormaPagoRaw>();
      const facturacionPorFormaPago = facturacionPorFormaPagoRaw.map((r) => ({
        formaPago: r.formaPago ?? r.formapago ?? '',
        cantidad: Number(r.cantidad ?? r.CANTIDAD ?? 0),
        total: Number(r.total ?? r.TOTAL ?? 0),
      }));

      // Facturación por día
      const facturacionPorDiaRaw = await this.facturaRepository
        .createQueryBuilder('f')
        .select([
          'DATE(f.fechaFacturacion) as fecha',
          'COUNT(f.id) as cantidad',
          'SUM(f.totalVenta) as total',
        ])
        .where('f.fechaFacturacion BETWEEN :desde AND :hasta', { desde, hasta })
        .andWhere('(f.estado IS NULL OR f.estado != :estadoAnulada)', {
          estadoAnulada: 'anulada',
        })
        .groupBy('DATE(f.fechaFacturacion)')
        .orderBy('fecha', 'ASC')
        .getRawMany<FacturacionPorDiaRaw>();
      const facturacionPorDia = facturacionPorDiaRaw.map((d) => ({
        fecha: d.fecha ?? '',
        cantidad: Number(d.cantidad ?? 0),
        total: Number(d.total ?? 0),
      }));

      return {
        periodo: { desde, hasta },
        estadisticasBasicas: {
          totalFacturas: Number(estadisticasBasicas.totalFacturas) || 0,
          ingresosTotales: Number(estadisticasBasicas.ingresosTotales) || 0,
          promedioFactura: Number(estadisticasBasicas.promedioFactura) || 0,
          facturaMinima: Number(estadisticasBasicas.facturaMinima) || 0,
          facturaMaxima: Number(estadisticasBasicas.facturaMaxima) || 0,
        },
        facturacionPorFormaPago,
        facturacionPorDia,
      };
    } catch (error) {
      throw ErrorManager.createSignatureError(
        `Error al obtener estadísticas de facturación: ${(error as Error).message}`,
      );
    }
  }

  /**
   * Obtener ranking de productos más facturados
   */
  async getRankingProductosFacturados(
    fechaDesde?: Date,
    fechaHasta?: Date,
  ): Promise<RankingProductoFacturado[]> {
    try {
      const desde = fechaDesde || new Date(new Date().getFullYear(), 0, 1);
      const hasta = fechaHasta || new Date();

      // 1) Intento principal: detalles de factura
      const ranking = await this.facturaRepository
        .createQueryBuilder('f')
        .innerJoin('detalle_factura', 'df', 'df.id_factura = f.id')
        .leftJoin(
          'articulo_manufacturado',
          'am',
          'am.id = df.id_articulo_manufacturado',
        )
        .leftJoin('articulo_insumo', 'ai', 'ai.id = df.id_articulo_insumo')
        .select([
          // Priorizar manufacturado; si no existe usar insumo
          'COALESCE(am.id, ai.id) as productoId',
          'COALESCE(am.denominacion, ai.denominacion) as nombreProducto',
          'SUM(df.cantidad) as cantidadFacturada',
          'SUM(df.subtotal) as ingresosTotales',
          'AVG(df.subtotal / NULLIF(df.cantidad,0)) as precioPromedio',
        ])
        .where('f.fechaFacturacion BETWEEN :desde AND :hasta', { desde, hasta })
        .andWhere('(f.estado IS NULL OR f.estado != :estadoAnulada)', {
          estadoAnulada: 'anulada',
        })
        .groupBy(
          'COALESCE(am.id, ai.id), COALESCE(am.denominacion, ai.denominacion)',
        )
        .orderBy('cantidadFacturada', 'DESC')
        .getRawMany<RankingProductoRaw>();
      if (!ranking.length) {
        // 2) Fallback: usar detalles de pedido vinculados a las facturas (por si no se generaron detalles_factura)
        const fallback = await this.facturaRepository
          .createQueryBuilder('f')
          .innerJoin('pedido', 'p', 'p.id = f.id_pedido')
          .innerJoin('detalle_pedido', 'dp', 'dp.id_pedido = p.id')
          .leftJoin(
            'articulo_manufacturado',
            'am',
            'am.id = dp.id_articulo_manufacturado',
          )
          .leftJoin('articulo_insumo', 'ai', 'ai.id = dp.id_articulo_insumo')
          .select([
            'COALESCE(am.id, ai.id) as productoId',
            'COALESCE(am.denominacion, ai.denominacion) as nombreProducto',
            'SUM(dp.cantidad) as cantidadFacturada',
            'SUM(dp.subtotal) as ingresosTotales',
            'AVG(dp.subtotal / NULLIF(dp.cantidad,0)) as precioPromedio',
          ])
          .where('f.fechaFacturacion BETWEEN :desde AND :hasta', {
            desde,
            hasta,
          })
          .andWhere('(f.estado IS NULL OR f.estado != :estadoAnulada)', {
            estadoAnulada: 'anulada',
          })
          .groupBy(
            'COALESCE(am.id, ai.id), COALESCE(am.denominacion, ai.denominacion)',
          )
          .orderBy('cantidadFacturada', 'DESC')
          .getRawMany<RankingProductoRaw>();
        return fallback.map((item, index) => ({
          posicion: index + 1,
          productoId: item.productoId ?? item.productoid,
          nombreProducto: (item.nombreProducto ?? item.nombreproducto) || '—',
          cantidadFacturada: Number(
            item.cantidadFacturada ?? item.cantidadfacturada ?? 0,
          ),
          ingresosTotales: Number(
            item.ingresosTotales ?? item.ingresostotales ?? 0,
          ),
          precioPromedio: Number(
            item.precioPromedio ?? item.preciopromedio ?? 0,
          ),
        }));
      }

      return ranking.map((item, index) => ({
        posicion: index + 1,
        productoId: item.productoId ?? item.productoid,
        nombreProducto: (item.nombreProducto ?? item.nombreproducto) || '—',
        cantidadFacturada: Number(
          item.cantidadFacturada ?? item.cantidadfacturada ?? 0,
        ),
        ingresosTotales: Number(
          item.ingresosTotales ?? item.ingresostotales ?? 0,
        ),
        precioPromedio: Number(item.precioPromedio ?? item.preciopromedio ?? 0),
      }));
    } catch (error) {
      throw ErrorManager.createSignatureError(
        `Error al obtener ranking de productos facturados: ${(error as Error).message}`,
      );
    }
  }

  /**
   * Obtener reportes de facturación con filtros avanzados
   */
  async getReporteFacturacion(filtros: {
    fechaDesde?: Date;
    fechaHasta?: Date;
    formaPago?: FormaPago;
    estado?: string;
    clienteId?: string;
    limit?: number;
    offset?: number;
  }): Promise<{
    facturas: ReporteFacturaDto[];
    total: number;
    estadisticas: EstadisticasFacturacion;
  }> {
    try {
      const queryBuilder = this.facturaRepository
        .createQueryBuilder('f')
        .leftJoin('f.pedido', 'p')
        .leftJoin('p.cliente', 'c')
        .select([
          'f.id',
          'f.fechaFacturacion',
          'f.totalVenta',
          'f.formaPago',
          'f.estado',
          'f.mpPaymentId',
          'p.id as pedidoId',
          'c.nombre as clienteNombre',
          'c.apellido as clienteApellido',
        ]);

      if (filtros.fechaDesde) {
        queryBuilder.andWhere('f.fechaFacturacion >= :fechaDesde', {
          fechaDesde: filtros.fechaDesde,
        });
      }

      if (filtros.fechaHasta) {
        queryBuilder.andWhere('f.fechaFacturacion <= :fechaHasta', {
          fechaHasta: filtros.fechaHasta,
        });
      }

      if (filtros.formaPago) {
        queryBuilder.andWhere('f.formaPago = :formaPago', {
          formaPago: filtros.formaPago,
        });
      }

      if (filtros.estado) {
        queryBuilder.andWhere('f.estado = :estado', { estado: filtros.estado });
      }

      if (filtros.clienteId) {
        queryBuilder.andWhere('c.id = :clienteId', {
          clienteId: filtros.clienteId,
        });
      }

      // Contar total de registros
      const total = await queryBuilder.getCount();

      // Aplicar paginación
      if (filtros.limit) {
        queryBuilder.limit(filtros.limit);
      }
      if (filtros.offset) {
        queryBuilder.offset(filtros.offset);
      }

      queryBuilder.orderBy('f.fechaFacturacion', 'DESC');

      const facturas = await queryBuilder.getRawMany<ReporteFacturaRaw>();

      // Calcular estadísticas del reporte
      const estadisticas = await this.getEstadisticasFacturacion(
        filtros.fechaDesde,
        filtros.fechaHasta,
      );

      return {
        facturas: facturas.map((f) => ({
          id: f.f_id,
          fechaFacturacion: f.f_fechaFacturacion,
          totalVenta: Number(f.f_totalVenta),
          formaPago: f.f_formaPago,
          estado: f.f_estado,
          mpPaymentId: f.f_mpPaymentId,
          pedido: {
            id: f.pedidoId,
          },
          cliente: {
            nombre: f.clienteNombre,
            apellido: f.clienteApellido,
          },
        })),
        total,
        estadisticas,
      };
    } catch (error) {
      throw ErrorManager.createSignatureError(
        `Error al obtener reporte de facturación: ${(error as Error).message}`,
      );
    }
  }

  /**
   * Obtener métricas de facturación por período
   */
  async getMetricasPorPeriodo(
    tipo: 'dia' | 'semana' | 'mes',
    fechaDesde?: Date,
    fechaHasta?: Date,
  ): Promise<MetricaPeriodo[]> {
    try {
      const desde = fechaDesde || new Date(new Date().getFullYear(), 0, 1);
      const hasta = fechaHasta || new Date();

      let agrupamiento: string;

      switch (tipo) {
        case 'dia':
          agrupamiento = 'DATE(f.fechaFacturacion)';
          break;
        case 'semana':
          agrupamiento = 'YEARWEEK(f.fechaFacturacion)';
          break;
        case 'mes':
          agrupamiento = 'DATE_FORMAT(f.fechaFacturacion, "%Y-%m")';
          break;
      }

      const metricas = await this.facturaRepository
        .createQueryBuilder('f')
        .select([
          `${agrupamiento} as periodo`,
          'COUNT(f.id) as cantidadFacturas',
          'SUM(f.totalVenta) as ingresosTotales',
          'AVG(f.totalVenta) as promedioFactura',
        ])
        .where('f.fechaFacturacion BETWEEN :desde AND :hasta', { desde, hasta })
        .andWhere('(f.estado IS NULL OR f.estado != :estadoAnulada)', {
          estadoAnulada: 'anulada',
        })
        .groupBy(agrupamiento)
        .orderBy('periodo', 'ASC')
        .getRawMany<MetricaPeriodoRaw>();

      return metricas.map((m) => ({
        periodo: m.periodo,
        cantidadFacturas: Number(m.cantidadFacturas ?? m.cantidadfacturas ?? 0),
        ingresosTotales: Number(m.ingresosTotales ?? m.ingresostotales ?? 0),
        promedioFactura: Number(m.promedioFactura ?? m.promediofactura ?? 0),
      }));
    } catch (error) {
      throw ErrorManager.createSignatureError(
        `Error al obtener métricas por período: ${(error as Error).message}`,
      );
    }
  }

  /**
   * Obtener top clientes por facturación
   */
  async getTopClientesPorFacturacion(
    limit: number = 10,
    fechaDesde?: Date,
    fechaHasta?: Date,
  ): Promise<TopClienteFacturacion[]> {
    try {
      const desde = fechaDesde || new Date(new Date().getFullYear(), 0, 1);
      const hasta = fechaHasta || new Date();

      const topClientes = await this.facturaRepository
        .createQueryBuilder('f')
        .innerJoin('f.pedido', 'p')
        .innerJoin('p.cliente', 'c')
        .select([
          'c.id as clienteId',
          'c.nombre as clienteNombre',
          'c.apellido as clienteApellido',
          'c.email as clienteEmail',
          'COUNT(f.id) as cantidadFacturas',
          'SUM(f.totalVenta) as totalFacturado',
        ])
        .where('f.fechaFacturacion BETWEEN :desde AND :hasta', { desde, hasta })
        .andWhere('(f.estado IS NULL OR f.estado != :estadoAnulada)', {
          estadoAnulada: 'anulada',
        })
        .groupBy('c.id, c.nombre, c.apellido, c.email')
        .orderBy('totalFacturado', 'DESC')
        .limit(limit)
        .getRawMany<TopClienteRaw>();

      return topClientes.map((cliente, index) => ({
        posicion: index + 1,
        clienteId: cliente.clienteId ?? cliente.clienteid,
        nombre: cliente.clienteNombre ?? cliente.clientenombre,
        apellido: cliente.clienteApellido ?? cliente.clienteapellido,
        email: cliente.clienteEmail ?? cliente.clienteemail,
        cantidadFacturas: Number(
          cliente.cantidadFacturas ?? cliente.cantidadfacturas ?? 0,
        ),
        totalFacturado: Number(
          cliente.totalFacturado ?? cliente.totalfacturado ?? 0,
        ),
        promedioFactura:
          Number(cliente.totalFacturado ?? cliente.totalfacturado ?? 0) /
          (Number(cliente.cantidadFacturas ?? cliente.cantidadfacturas) || 1),
      }));
    } catch (error) {
      throw ErrorManager.createSignatureError(
        `Error al obtener top clientes por facturación: ${(error as Error).message}`,
      );
    }
  }

  /**
   * Buscar facturas con filtros y paginación
   */
  async findAllWithFilters(filters: FacturaFilters): Promise<{
    data: Factura[];
    meta: {
      totalItems: number;
      itemsPerPage: number;
      currentPage: number;
      totalPages: number;
    };
  }> {
    try {
      const page = filters.page || 1;
      const limit = filters.limit || 10;
      const skip = (page - 1) * limit;

      const queryBuilder = this.facturaRepository
        .createQueryBuilder('factura')
        .leftJoinAndSelect('factura.pedido', 'pedido')
        .leftJoinAndSelect('pedido.cliente', 'cliente')
        .leftJoinAndSelect('pedido.domicilioEntrega', 'domicilioEntrega')
        .leftJoinAndSelect('pedido.sucursal', 'sucursal')
        .leftJoinAndSelect('sucursal.domicilios', 'sucursalDomicilios')
        .leftJoinAndSelect('sucursal.empresa', 'sucursalEmpresa')
        .leftJoinAndSelect('pedido.detallesPedido', 'detallesPedido')
        .leftJoinAndSelect(
          'detallesPedido.articuloManufacturado',
          'articuloManufacturado',
        )
        .leftJoinAndSelect('detallesPedido.articuloInsumo', 'articuloInsumo');

      // Aplicar filtros
      if (filters.estado) {
        queryBuilder.andWhere('factura.estado = :estado', {
          estado: filters.estado,
        });
      }

      if (filters.fechaDesde) {
        queryBuilder.andWhere('factura.fechaFacturacion >= :fechaDesde', {
          fechaDesde: filters.fechaDesde,
        });
      }

      if (filters.fechaHasta) {
        queryBuilder.andWhere('factura.fechaFacturacion <= :fechaHasta', {
          fechaHasta: filters.fechaHasta,
        });
      }

      if (filters.formaPago) {
        queryBuilder.andWhere('factura.formaPago = :formaPago', {
          formaPago: filters.formaPago,
        });
      }

      if (filters.clienteId) {
        queryBuilder.andWhere('pedido.clienteId = :clienteId', {
          clienteId: filters.clienteId,
        });
      }

      if (filters.nroFactura) {
        queryBuilder.andWhere('factura.nroFactura LIKE :nroFactura', {
          nroFactura: `%${filters.nroFactura}%`,
        });
      }

      // Ordenar por fecha de creación descendente
      queryBuilder.orderBy('factura.createdAt', 'DESC');

      // Contar total de elementos
      const totalItems = await queryBuilder.getCount();

      // Aplicar paginación
      const facturas = await queryBuilder.skip(skip).take(limit).getMany();

      // Transformar domicilios array a domicilio objeto para compatibilidad con frontend
      facturas.forEach((factura) => {
        if (
          factura.pedido?.sucursal?.domicilios &&
          factura.pedido.sucursal.domicilios.length > 0
        ) {
          const primerDomicilio = factura.pedido.sucursal.domicilios[0];
          (
            factura.pedido.sucursal as unknown as SucursalConDomicilio
          ).domicilio = {
            calle: primerDomicilio.calle,
            numero: primerDomicilio.numero,
            localidad: primerDomicilio.localidad,
            codigoPostal: primerDomicilio.codigoPostal,
          };
        }
      });

      const totalPages = Math.ceil(totalItems / limit);

      return {
        data: facturas,
        meta: {
          totalItems,
          itemsPerPage: limit,
          currentPage: page,
          totalPages,
        },
      };
    } catch (error) {
      throw ErrorManager.createSignatureError(
        `Error al obtener facturas con filtros: ${(error as Error).message}`,
      );
    }
  }

  /**
   * Anular una factura
   */
  async anularFactura(id: string, _motivo: string): Promise<Factura> {
    try {
      const factura = await this.findOne(id);

      if (!factura) {
        throw ErrorManager.createSignatureError('Factura no encontrada');
      }

      if (factura.estado === 'anulada') {
        throw ErrorManager.createSignatureError('La factura ya está anulada');
      }

      // Actualizar estado
      await this.facturaRepository.update(id, {
        estado: 'anulada',
      });

      // Retornar factura actualizada
      return this.findOne(id);
    } catch (error) {
      throw ErrorManager.createSignatureError(
        `Error al anular factura: ${(error as Error).message}`,
      );
    }
  }
}
