import React, { useState, useEffect } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faTag, faExclamationCircle, faInfoCircle } from '@fortawesome/free-solid-svg-icons';
import { MoonLoader } from 'react-spinners';
import { PromocionProductoDto } from '../../Interfaces/ABM/Promocion';
import { ItemCarrito } from '../../Interfaces/ClientSide/CarritoItem';
import PromocionService from '../../API/Requests/PromocionRequests/PromocionService';
import { TarjetaPromocionCliente } from './TarjetaPromocionCliente';
import { notify } from '../Toast/ToastAlert';
import { esPromocionVigente, calcularTiempoRestante } from '../../Utils/PromocionUtils';

interface SeccionPromocionesProps {
  sucursalId?: string;
  onAgregarCarrito: (item: ItemCarrito) => void;
  className?: string;
  title?: string;
  limit?: number;
}

export const SeccionPromociones: React.FC<SeccionPromocionesProps> = ({
  sucursalId,
  onAgregarCarrito,
  className = '',
  title = '🎉 ¡Ofertas Irresistibles!',
  limit,
}) => {
  const [promociones, setPromociones] = useState<PromocionProductoDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const cargarPromociones = async () => {
      setIsLoading(true);
      setError(null);

      try {
        const data = await PromocionService.getPromocionesComoProductos(sucursalId);

        // Adaptar datos y calcular vigencia real
        const promocionesAdaptadas = data
          .map((promo: any) => {
            // Calcular precio original basado en los productos incluidos
            const precioOriginalCalculado = (promo.detalles || []).reduce((total: number, detalle: any) => {
              return total + ((detalle.articuloManufacturado?.precioVenta || 0) * detalle.cantidad);
            }, 0);

            // Verificar vigencia actual
            const esVigente = esPromocionVigente(
              promo.fechaDesde,
              promo.fechaHasta,
              promo.horaDesde,
              promo.horaHasta
            );

            // Calcular tiempo restante
            const tiempoRestante = calcularTiempoRestante(promo.fechaHasta, promo.horaHasta);

            // Calcular descuento real según el tipo de promoción
            let precioFinal = 0;
            let porcentajeDescuento = 0;
            let ahorro = 0;

            if (promo.tipoPromocion === 'PRECIO_FIJO') {
              // Precio fijo: precioPromocional es el precio final
              precioFinal = promo.precioPromocional ?? precioOriginalCalculado;
              ahorro = Math.max(0, precioOriginalCalculado - precioFinal);
              porcentajeDescuento = precioOriginalCalculado > 0
                ? Math.round((ahorro / precioOriginalCalculado) * 100)
                : 0;
            } else if (promo.tipoPromocion === 'DESCUENTO') {
              // Descuento porcentual: precioPromocional es el porcentaje
              porcentajeDescuento = Math.min(100, Math.max(0, promo.precioPromocional ?? 0));
              ahorro = precioOriginalCalculado * (porcentajeDescuento / 100);
              precioFinal = precioOriginalCalculado - ahorro;
            } else {
              // Fallback: si no hay tipo definido, usar precio original
              precioFinal = precioOriginalCalculado;
              porcentajeDescuento = 0;
              ahorro = 0;
            }

            return {
              ...promo,
              precio: precioFinal,
              precioOriginal: precioOriginalCalculado,
              descuento: {
                porcentaje: porcentajeDescuento,
                mensaje: porcentajeDescuento > 0 ? `¡${porcentajeDescuento}% de descuento!` : '',
                ahorro: ahorro,
                precioOriginal: precioOriginalCalculado,
                precioPromocional: precioFinal,
              },
              stock: {
                disponible: promo.activa && esVigente && !tiempoRestante.haExpirado,
                cantidad: 999, // TODO: Implementar verificación de stock real si se necesita
                articulosSinStock: [],
              },
              vigencia: {
                fechaDesde: promo.fechaDesde,
                fechaHasta: promo.fechaHasta,
                horaDesde: promo.horaDesde,
                horaHasta: promo.horaHasta,
                vigente: esVigente,
                enHorario: esVigente,
                diasRestantes: Math.max(0, tiempoRestante.dias),
              },
              detalles: (promo.detalles || []).map((d: any) => ({
                articulo: d.articuloManufacturado?.denominacion || 'Producto',
                articuloId: d.articuloManufacturado?.id || '',
                cantidad: d.cantidad,
                precioUnitario: d.articuloManufacturado?.precioVenta || 0,
                subtotal: (d.articuloManufacturado?.precioVenta || 0) * d.cantidad,
              })),
            };
          })
          .filter((promo: any) => promo.activa); // Solo mostrar promociones activas

        setPromociones(promocionesAdaptadas);
      } catch (err) {
        console.error('Error al cargar promociones:', err);
        setError('Error al cargar las promociones');
      } finally {
        setIsLoading(false);
      }
    };

    cargarPromociones();
  }, [sucursalId, limit]);

  const handleAgregarCarrito = (promocion: PromocionProductoDto) => {
    try {
      const itemCarrito: ItemCarrito = {
        id: promocion.id,
        tipo: 'PROMOCION',
        denominacion: promocion.denominacion,
        precio: promocion.precio,
        cantidad: 1,
        imagen: promocion.urlImagen,
        idPromocion: promocion.id,
        promocion: promocion,
        esPromocion: true,
        descuentoInfo: promocion.descuento,
        detallesPromocion: promocion.detalles,
      };

      onAgregarCarrito(itemCarrito);
      notify(`¡Promoción "${promocion.denominacion}" agregada al carrito!`, 'success');
    } catch (error) {
      console.error('Error al agregar promoción al carrito:', error);
      notify('Error al agregar la promoción al carrito', 'error');
    }
  };

  if (isLoading) {
    return (
      <div className={`flex items-center justify-center p-8 ${className}`}>
        <MoonLoader color="#00d4ff" size={40} />
        <span className="ml-3 text-text-dark-secondary">Cargando promociones...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div
        className={`rounded-lg border border-red-500/20 bg-red-500/10 p-6 text-center ${className}`}
      >
        <FontAwesomeIcon icon={faExclamationCircle} className="mb-2 text-2xl text-red-400" />
        <p className="text-red-400">{error}</p>
      </div>
    );
  }

  if (promociones.length === 0) {
    return null; // No mostrar nada si no hay promociones
  }

  return (
    <div className={className}>
      <div className="mb-6">
        <h2 className="flex items-center text-2xl font-bold text-text-dark-primary">
          <FontAwesomeIcon icon={faTag} className="mr-3 text-accent-cyan" />
          {title}
        </h2>
        <p className="mt-1 text-text-dark-secondary">
          🔥 Combos únicos con descuentos increíbles por tiempo limitado
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
        {promociones.map((promocion) => (
          <TarjetaPromocionCliente
            key={promocion.id}
            promocion={promocion}
            onAgregarCarrito={handleAgregarCarrito}
          />
        ))}
      </div>
    </div>
  );
};
