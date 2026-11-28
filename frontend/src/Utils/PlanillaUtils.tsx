import { PedidoPlanilla } from '../Interfaces/ABM/PedidoPlanilla';
import { ChangeEvent, useEffect } from 'react';
import { useUser } from '../context/UserProvider';
import { employeeRoles } from './Constants/UserRoles';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faClock, faCreditCard, faKitchenSet, faBoxOpen, 
  faTruckFast, faCheckCircle, faTimesCircle, faFileInvoiceDollar, faSpinner, faQuestionCircle
} from '@fortawesome/free-solid-svg-icons';

export enum PedidoStatus {
  PENDIENTE_PAGO = 'PENDIENTE_PAGO',
  PAGADO = 'PAGADO',
  PREPARACION = 'PREPARACION',
  PENDIENTE_ENTREGA = 'PENDIENTE_ENTREGA',
  EN_CAMINO = 'EN_CAMINO',
  CANCELADO = 'CANCELADO',
  NOTA_CREDITO = 'NOTA_CREDITO', // Usualmente es un estado de Factura, pero si se usa para Pedido también
  COMPLETADO = 'COMPLETADO', // Equivalente a ENTREGADO
}

// Definición de los estilos y metadatos para cada estado del pedido
export const statusMapping: Record<PedidoStatus, {
  label: string;
  icon: any; // Tipo de FontAwesomeIcon
  textColor: string;
  bgColor: string;
  borderColor: string;
  transiciones?: PedidoStatus[]; // Estados a los que se puede transicionar desde este
  esInicial?: boolean; // Si puede ser un estado inicial para un nuevo pedido (relevante para selects de creación)
}> = {
  [PedidoStatus.PENDIENTE_PAGO]: {
    label: 'Pendiente Pago',
    icon: faClock,
    textColor: 'text-yellow-400',
    bgColor: 'bg-yellow-400/10',
    borderColor: 'border-yellow-400/30',
    transiciones: [PedidoStatus.PAGADO, PedidoStatus.CANCELADO],
    esInicial: true,
  },
  [PedidoStatus.PAGADO]: {
    label: 'Pagado',
    icon: faCreditCard,
    textColor: 'text-accent-cyan',
    bgColor: 'bg-accent-cyan/10',
    borderColor: 'border-accent-cyan/30',
    transiciones: [PedidoStatus.PREPARACION, PedidoStatus.CANCELADO, PedidoStatus.PENDIENTE_ENTREGA], // Puede ir a preparación o directo a pendiente entrega si no requiere cocina
  },
  [PedidoStatus.PREPARACION]: {
    label: 'En Preparación',
    icon: faKitchenSet,
    textColor: 'text-blue-400',
    bgColor: 'bg-blue-400/10',
    borderColor: 'border-blue-400/30',
    transiciones: [PedidoStatus.PENDIENTE_ENTREGA, PedidoStatus.CANCELADO],
  },
  [PedidoStatus.PENDIENTE_ENTREGA]: {
    label: 'Pendiente Entrega',
    icon: faBoxOpen,
    textColor: 'text-purple-400',
    bgColor: 'bg-purple-400/10',
    borderColor: 'border-purple-400/30',
    transiciones: [PedidoStatus.EN_CAMINO, PedidoStatus.COMPLETADO, PedidoStatus.CANCELADO], // Completado si es retiro en local y se entrega
  },
  [PedidoStatus.EN_CAMINO]: {
    label: 'En Camino',
    icon: faTruckFast,
    textColor: 'text-indigo-400',
    bgColor: 'bg-indigo-400/10',
    borderColor: 'border-indigo-400/30',
    transiciones: [PedidoStatus.COMPLETADO, PedidoStatus.CANCELADO], // Ojo, podría haber un estado "PROBLEMA_ENTREGA"
  },
  [PedidoStatus.COMPLETADO]: { // Asumimos que COMPLETADO es Entregado
    label: 'Entregado',
    icon: faCheckCircle,
    textColor: 'text-green-400',
    bgColor: 'bg-green-400/10',
    borderColor: 'border-green-400/30',
    transiciones: [PedidoStatus.NOTA_CREDITO], // Desde completado solo se podría generar una nota de crédito
  },
  [PedidoStatus.CANCELADO]: {
    label: 'Cancelado',
    icon: faTimesCircle,
    textColor: 'text-accent-magenta',
    bgColor: 'bg-accent-magenta/10',
    borderColor: 'border-accent-magenta/30',
    transiciones: [], // Estado final
  },
  [PedidoStatus.NOTA_CREDITO]: {
    label: 'Nota de Crédito',
    icon: faFileInvoiceDollar,
    textColor: 'text-slate-500', // Un color más neutro o distintivo para Nota de Crédito
    bgColor: 'bg-slate-500/10',
    borderColor: 'border-slate-500/30',
    transiciones: [], // Estado final
  },
};

