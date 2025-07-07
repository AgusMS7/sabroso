import React, { useState, useEffect } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faTag, faExclamationCircle, faInfoCircle } from '@fortawesome/free-solid-svg-icons';
import { MoonLoader } from 'react-spinners';
import { PromocionProductoDto } from '../../Interfaces/ABM/Promocion';
import { ItemCarrito } from '../../Interfaces/ClientSide/CarritoItem';
import PromocionService from '../../API/Requests/PromocionRequests/PromocionService';
import { TarjetaPromocion } from './TarjetaPromocion';
import { notify } from '../Toast/ToastAlert';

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
  title = '🎉 Promociones Especiales',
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

        // Adaptar si no trae los campos de producto
        const promocionesAdaptadas = data.map((promo: any) => ({
          ...promo,
          precio: promo.precioPromocional ?? 0,
          precioOriginal: promo.precioPromocional ?? 0,
          descuento: {
            porcentaje: 0,
            mensaje: '',
            ahorro: 0,
            precioOriginal: promo.precioPromocional ?? 0,
            precioPromocional: promo.precioPromocional ?? 0,
          },
          stock: {
            disponible: true,
            cantidad: 999,
            articulosSinStock: [],
          },
          vigencia: {
            fechaDesde: promo.fechaDesde,
            fechaHasta: promo.fechaHasta,
            horaDesde: promo.horaDesde,
            horaHasta: promo.horaHasta,
            vigente: true,
            enHorario: true,
            diasRestantes: 1,
          },
          detalles: (promo.detalles || []).map((d: any) => ({
            articulo: d.articuloManufacturado?.denominacion || 'Producto',
            articuloId: d.articuloManufacturado?.id || '',
            cantidad: d.cantidad,
            precioUnitario: d.articuloManufacturado?.precioVenta || 0,
            subtotal: (d.articuloManufacturado?.precioVenta || 0) * d.cantidad,
          })),
        }));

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
          Aprovecha estas ofertas especiales disponibles ahora
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {promociones.map((promocion) => (
          <TarjetaPromocion
            key={promocion.id}
            promocion={promocion}
            onAgregarCarrito={handleAgregarCarrito}
          />
        ))}
      </div>
    </div>
  );
};
