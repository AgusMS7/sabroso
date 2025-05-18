import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Loader } from '../../components/Loader/Loader';
import { Button } from '../../components/Botones/Button';

interface ArticuloManufacturado {
  id: string;
  denominacion: string;
  precioVenta: string;
  urlImagen?: string;
}

interface DetallePedido {
  id: string;
  cantidad: number;
  subtotal: string;
  subtotalCosto: string;
  articuloManufacturado: ArticuloManufacturado;
}

export const DetallePedidoClienteView = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [detalles, setDetalles] = useState<DetallePedido[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchDetalles = async () => {
      try {
        const response = await fetch(`${import.meta.env.VITE_BACKEND_URL || 'http://localhost:3000/api'}/pedidos/${id}/detalles`);
        if (!response.ok) throw new Error('No se pudo obtener el detalle del pedido');
        let data = await response.json();
        // Normalizar estructura para asegurar compatibilidad
        if (Array.isArray(data)) {
          data = data.map((detalle: any) => {
            const articulo = detalle.articuloManufacturado || detalle.producto || detalle || {};
            return {
              id: detalle.id || detalle.idArticuloManufacturado || articulo.id || Math.random(),
              cantidad: detalle.cantidad || detalle.cantidadPedida || 1,
              subtotal: detalle.subtotal || (detalle.cantidad && articulo.precioVenta ? (detalle.cantidad * Number(articulo.precioVenta)).toFixed(2) : '0'),
              subtotalCosto: detalle.subtotalCosto || '',
              articuloManufacturado: {
                id: articulo.id?.toString() || articulo.idArticuloManufacturado?.toString() || '',
                denominacion: articulo.denominacion || articulo.nombre || 'Producto',
                precioVenta: articulo.precioVenta?.toString() || articulo.precio?.toString() || '0',
              },
            };
          });
        } else if (data && typeof data === 'object' && Array.isArray(data.detalles)) {
          // Si la respuesta es un objeto con un array 'detalles'
          data = data.detalles.map((detalle: any) => {
            const articulo = detalle.articuloManufacturado || detalle.producto || detalle || {};
            return {
              id: detalle.id || detalle.idArticuloManufacturado || articulo.id || Math.random(),
              cantidad: detalle.cantidad || detalle.cantidadPedida || 1,
              subtotal: detalle.subtotal || (detalle.cantidad && articulo.precioVenta ? (detalle.cantidad * Number(articulo.precioVenta)).toFixed(2) : '0'),
              subtotalCosto: detalle.subtotalCosto || '',
              articuloManufacturado: {
                id: articulo.id?.toString() || articulo.idArticuloManufacturado?.toString() || '',
                denominacion: articulo.denominacion || articulo.nombre || 'Producto',
                precioVenta: articulo.precioVenta?.toString() || articulo.precio?.toString() || '0',
              },
            };
          });
        } else {
          data = [];
        }
        setDetalles(data);
      } catch (err) {
        setDetalles([]);
      } finally {
        setIsLoading(false);
      }
    };
    if (id) fetchDetalles();
  }, [id]);

  // Calcular total
  const total = detalles.reduce((acc, d) => acc + Number(d.subtotal), 0);

  return (
    <main className="min-h-screen bg-gradient-to-b from-amber-50 via-white to-amber-100 dark:from-neutral-900 dark:via-neutral-950 dark:to-neutral-900 flex flex-col items-center justify-center py-8">
      <section className="w-full max-w-3xl mx-auto p-0 bg-white/95 dark:bg-neutral-900/95 rounded-2xl shadow-2xl border border-amber-100 dark:border-amber-800 overflow-hidden min-h-[400px] relative z-10">
        <div className="flex items-center gap-2 px-4 pt-8 pb-4">
          <Button content="Volver" color="negro" type="button" callback={() => navigate(-1)} textSize="text-base" />
          <h1 className="text-3xl font-bold text-amber-600 dark:text-amber-400 ml-2 drop-shadow">Detalle del Pedido</h1>
        </div>
        <div className="px-2 sm:px-6 pb-8">
          {isLoading ? (
            <Loader texto="Cargando detalle..." closeLoading={setIsLoading} showCloseLoading={true} />
          ) : (Array.isArray(detalles) && detalles.length > 0) ? (
            <>
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8 mt-2">
                <div className="flex items-center gap-4">
                  <div className="rounded-full bg-amber-100 dark:bg-amber-900 p-3 flex items-center justify-center shadow">
                    <svg className="w-10 h-10 text-amber-500" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M3 7h18M3 12h18M3 17h18" /></svg>
                  </div>
                  <div>
                    <div className="text-xl font-semibold text-neutral-700 dark:text-neutral-200">Resumen de tu pedido</div>
                    <div className="text-base text-neutral-500 dark:text-neutral-400">{detalles.length} producto{detalles.length > 1 ? 's' : ''}</div>
                  </div>
                </div>
                <div className="flex flex-col items-end">
                  <span className="text-xs text-neutral-400">Fecha de consulta</span>
                  <span className="text-base font-medium text-neutral-700 dark:text-neutral-200">{new Date().toLocaleString('es-AR')}</span>
                </div>
              </div>
              <div className="flex flex-col gap-8 pb-8">
                {detalles.map((detalle) => (
                  <article key={detalle.id} className="flex flex-col sm:flex-row gap-6 p-6 bg-white dark:bg-neutral-900 rounded-2xl shadow-lg border border-amber-100 dark:border-amber-800 w-full min-w-0 min-h-[140px] transition-transform hover:scale-[1.015] hover:shadow-amber-200 dark:hover:shadow-amber-900">                    {/* Imagen o ícono */}
                    <div className="flex-shrink-0 flex items-center justify-center w-full sm:w-36 h-28 sm:h-36 bg-amber-100 dark:bg-amber-900 rounded-xl overflow-hidden shadow-inner">
                      {detalle.articuloManufacturado?.urlImagen ? (
                        <img 
                          src={detalle.articuloManufacturado.urlImagen.includes('placeholder.com') ? '/pizza.jpg' : detalle.articuloManufacturado.urlImagen} 
                          alt={detalle.articuloManufacturado.denominacion}
                          className="w-full h-full object-cover hover:scale-110 transition-transform duration-500"
                          onError={(e) => {
                            const target = e.target as HTMLImageElement;
                            target.onerror = null;
                            target.src = '/pizza.jpg';
                          }}
                        />
                      ) : (
                        <img 
                          src="/pizza.jpg" 
                          alt="Imagen de producto por defecto" 
                          className="w-full h-full object-cover hover:scale-110 transition-transform duration-500"
                        />
                      )}
                    </div>
                    {/* Info principal */}
                    <div className="flex flex-col flex-1 min-w-0 gap-2 justify-center">
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 w-full">
                        <div className="text-2xl font-extrabold text-neutral-800 dark:text-neutral-100 break-words drop-shadow-sm w-full sm:w-auto">{detalle.articuloManufacturado.denominacion}</div>
                        <div className="text-sm text-neutral-500 dark:text-neutral-400 whitespace-nowrap break-all w-full sm:w-auto">ID: {detalle.articuloManufacturado.id}</div>
                      </div>
                      <div className="text-xs text-neutral-400 break-all">Código interno: #{detalle.id}</div>
                      <div className="flex flex-wrap gap-6 mt-2 w-full">
                        <span className="block text-lg font-medium text-neutral-700 dark:text-neutral-200"><span className="font-semibold">Cantidad:</span> {detalle.cantidad}</span>
                        <span className="block text-lg font-medium text-neutral-700 dark:text-neutral-200"><span className="font-semibold">Precio unitario:</span> $ {Number(detalle.articuloManufacturado.precioVenta).toLocaleString('es-AR', { minimumFractionDigits: 2 })}</span>
                        <span className="block text-lg font-medium text-green-600 dark:text-green-300"><span className="font-semibold">Subtotal:</span> $ {Number(detalle.subtotal).toLocaleString('es-AR', { minimumFractionDigits: 2 })}</span>
                      </div>
                    </div>
                  </article>
                ))}
                {/* TOTAL siempre visible debajo de los productos */}
                <div className="flex flex-col md:flex-row md:items-center md:justify-between mt-10 gap-4 w-full">
                  <div className="flex items-center gap-2 text-neutral-500 dark:text-neutral-400 text-base">
                    <svg className="w-5 h-5 text-amber-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3" /></svg>
                    <span>Recuerda: puedes consultar el estado de tu pedido en la sección "Mis pedidos".</span>
                  </div>
                  <span className="text-2xl font-bold text-amber-600 dark:text-amber-300 bg-amber-50 dark:bg-amber-900 rounded px-6 py-3 border border-amber-100 dark:border-amber-800 shadow">
                    Total: $ {total.toLocaleString('es-AR', { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>
            </>
          ) : (
            <div className="rounded bg-rose-50 text-rose-700 p-8 text-center font-medium dark:bg-rose-900 dark:text-rose-100 min-h-[120px] flex items-center justify-center text-xl">
              No hay detalles para este pedido.
            </div>
          )}
        </div>
      </section>
    </main>
  );
};
