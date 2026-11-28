import { Base } from '../../API/BaseAPIInterface';
import { Cliente } from './Cliente';
import { Domicilio } from './Domicilio';
import { DetallePedidoComplete } from './DetallePedido';

/**
 * Interfaz que representa la estructura completa de un pedido
 * desde el endpoint /pedidos/{id}/completo
 */
export interface PedidoCompleto extends Base {
  total: number | null | string;
  estado: string | null;
  fechaAlta?: string | null;  // Campo opcional ya que puede venir como fechaPedido
  fechaPedido?: string | null; // Alternativa al campo fechaAlta según la API
  fechaModificacion?: string | null;
  horaEstimadaFinalizacion: string | null;
  totalCosto?: number | null | string;
  tipoEnvio: string | null;
  formaPago: string | null;
  domicilioEntrega?: Domicilio;
  cliente: Cliente;
  sucursal?: {
    id: string;
    nombre: string;
    horarioApertura?: string;
    horarioCierre?: string;
    empresa?: {
      id?: string;
      nombre?: string;
    };
    domicilio?: {
      calle?: string;
      numero?: number;
      localidad?: string;
      codigoPostal?: string;
    };
  };
  // Detalles del pedido incluidos en la misma respuesta
  detalles?: DetallePedidoComplete[];
}
