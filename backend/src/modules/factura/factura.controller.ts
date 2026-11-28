import {
  Controller,
  Post,
  Body,
  Param,
  Get,
  Query,
  Patch,
  Res,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBody,
  ApiParam,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/decorator/roles.guard';
import { Roles } from '../auth/decorator/roles.decorator';
import { Factura } from 'src/domain/entities/factura.entity';
import {
  CreateFacturaDto,
  UpdateFacturaDto,
} from 'src/domain/dtos/factura/factura.dto';
import { FacturaService, AltaPedidoFacturaDto } from './factura.service';
import { BaseController } from 'src/common/bases/base.controller';
import { SerializerFacturaDto } from 'src/domain/dtos/factura/serializer-factura.dto';
import { PedidoService } from '../pedido/pedido.service';
import { FormaPago } from 'src/domain/enums/forma-pago.enum';
import { toDto } from 'src/common/util/transform-dto.util';
import { Response } from 'express';
import { PdfService } from 'src/common/services/pdf.service';
import { SimplePdfService } from 'src/common/services/simple-pdf.service';
import { ReliablePdfService } from 'src/common/services/reliable-pdf.service';

@ApiTags('Factura')
@Controller('factura')
export class FacturaController extends BaseController<
  Factura,
  CreateFacturaDto,
  UpdateFacturaDto
> {
  constructor(
    protected readonly facturaService: FacturaService,
    private readonly pedidoService: PedidoService,
    private readonly pdfService: PdfService,
    private readonly simplePdfService: SimplePdfService,
    private readonly reliablePdfService: ReliablePdfService,
  ) {
    super(facturaService);
  }

  @Post('alta-pedido/:pedidoId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('cajero', 'administrador')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Crear factura desde pedido con alta' })
  @ApiParam({ name: 'pedidoId', description: 'ID del pedido' })
  @ApiBody({ type: AltaPedidoFacturaDto })
  @ApiResponse({
    status: 201,
    description: 'Factura creada exitosamente',
    type: SerializerFacturaDto,
  })
  async createFacturaFromPedido(
    @Param('pedidoId') pedidoId: string,
    @Body() facturaAltaDto: AltaPedidoFacturaDto,
  ): Promise<SerializerFacturaDto> {
    const pedido = await this.pedidoService.findOne(pedidoId);

    const factura = await this.facturaService.saveFacturaFromPedidoAlta(
      pedido,
      facturaAltaDto,
    );

    return toDto(SerializerFacturaDto, {
      id: factura.id,
      fechaFacturacion: new Date(factura.fechaFacturacion),
      mpPaymentId: factura.mpPaymentId,
      mpMerchantOrderId: factura.mpMerchantOrderId,
      mpPreferenceId: factura.mpPreferenceId,
      mpPaymentType: factura.mpPaymentType,
      formaPago: factura.formaPago,
      totalVenta: factura.totalVenta,
      pedido: {
        id: factura.pedido.id,
        numero: factura.pedido.id.toString().substring(0, 8),
      },
      createdAt: new Date(factura.createdAt),
      updatedAt: new Date(),
    });
  }

  @Post('pago-efectivo/:pedidoId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('cajero', 'administrador')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Crear factura después de pago en efectivo' })
  @ApiParam({ name: 'pedidoId', description: 'ID del pedido' })
  @ApiResponse({
    status: 201,
    description: 'Factura creada exitosamente',
    type: SerializerFacturaDto,
  })
  async createFacturaEfectivo(
    @Param('pedidoId') pedidoId: string,
  ): Promise<SerializerFacturaDto> {
    const pedido = await this.pedidoService.findOne(pedidoId);
    const factura =
      await this.facturaService.saveFacturaAfterPagoEfectivo(pedido);

    return toDto(SerializerFacturaDto, {
      id: factura.id,
      fechaFacturacion: new Date(factura.fechaFacturacion),
      formaPago: FormaPago.EFECTIVO,
      totalVenta: factura.totalVenta,
      pedido: {
        id: factura.pedido.id,
        numero: factura.pedido.id.toString().substring(0, 8),
      },
      createdAt: new Date(factura.createdAt),
      updatedAt: new Date(),
    });
  }

  @Post('nota-credito/:pedidoId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('cajero', 'administrador')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Crear nota de crédito para un pedido' })
  @ApiParam({ name: 'pedidoId', description: 'ID del pedido' })
  @ApiResponse({
    status: 201,
    description: 'Nota de crédito creada exitosamente',
    type: SerializerFacturaDto,
  })
  async createNotaCredito(
    @Param('pedidoId') pedidoId: string,
  ): Promise<SerializerFacturaDto> {
    const pedido = await this.pedidoService.findOne(pedidoId);
    return this.facturaService.crearNotaCredito(pedido);
  }

  @Get('estado/:estado')
  @ApiOperation({ summary: 'Obtener facturas por estado' })
  @ApiParam({ name: 'estado', description: 'Estado de las facturas' })
  @ApiResponse({
    status: 200,
    description: 'Lista de facturas',
    type: [SerializerFacturaDto],
  })
  async getFacturasByEstado(
    @Param('estado') estado: string,
  ): Promise<SerializerFacturaDto[]> {
    const facturas = await this.facturaService.findFacturasByEstado(estado);
    return facturas.map((factura) =>
      toDto(SerializerFacturaDto, {
        ...factura,
        pedido: {
          id: factura.pedido.id,
          numero: factura.pedido.id.toString().substring(0, 8),
        },
      }),
    );
  }

  @Get('pedido/:pedidoId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('cajero', 'administrador')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Obtener facturas por pedido' })
  @ApiParam({ name: 'pedidoId', description: 'ID del pedido' })
  @ApiResponse({
    status: 200,
    description: 'Lista de facturas del pedido',
    type: [SerializerFacturaDto],
  })
  async getFacturasByPedido(
    @Param('pedidoId') pedidoId: string,
  ): Promise<SerializerFacturaDto[]> {
    const facturas = await this.facturaService.findFacturasByPedido(pedidoId);
    return facturas.map((factura) =>
      toDto(SerializerFacturaDto, {
        ...factura,
        pedido: {
          id: factura.pedido.id,
          numero: factura.pedido.id.toString().substring(0, 8),
        },
      }),
    );
  }

  // ================== NUEVOS ENDPOINTS PARA REPORTES Y ESTADÍSTICAS ==================

  @Get('estadisticas')
  @ApiOperation({ summary: 'Obtener estadísticas generales de facturación' })
  @ApiResponse({ status: 200, description: 'Estadísticas de facturación' })
  async getEstadisticasFacturacion(
    @Query('fechaDesde') fechaDesde?: string,
    @Query('fechaHasta') fechaHasta?: string,
  ): Promise<any> {
    const desde = fechaDesde ? new Date(fechaDesde) : undefined;
    const hasta = fechaHasta ? new Date(fechaHasta) : undefined;
    return this.facturaService.getEstadisticasFacturacion(desde, hasta);
  }

  @Get('ranking/productos')
  @ApiOperation({ summary: 'Obtener ranking de productos más facturados' })
  @ApiResponse({
    status: 200,
    description: 'Ranking de productos por facturación',
  })
  async getRankingProductosFacturados(
    @Query('fechaDesde') fechaDesde?: string,
    @Query('fechaHasta') fechaHasta?: string,
  ): Promise<any[]> {
    const desde = fechaDesde ? new Date(fechaDesde) : undefined;
    const hasta = fechaHasta ? new Date(fechaHasta) : undefined;
    return this.facturaService.getRankingProductosFacturados(desde, hasta);
  }

  @Get('reportes')
  @ApiOperation({ summary: 'Obtener reporte de facturación con filtros' })
  @ApiResponse({ status: 200, description: 'Reporte de facturación' })
  async getReporteFacturacion(
    @Query('fechaDesde') fechaDesde?: string,
    @Query('fechaHasta') fechaHasta?: string,
    @Query('formaPago') formaPago?: FormaPago,
    @Query('estado') estado?: string,
    @Query('clienteId') clienteId?: string,
    @Query('limit') limit?: number,
    @Query('offset') offset?: number,
  ): Promise<any> {
    const filtros = {
      fechaDesde: fechaDesde ? new Date(fechaDesde) : undefined,
      fechaHasta: fechaHasta ? new Date(fechaHasta) : undefined,
      formaPago,
      estado,
      clienteId,
      limit,
      offset,
    };
    return this.facturaService.getReporteFacturacion(filtros);
  }

  @Get('metricas/:tipo')
  @ApiOperation({ summary: 'Obtener métricas de facturación por período' })
  @ApiParam({ name: 'tipo', description: 'Tipo de período: dia, semana, mes' })
  @ApiResponse({ status: 200, description: 'Métricas por período' })
  async getMetricasPorPeriodo(
    @Param('tipo') tipo: 'dia' | 'semana' | 'mes',
    @Query('fechaDesde') fechaDesde?: string,
    @Query('fechaHasta') fechaHasta?: string,
  ): Promise<any[]> {
    const desde = fechaDesde ? new Date(fechaDesde) : undefined;
    const hasta = fechaHasta ? new Date(fechaHasta) : undefined;
    return this.facturaService.getMetricasPorPeriodo(tipo, desde, hasta);
  }

  @Get('top-clientes')
  @ApiOperation({ summary: 'Obtener top clientes por facturación' })
  @ApiResponse({ status: 200, description: 'Top clientes por facturación' })
  async getTopClientesPorFacturacion(
    @Query('limit') limit?: number,
    @Query('fechaDesde') fechaDesde?: string,
    @Query('fechaHasta') fechaHasta?: string,
  ): Promise<any[]> {
    const desde = fechaDesde ? new Date(fechaDesde) : undefined;
    const hasta = fechaHasta ? new Date(fechaHasta) : undefined;
    return this.facturaService.getTopClientesPorFacturacion(
      limit || 10,
      desde,
      hasta,
    );
  }

  @Get('dashboard')
  @ApiOperation({
    summary: 'Obtener datos completos para dashboard de facturación',
  })
  @ApiResponse({
    status: 200,
    description: 'Datos del dashboard de facturación',
  })
  async getDashboardFacturacion(
    @Query('fechaDesde') fechaDesde?: string,
    @Query('fechaHasta') fechaHasta?: string,
  ): Promise<any> {
    const desde = fechaDesde ? new Date(fechaDesde) : undefined;
    const hasta = fechaHasta ? new Date(fechaHasta) : undefined;

    const [estadisticas, rankingProductos, topClientes, metricasDiarias] =
      await Promise.all([
        this.facturaService.getEstadisticasFacturacion(desde, hasta),
        this.facturaService.getRankingProductosFacturados(desde, hasta),
        this.facturaService.getTopClientesPorFacturacion(5, desde, hasta),
        this.facturaService.getMetricasPorPeriodo('dia', desde, hasta),
      ]);

    return {
      estadisticas,
      rankingProductos: rankingProductos.slice(0, 10),
      topClientes,
      metricasDiarias,
      periodo: { desde, hasta },
    };
  }

  // ================== ENDPOINTS CRUD ESTÁNDAR ==================

  @Get('list')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('cajero', 'administrador')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Obtener todas las facturas con paginación y filtros',
  })
  @ApiResponse({ status: 200, description: 'Lista paginada de facturas' })
  async getAllFacturas(
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10,
    @Query('estado') estado?: string,
    @Query('fechaDesde') fechaDesde?: string,
    @Query('fechaHasta') fechaHasta?: string,
    @Query('formaPago') formaPago?: FormaPago,
    @Query('clienteId') clienteId?: string,
    @Query('nroFactura') nroFactura?: string,
  ): Promise<any> {
    try {
      const facturas = await this.facturaService.findAllWithFilters({
        estado,
        fechaDesde,
        fechaHasta,
        formaPago,
        clienteId,
        nroFactura,
        page: Number(page),
        limit: Number(limit),
      });

      return {
        data: facturas.data.map((factura) => ({
          ...factura,
          pedido: factura.pedido
            ? {
                id: factura.pedido.id,
                fechaPedido: factura.pedido.fechaPedido,
                total: factura.pedido.total,
                estado: factura.pedido.estado,
                tipoEnvio: factura.pedido.tipoEnvio,
                cliente: factura.pedido.cliente,
                domicilioEntrega: factura.pedido.domicilioEntrega,
                detallesPedido: factura.pedido.detallesPedido,
              }
            : null,
        })),
        meta: facturas.meta,
      };
    } catch (error) {
      throw error instanceof Error ? error : new Error(String(error));
    }
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener factura por ID' })
  @ApiParam({ name: 'id', description: 'ID de la factura' })
  @ApiResponse({
    status: 200,
    description: 'Factura encontrada',
    type: SerializerFacturaDto,
  })
  async findOne(@Param('id') id: string): Promise<any> {
    try {
      const factura = await this.facturaService.findOne(id);

      return {
        ...factura,
        pedido: factura.pedido
          ? {
              id: factura.pedido.id,
              fechaPedido: factura.pedido.fechaPedido,
              total: factura.pedido.total,
              estado: factura.pedido.estado,
              tipoEnvio: factura.pedido.tipoEnvio,
              horaEstimadaFinalizacion: factura.pedido.horaEstimadaFinalizacion,
              cliente: factura.pedido.cliente,
              domicilioEntrega: factura.pedido.domicilioEntrega,
              detallesPedido: factura.pedido.detallesPedido,
              sucursal: factura.pedido.sucursal,
            }
          : null,
      };
    } catch (error) {
      throw error instanceof Error ? error : new Error(String(error));
    }
  }

  @Get(':id/pdf')
  @ApiOperation({ summary: 'Descargar PDF de factura' })
  @ApiParam({ name: 'id', description: 'ID de la factura' })
  @ApiResponse({ status: 200, description: 'PDF de la factura' })
  async downloadPdf(
    @Param('id') id: string,
    @Res() res: Response,
  ): Promise<void> {
    try {
      console.log('📄 Generando PDF para factura:', id);

      // Obtener la factura con todas las relaciones
      const factura = await this.facturaService.findOne(id);

      if (!factura) {
        res.status(404).json({
          message: 'Factura no encontrada',
          error: 'NOT_FOUND',
          statusCode: 404,
        });
        return;
      }

      // Generar PDF usando ReliablePdfService
      const pdfBuffer =
        await this.reliablePdfService.generateFacturaPdf(factura);

      // Configurar headers para descarga
      const filename = `factura_${factura.id.substring(0, 8)}.pdf`;

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="${filename}"`,
      );
      res.setHeader('Content-Length', pdfBuffer.length);

      // Log para debugging
      console.log('📄 Headers configurados:', {
        filename,
        contentType: 'application/pdf',
        bufferLength: pdfBuffer.length,
      });

      // Enviar archivo
      res.send(pdfBuffer);

      console.log('✅ Archivo generado exitosamente:', filename);
    } catch (error) {
      console.error('❌ Error generando archivo:', error);
      res.status(500).json({
        message: 'Error al generar archivo de factura',
        error: (error as Error).message,
        statusCode: 500,
      });
    }
  }

  @Patch(':id/anular')
  @ApiOperation({ summary: 'Anular una factura' })
  @ApiParam({ name: 'id', description: 'ID de la factura' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        motivo: { type: 'string', description: 'Motivo de anulación' },
        motivoAnulacion: {
          type: 'string',
          description: 'Motivo de anulación (alternativo)',
        },
      },
      required: ['motivo'],
    },
  })
  @ApiResponse({ status: 200, description: 'Factura anulada exitosamente' })
  async anularFactura(
    @Param('id') id: string,
    @Body() datos: { motivo: string; motivoAnulacion?: string },
  ): Promise<any> {
    try {
      const factura = await this.facturaService.findOne(id);

      if (!factura) {
        throw new Error('Factura no encontrada');
      }

      if (factura.estado === 'anulada') {
        throw new Error('La factura ya está anulada');
      }

      // Actualizar estado a anulada
      const facturaAnulada = await this.facturaService.anularFactura(
        id,
        datos.motivo,
      );

      return {
        ...facturaAnulada,
        mensaje: 'Factura anulada exitosamente',
      };
    } catch (error) {
      throw error instanceof Error ? error : new Error(String(error));
    }
  }
}
