import { FormaPago } from './forma-pago.enum';

export enum EstadoPedido {
  PENDIENTE_PAGO = 'PENDIENTE_PAGO',
  PAGADO = 'PAGADO',
  PREPARACION = 'PREPARACION',
  PENDIENTE_ENTREGA = 'PENDIENTE_ENTREGA',
  EN_CAMINO = 'EN_CAMINO',
  CANCELADO = 'CANCELADO',
  NOTA_CREDITO = 'NOTA_CREDITO',
  COMPLETADO = 'COMPLETADO',
}

// Configuración de transiciones válidas
export const EstadoPedidoTransitions: Record<
  EstadoPedido,
  (formaPago: FormaPago) => EstadoPedido[]
> = {
  [EstadoPedido.PENDIENTE_PAGO]: (formaPago: FormaPago) =>
    formaPago === FormaPago.EFECTIVO
      ? [EstadoPedido.PREPARACION, EstadoPedido.CANCELADO]
      : [EstadoPedido.PAGADO, EstadoPedido.CANCELADO],

  [EstadoPedido.PAGADO]: (formaPago: FormaPago) =>
    formaPago === FormaPago.EFECTIVO
      ? [EstadoPedido.COMPLETADO]
      : [EstadoPedido.PREPARACION, EstadoPedido.NOTA_CREDITO],

  [EstadoPedido.PREPARACION]: (formaPago: FormaPago) =>
    formaPago === FormaPago.EFECTIVO
      ? [EstadoPedido.CANCELADO, EstadoPedido.PENDIENTE_ENTREGA]
      : [EstadoPedido.NOTA_CREDITO, EstadoPedido.PENDIENTE_ENTREGA],

  [EstadoPedido.PENDIENTE_ENTREGA]: (formaPago: FormaPago) =>
    formaPago === FormaPago.EFECTIVO
      ? [
          EstadoPedido.CANCELADO,
          EstadoPedido.EN_CAMINO,
          EstadoPedido.PAGADO,
          EstadoPedido.COMPLETADO,
        ]
      : [
          EstadoPedido.NOTA_CREDITO,
          EstadoPedido.EN_CAMINO,
          EstadoPedido.COMPLETADO,
        ],

  [EstadoPedido.EN_CAMINO]: (formaPago: FormaPago) =>
    formaPago === FormaPago.EFECTIVO
      ? [
          EstadoPedido.CANCELADO,
          EstadoPedido.PENDIENTE_ENTREGA,
          EstadoPedido.PAGADO,
          EstadoPedido.COMPLETADO,
        ]
      : [
          EstadoPedido.NOTA_CREDITO,
          EstadoPedido.PENDIENTE_ENTREGA,
          EstadoPedido.COMPLETADO,
        ],

  [EstadoPedido.CANCELADO]: () => [],

  [EstadoPedido.NOTA_CREDITO]: () => [],

  [EstadoPedido.COMPLETADO]: (_formaPago: FormaPago) => [
    EstadoPedido.NOTA_CREDITO,
  ],
};

// Función para validar transiciones
export function isValidNextState(
  currentState: EstadoPedido,
  newState: EstadoPedido,
  formaPago: FormaPago,
): boolean {
  const validStates = EstadoPedidoTransitions[currentState](formaPago);
  return validStates.includes(newState);
}
