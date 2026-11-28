import { ApiProperty } from '@nestjs/swagger';
import { EstadoPedido } from '../../enums/estado-pedido.enum';
import { TipoEnvio } from '../../enums/tipo-envio.enum';

/**
 * DTO para estadísticas de cola de pedidos
 */
export class QueueStatsDto {
  @ApiProperty({ description: 'Número total de pedidos activos en cola' })
  totalActivePedidos: number;

  @ApiProperty({ description: 'Número de pedidos en preparación' })
  pedidosEnPreparacion: number;

  @ApiProperty({ description: 'Número de pedidos pendientes de entrega' })
  pedidosPendientesEntrega: number;

  @ApiProperty({ description: 'Número de pedidos en camino' })
  pedidosEnCamino: number;

  @ApiProperty({ description: 'Tiempo promedio de preparación en minutos' })
  tiempoPromedioPreparacion: number;

  @ApiProperty({
    description: 'Tiempo estimado de espera para nuevos pedidos en minutos',
  })
  tiempoEstimadoEspera: number;

  @ApiProperty({ description: 'Número de pedidos por tipo de envío' })
  pedidosPorTipoEnvio: {
    delivery: number;
    takeaway: number;
  };

  @ApiProperty({ description: 'Indicador de horario pico' })
  esPeriodoPico: boolean;

  @ApiProperty({ description: 'Última actualización de las estadísticas' })
  ultimaActualizacion: Date;
}

/**
 * DTO para un pedido en la cola
 */
export class QueuePedidoDto {
  @ApiProperty({ description: 'ID del pedido' })
  id: string;

  @ApiProperty({ description: 'Fecha y hora del pedido' })
  fechaPedido: Date;

  @ApiProperty({ description: 'Hora estimada de finalización' })
  horaEstimadaFinalizacion: Date;

  @ApiProperty({ description: 'Estado actual del pedido', enum: EstadoPedido })
  estado: EstadoPedido;

  @ApiProperty({ description: 'Tipo de envío', enum: TipoEnvio })
  tipoEnvio: TipoEnvio;

  @ApiProperty({
    description: 'Tiempo transcurrido desde el pedido en minutos',
  })
  tiempoTranscurrido: number;

  @ApiProperty({ description: 'Tiempo restante estimado en minutos' })
  tiempoRestante: number;

  @ApiProperty({ description: 'Número de productos en el pedido' })
  numeroProductos: number;

  @ApiProperty({
    description: 'Complejidad del pedido',
    enum: ['low', 'medium', 'high'],
  })
  complejidad: 'low' | 'medium' | 'high';

  @ApiProperty({ description: 'Prioridad del pedido (1=baja, 5=alta)' })
  prioridad: number;

  // Campos adicionales para enriquecer el dashboard (opcionales)
  @ApiProperty({ description: 'Total del pedido', required: false })
  total?: number;

  @ApiProperty({ description: 'Nombre completo del cliente', required: false })
  clienteNombre?: string;

  @ApiProperty({ description: 'Forma de pago', required: false })
  formaPago?: string;

  @ApiProperty({ description: 'Fecha de creación/alta', required: false })
  fechaCreacion?: Date;
}

/**
 * DTO para información completa de la cola
 */
export class QueueCompleteDto {
  @ApiProperty({
    description: 'Estadísticas generales de la cola',
    type: QueueStatsDto,
  })
  estadisticas: QueueStatsDto;

  @ApiProperty({
    description: 'Lista de pedidos activos en cola',
    type: [QueuePedidoDto],
  })
  pedidosActivos: QueuePedidoDto[];
}

/**
 * DTO para capacidad de la cocina
 */
export class KitchenCapacityDto {
  @ApiProperty({ description: 'Número de cocineros disponibles' })
  cocinerosDisponibles: number;

  @ApiProperty({ description: 'Número máximo de pedidos simultáneos' })
  capacidadMaxima: number;

  @ApiProperty({ description: 'Número actual de pedidos en preparación' })
  pedidosEnPreparacion: number;

  @ApiProperty({ description: 'Porcentaje de utilización de la cocina' })
  porcentajeUtilizacion: number;

  @ApiProperty({ description: 'Eficiencia promedio de la cocina (0-1)' })
  eficienciaPromedio: number;

  @ApiProperty({ description: 'Tiempo promedio por pedido en minutos' })
  tiempoPromedioPorPedido: number;
}

/**
 * DTO para pronóstico de tiempo de entrega
 */
export class DeliveryForecastDto {
  @ApiProperty({ description: 'Tiempo estimado base en minutos' })
  tiempoBase: number;

  @ApiProperty({ description: 'Factor de cola actual' })
  factorCola: number;

  @ApiProperty({ description: 'Factor de horario pico' })
  factorHorarioPico: number;

  @ApiProperty({ description: 'Factor de complejidad' })
  factorComplejidad: number;

  @ApiProperty({ description: 'Factor de capacidad de cocina' })
  factorCapacidad: number;

  @ApiProperty({ description: 'Tiempo total estimado en minutos' })
  tiempoTotalEstimado: number;

  @ApiProperty({ description: 'Hora estimada de finalización' })
  horaEstimadaFinalizacion: Date;

  @ApiProperty({
    description: 'Rango de confianza del tiempo estimado (±minutos)',
  })
  rangoConfianza: number;
}

/**
 * DTO para métricas históricas
 */
export class HistoricalMetricsDto {
  @ApiProperty({
    description: 'Tiempo promedio de preparación en la última hora',
  })
  tiempoPromedioUltimaHora: number;

  @ApiProperty({
    description: 'Tiempo promedio de preparación en el día actual',
  })
  tiempoPromedioHoy: number;

  @ApiProperty({
    description: 'Número de pedidos completados en la última hora',
  })
  pedidosCompletadosUltimaHora: number;

  @ApiProperty({ description: 'Número de pedidos completados hoy' })
  pedidosCompletadosHoy: number;

  @ApiProperty({
    description: 'Eficiencia de la cocina en las últimas 2 horas',
  })
  eficienciaUltimas2Horas: number;

  @ApiProperty({
    description:
      'Tendencia de demanda (1=creciente, 0=estable, -1=decreciente)',
  })
  tendenciaDemanda: number;
}
