import React, { useState } from 'react';
import { Button } from '../Botones/Button';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faTimes, faCircleCheck, faTriangleExclamation, faCircleXmark, faMagnifyingGlass } from '@fortawesome/free-solid-svg-icons';
import { ValidacionCarrito } from '../../Interfaces/ClientSide/DetallePedido';

interface ValidacionCarritoModalProps {
  validacion: ValidacionCarrito | null;
  triggerClassName?: string;
}

// Deducción de tipo de item
const getTipoLabel = (item: any) => {
  if (item.tipoDetalle) return item.tipoDetalle; // si backend ya lo manda
  if (item.idArticuloManufacturado) return 'MANUFACTURADO';
  if (item.idArticuloInsumo) return 'INSUMO';
  if (item.idPromocion) return 'PROMOCION';
  return 'ITEM';
};

const getEstado = (item: any) => {
  if (item.error) return 'ERROR';
  if (item.advertencia) return 'ADVERTENCIA';
  return 'OK';
};

const badge = (estado: string) => {
  switch (estado) {
    case 'ERROR':
      return <span className="inline-flex items-center gap-1 rounded-md bg-red-500/15 px-2 py-0.5 text-[10px] font-semibold text-red-300"><FontAwesomeIcon icon={faCircleXmark} /> ERROR</span>;
    case 'ADVERTENCIA':
      return <span className="inline-flex items-center gap-1 rounded-md bg-yellow-500/15 px-2 py-0.5 text-[10px] font-semibold text-yellow-300"><FontAwesomeIcon icon={faTriangleExclamation} /> MIN</span>;
    default:
      return <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300"><FontAwesomeIcon icon={faCircleCheck} /> OK</span>;
  }
};

export const ValidacionCarritoModal: React.FC<ValidacionCarritoModalProps> = ({ validacion, triggerClassName = 'hidden' }) => {
  const [open, setOpen] = useState(false);
  if (!validacion) return null;
  const items = validacion.itemsDetalle || [];

  return (
    <>
      <Button
        type="button"
        content={<span className="flex items-center gap-2"><FontAwesomeIcon icon={faMagnifyingGlass} className="text-xs" /> Detalle Stock</span>}
        callback={() => setOpen(true)}
        className={`${triggerClassName} w-full rounded-lg bg-dark-input hover:bg-dark-hover text-text-dark-secondary text-xs font-medium py-2 transition-colors`}
        title="Ver detalle completo de la validación de stock"
      />
      {open && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-dark-primary/80 backdrop-blur-sm p-4" onClick={() => setOpen(false)}>
          <div className="mt-14 w-full max-w-5xl rounded-xl bg-dark-surface shadow-card-dark ring-1 ring-border-dark-subtle/60" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-4 border-b border-border-dark-subtle px-6 py-4">
              <div>
                <h2 className="font-display text-xl text-text-dark-primary">Detalle Validación de Stock</h2>
                <p className="mt-0.5 text-xs text-text-dark-secondary">{validacion.esValido ? 'Todos los ítems válidos para confirmar el pedido' : 'Existen ítems con problemas, ajusta cantidades antes de confirmar.'}</p>
              </div>
              <Button type="button" content={<FontAwesomeIcon icon={faTimes} />} callback={() => setOpen(false)} className="rounded-md p-2 text-text-dark-secondary hover:bg-dark-hover hover:text-accent-cyan" title="Cerrar" />
            </div>
            <div className="max-h-[70vh] overflow-auto px-6 py-4">
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="border-b border-border-dark-subtle text-[11px] uppercase tracking-wide text-text-dark-secondary">
                    <th className="py-2 pr-3 text-left font-semibold">Tipo</th>
                    <th className="py-2 pr-3 text-left font-semibold">Denominación</th>
                    <th className="py-2 pr-3 text-left font-semibold">Cant.</th>
                    <th className="py-2 pr-3 text-left font-semibold">Stock Disp.</th>
                    <th className="py-2 pr-3 text-left font-semibold">Stock Mín.</th>
                    <th className="py-2 pr-3 text-left font-semibold">Quedaría</th>
                    <th className="py-2 pr-3 text-left font-semibold">Estado</th>
                    <th className="py-2 pr-3 text-left font-semibold">Mensaje</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((it: any, idx: number) => {
                    const estado = getEstado(it);
                    return (
                      <tr key={idx} className="border-b border-border-dark-subtle/40 hover:bg-dark-primary/60 transition-colors">
                        <td className="py-1.5 pr-3 align-top font-mono text-[11px] text-text-dark-secondary">{getTipoLabel(it)}</td>
                        <td className="py-1.5 pr-3 align-top text-text-dark-primary font-medium">{it.denominacion}</td>
                        <td className="py-1.5 pr-3 align-top text-text-dark-secondary">{it.cantidadSolicitada}</td>
                        <td className="py-1.5 pr-3 align-top text-text-dark-secondary">{it.stockActual ?? (it.stockDisponible ?? '-')}</td>
                        <td className="py-1.5 pr-3 align-top text-text-dark-secondary">{it.stockMinimo ?? '-'}</td>
                        <td className="py-1.5 pr-3 align-top text-text-dark-secondary">{typeof it.stockQuedaria !== 'undefined' ? it.stockQuedaria : (typeof it.stockQuedariaInsumo !== 'undefined' ? it.stockQuedariaInsumo : '-')}</td>
                        <td className="py-1.5 pr-3 align-top">{badge(estado)}</td>
                        <td className="py-1.5 pr-3 align-top text-[11px] text-text-dark-secondary max-w-[240px]">{it.error || it.advertencia || 'Ok'}</td>
                      </tr>
                    );
                  })}
                  {items.length === 0 && (
                    <tr>
                      <td colSpan={8} className="py-10 text-center text-text-dark-secondary">Sin detalles</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-border-dark-subtle px-6 py-4">
              <div className="flex flex-wrap items-center gap-3 text-[10px] text-text-dark-secondary">
                <span className="flex items-center gap-1">{badge('OK')} <span className="hidden sm:inline">= Stock suficiente</span></span>
                <span className="flex items-center gap-1">{badge('ADVERTENCIA')} <span className="hidden sm:inline">= Queda bajo mínimo</span></span>
                <span className="flex items-center gap-1">{badge('ERROR')} <span className="hidden sm:inline">= Stock insuficiente</span></span>
              </div>
              <Button type="button" content="Cerrar" callback={() => setOpen(false)} className="w-full sm:w-auto rounded-lg bg-accent-cyan px-5 py-2.5 text-sm font-semibold text-dark-primary hover:bg-accent-cyan-hover" />
            </div>
          </div>
        </div>
      )}
    </>
  );
};
