import React, { useState } from 'react';
import DashboardKPICard from './DashboardKPICard';
import { EstadosSelect, PedidoStatus } from '../../Utils/PlanillaUtils';
import { Button } from '../Botones/Button';
import { useSucursal } from '../../context/SucursalProvider';

// Simulación de pedidos, reemplazar por fetch real
const pedidosSimulados = [
  {
    id: 1,
    estado: PedidoStatus.PENDIENTE_PAGO,
    cliente: 'Juan',
    total: 1200,
    fechaAlta: new Date().toISOString(),
    fechaModificacion: new Date().toISOString(),
    horaEstimadaFinalizacion: '14:00',
    totalCosto: 1000,
    direccion: 'Calle Falsa 123',
    telefono: '123456789',
    tipoEnvio: 'DELIVERY', // Valor por defecto
    formaPago: 'EFECTIVO' // Valor por defecto
  },
  {
    id: 2,
    estado: PedidoStatus.PREPARACION,
    cliente: 'Ana',
    total: 1500,
    fechaAlta: new Date().toISOString(),
    fechaModificacion: new Date().toISOString(),
    horaEstimadaFinalizacion: '15:00',
    totalCosto: 1200,
    direccion: 'Avenida Siempre Viva 742',
    telefono: '987654321',
    tipoEnvio: 'TAKE_AWAY', // Valor por defecto
    formaPago: 'MERCADO_PAGO' // Valor por defecto
  },
  {
    id: 3,
    estado: PedidoStatus.EN_CAMINO,
    cliente: 'Luis',
    total: 900,
    fechaAlta: new Date().toISOString(),
    fechaModificacion: new Date().toISOString(),
    horaEstimadaFinalizacion: '16:00',
    totalCosto: 800,
    direccion: 'Boulevard Central 456',
    telefono: '555555555',
    tipoEnvio: 'DELIVERY', // Valor por defecto
    formaPago: 'EFECTIVO' // Valor por defecto
  },
];

export const DashboardPedidosHoyAdmin: React.FC = () => {
  const { sucursalActiva } = useSucursal();
  const [pedidos, setPedidos] = useState(pedidosSimulados);

  // Simulación de cambio de estado
  const handleEstadoChange = (e: React.ChangeEvent<HTMLSelectElement>, pedidoId: number) => {
    const nuevoEstado = e.target.value;
    setPedidos((prev) =>
      prev.map((p) => (p.id === pedidoId ? { ...p, estado: nuevoEstado as PedidoStatus } : p))
    );
    // Aquí deberías llamar a la API real para actualizar el estado
    // await setEstadoDePedido(nuevoEstado, pedidoId);
  };

  return (
    <div className="rounded-xl bg-dark-surface shadow-card-dark p-6 min-h-[220px]">
      <div className="flex flex-col gap-2 mb-4 border-b border-border-dark-subtle pb-3">
        <h2 className="text-xl font-bold font-display text-text-dark-primary">
          Seguimiento de Pedidos Activos
        </h2>
        {sucursalActiva && (
          <div className="text-sm text-text-dark-secondary">
            📍 Sucursal: <span className="text-accent-cyan font-medium">{sucursalActiva.nombre}</span>
          </div>
        )}
      </div>
      {pedidos.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm text-left text-text-dark-secondary">
            <thead className="bg-dark-primary/50 uppercase font-semibold">
              <tr className="border-b border-border-dark-subtle">
                <th className="py-3 px-4 text-left">ID</th>
                <th className="py-3 px-4 text-left">Cliente</th>
                <th className="py-3 px-4 text-left">Total</th>
                <th className="py-3 px-4 text-left">Estado</th>
                <th className="py-3 px-4 text-center">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-dark-subtle">
              {pedidos.map((pedido) => (
                <tr key={pedido.id} className="hover:bg-dark-primary/30 transition-colors">
                  <td className="py-3 px-4 font-medium text-text-dark-primary whitespace-nowrap">#{pedido.id}</td>
                  <td className="py-3 px-4 whitespace-nowrap">{pedido.cliente}</td>
                  <td className="py-3 px-4 text-accent-magenta font-semibold whitespace-nowrap">${pedido.total}</td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <EstadosSelect currentStatus={pedido.estado} onChange={(e) => handleEstadoChange(e, pedido.id)} className="bg-dark-primary border-border-dark-subtle text-text-dark-secondary focus:ring-accent-cyan focus:border-accent-cyan" />
                  </td>
                  <td className="py-3 px-4 text-center whitespace-nowrap">
                    <Button 
                      className="bg-accent-cyan/80 hover:bg-accent-cyan text-dark-primary px-3 py-1.5 rounded-md text-xs transition-colors shadow-sm hover:shadow-md"
                      type="button" 
                      content="Ver"
                      // Add navigation or modal logic here 
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="text-center text-text-dark-secondary py-8">No hay pedidos activos en este momento.</p>
      )}
    </div>
  );
};

export default DashboardPedidosHoyAdmin;
