import React from 'react';
import { Button } from '../../Botones/Button';

interface Props {
  open: boolean;
  onClose: () => void;
  loading?: boolean;
  productoNombre?: string;
  promociones?: { id: string; denominacion: string; activa: boolean; deletedAt?: string | null }[];
  onConfirmDelete?: () => void;
}

export const ProductoDependenciesModal: React.FC<Props> = ({ open, onClose, loading, productoNombre, promociones = [], onConfirmDelete }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-dark-surface rounded-xl shadow-card-dark w-full max-w-lg border border-border-dark-subtle">
        <div className="p-5 border-b border-border-dark-subtle">
          <h2 className="text-lg font-display text-text-dark-primary">Dependencias del Producto</h2>
          <p className="text-sm text-text-dark-secondary mt-1">Antes de eliminar, revisa las promociones que serán afectadas.</p>
        </div>
        <div className="p-5 max-h-[50vh] overflow-y-auto space-y-4">
          {loading ? (
            <p className="text-text-dark-secondary">Cargando dependencias...</p>
          ) : promociones.length === 0 ? (
            <p className="text-text-dark-secondary">No hay promociones que incluyan este producto. La eliminación sólo afectará al producto.</p>
          ) : (
            <div>
              <p className="text-text-dark-primary mb-2"><strong>{productoNombre}</strong> aparece en <span className="text-accent-magenta font-semibold">{promociones.length}</span> promoción(es):</p>
              <ul className="divide-y divide-border-dark-subtle">
                {promociones.map(p => (
                  <li key={p.id} className="py-2 flex items-center justify-between">
                    <div>
                      <p className="text-sm text-text-dark-primary">{p.denominacion}</p>
                      <p className="text-xs text-text-dark-secondary">{p.activa ? 'Activa' : 'Inactiva'}{p.deletedAt ? ' (Eliminada)' : ''}</p>
                    </div>
                    <span className={`text-xs px-2 py-1 rounded-full border ${p.activa ? 'text-accent-cyan border-accent-cyan/40' : 'text-text-dark-secondary border-border-dark-subtle'}`}>{p.activa ? 'Activa' : 'Inactiva'}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-4 text-xs text-text-dark-secondary bg-dark-primary/40 p-3 rounded-md border border-border-dark-subtle">
                Al eliminar el producto se aplicará <strong>soft delete en cascada</strong> a estas promociones.
              </div>
            </div>
          )}
        </div>
        <div className="p-5 border-t border-border-dark-subtle flex justify-end gap-3">
          <Button type="button" content="Cancelar" callback={onClose} className="bg-dark-primary hover:bg-dark-primary/70 text-text-dark-primary px-4 py-2 rounded-md" />
          <Button type="button" content="Eliminar" callback={onConfirmDelete} className="bg-accent-magenta hover:bg-accent-magenta-hover text-dark-primary px-4 py-2 rounded-md" />
        </div>
      </div>
    </div>
  );
};
