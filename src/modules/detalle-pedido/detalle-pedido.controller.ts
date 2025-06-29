import { Controller, Get, Post, Body, Param, Delete, ParseUUIDPipe, Put } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiParam, ApiResponse, ApiBody } from '@nestjs/swagger';
import { DetallePedido } from 'src/domain/entities/detalle-pedido.entity';
import { CreateDetallePedidoDto, DetallePedidoSimpleDto, UpdateDetallePedidoDto } from 'src/domain/dtos/detalle-pedido/detalle-pedido.dto';
import { DetallePedidoService } from './detalle-pedido.service';
import { BaseController } from 'src/common/bases/base.controller';
import { SerializerDetallePedidoDto } from 'src/domain/dtos/detalle-pedido/serializer-detalle-pedido.dto';

@ApiTags('Detalle Pedido')
@Controller('detalle-pedido')
export class DetallePedidoController extends BaseController<DetallePedido, CreateDetallePedidoDto, UpdateDetallePedidoDto> {
  constructor(protected readonly service: DetallePedidoService) {
    super(service);
  }

  @Get('pedido/:pedidoId')
  @ApiOperation({ summary: 'Obtener detalles por ID de pedido' })
  @ApiParam({ name: 'pedidoId', description: 'ID del pedido' })
  @ApiResponse({ status: 200, description: 'Detalles encontrados', type: [DetallePedidoSimpleDto] })
  async getByPedidoId(@Param('pedidoId', ParseUUIDPipe) pedidoId: string): Promise<DetallePedidoSimpleDto[]> {
    return this.service.getByPedidoId(pedidoId);
  }

  @Post('bulk')
  @ApiOperation({ summary: 'Crear múltiples detalles de pedido a la vez' })
  @ApiBody({ type: [CreateDetallePedidoDto] })
  @ApiResponse({ status: 201, description: 'Detalles creados correctamente', type: [SerializerDetallePedidoDto] })
  async createBulk(@Body() dtos: CreateDetallePedidoDto[]): Promise<SerializerDetallePedidoDto[]> {
    return this.service.createBulk(dtos);
  }

  @Put('actualizar-cantidad/:id')
  @ApiOperation({ summary: 'Actualizar la cantidad de un detalle de pedido' })
  @ApiParam({ name: 'id', description: 'ID del detalle de pedido' })
  @ApiBody({ schema: { properties: { cantidad: { type: 'number' } } } })
  @ApiResponse({ status: 200, description: 'Cantidad actualizada correctamente', type: SerializerDetallePedidoDto })
  async actualizarCantidad(
    @Param('id', ParseUUIDPipe) id: string,
    @Body('cantidad') cantidad: number
  ): Promise<SerializerDetallePedidoDto> {
    return this.service.actualizarCantidad(id, cantidad);
  }

  @Get('calcular-totales/:pedidoId')
  @ApiOperation({ summary: 'Calcular totales de un pedido' })
  @ApiParam({ name: 'pedidoId', description: 'ID del pedido' })
  @ApiResponse({ status: 200, description: 'Totales calculados correctamente' })
  async calcularTotales(@Param('pedidoId', ParseUUIDPipe) pedidoId: string): Promise<{ total: number, totalCosto: number }> {
    return this.service.calcularTotalesPedido(pedidoId);
  }

  @Delete('eliminar-por-pedido/:pedidoId')
  @ApiOperation({ summary: 'Eliminar todos los detalles de un pedido' })
  @ApiParam({ name: 'pedidoId', description: 'ID del pedido' })
  @ApiResponse({ status: 200, description: 'Detalles eliminados correctamente' })
  async eliminarPorPedido(@Param('pedidoId', ParseUUIDPipe) pedidoId: string): Promise<void> {
    return this.service.eliminarPorPedido(pedidoId);
  }
}