// Función para obtener los estilos de un estado específico
export const getStatusStylesForPlanilla = (status?: PedidoStatus | string | null) => {
  if (status && statusMapping[status as PedidoStatus]) {
    return statusMapping[status as PedidoStatus];
  }
  return { // Estilo por defecto o para estados desconocidos
    label: status || 'Desconocido',
    icon: faQuestionCircle,
    textColor: 'text-text-dark-secondary',
    bgColor: 'bg-dark-input',
    borderColor: 'border-border-dark-subtle',
    transiciones: [],
  };
};

interface EstadoSelectProps {
  pedido?: PedidoPlanilla | null;
  currentStatus: PedidoStatus | string;
  onChange: (e: ChangeEvent<HTMLSelectElement>) => void;
  className?: string;
  disabled?: boolean;
}

export const EstadosSelect = ({ currentStatus, onChange, className, disabled }: EstadoSelectProps) => {
  const currentStyle = getStatusStylesForPlanilla(currentStatus as PedidoStatus);
  
  // Filtrar opciones válidas basadas en las transiciones del estado actual
  // O mostrar todos si no hay transiciones definidas (o es un estado desconocido)
  const opcionesDisponibles = currentStyle.transiciones?.length 
    ? currentStyle.transiciones
    : Object.values(PedidoStatus); // Fallback a todos si no hay transiciones explícitas

  // Asegurarse que el estado actual esté siempre en las opciones para que no desaparezca al seleccionar
  const allOptionsMap = new Map<string, {label: string}>();
  if(statusMapping[currentStatus as PedidoStatus]) {
      allOptionsMap.set(currentStatus, { label: statusMapping[currentStatus as PedidoStatus].label});
  }
  
  opcionesDisponibles.forEach(statusKey => {
      if(statusMapping[statusKey as PedidoStatus]){
          allOptionsMap.set(statusKey, {label: statusMapping[statusKey as PedidoStatus].label });
      }
  });

  return (
    <select
      value={currentStatus || ''} // El valor del select es el estado actual
      onChange={onChange}
      disabled={disabled}
      className={className || 
        `w-full appearance-none rounded-md py-1.5 pl-3 pr-8 text-xs font-semibold shadow-sm 
        focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-offset-dark-surface focus:ring-accent-cyan 
        transition-colors duration-200 
        ${currentStyle.bgColor} ${currentStyle.textColor} border ${currentStyle.borderColor}`}
    >
      {Array.from(allOptionsMap.entries()).map(([statusValue, statusMeta]) => (
        <option key={statusValue} value={statusValue} >
          {statusMeta.label}
        </option>
      ))}
    </select>
  );
};

// El EstadosSelectFiltro se simplifica, ya que los estilos y opciones se manejan en PedidosView
// Este solo necesita pasar el callback y el className
interface EstadosSelectFiltroProps {
  value: string;
  callback: (e: ChangeEvent<HTMLSelectElement>) => void;
  className?: string;
}
export const EstadosSelectFiltro = ({ value, callback, className }: EstadosSelectFiltroProps) => {
  return (
    <select
      id="selectFiltro"
      value={value}
      onChange={callback}
      className={className || 
        `w-full sm:w-auto px-4 py-2.5 bg-dark-input text-text-dark-primary border border-border-dark-text-input 
        rounded-lg focus:outline-none focus:ring-2 focus:ring-accent-cyan focus:border-accent-cyan 
        transition-colors duration-300 appearance-none pr-8 shadow-sm`}
    >
      <option value="TODOS">Todos los Estados</option>
      {Object.entries(statusMapping).map(([key, statusMeta]) => (
        <option key={key} value={key}>{statusMeta.label}</option>
      ))}
    </select>
  );
};
