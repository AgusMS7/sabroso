import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { PromocionDto } from '../../Interfaces/ABM/Promocion';
import { ToastAlert, notify } from '../../components/Toast/ToastAlert';
import { useCart } from '../../context/CarritoProvider';
import { useAuth0 } from '@auth0/auth0-react';
import PromocionService from '../../API/Requests/PromocionRequests/PromocionService';
import { Loader } from '../../components/Loader/Loader';
import {
  StarIcon,
  ShoppingCartIcon,
  ArrowLeftIcon,
  ClockIcon,
  TagIcon,
  CalendarDaysIcon,
  CheckCircleIcon,
  XCircleIcon,
} from '@heroicons/react/24/solid';
import { formatearSoloFecha, formatearHoraSimple } from '../../Utils/DateUtils';

export const PromocionDetailView = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [promocion, setPromocion] = useState<PromocionDto | null>(null);
  const { addToCart } = useCart();
  const { user, isAuthenticated } = useAuth0();
  const [loading, setLoading] = useState(false);
  const [cantidad, setCantidad] = useState(1);

  const getPromocion = async () => {
    if (!id) return;

    setLoading(true);
    try {
      const data = await PromocionService.getPromocionById(id);
      setPromocion(data);
    } catch (error: any) {
      console.error('Error al cargar promoción:', error);
      notify('Error al cargar la promoción', 'error');
      navigate('/productos');
    } finally {
      setLoading(false);
    }
  };

  const handleAddToCart = () => {
    if (!promocion?.id) {
      console.error('Error: Promoción sin ID válido', promocion);
      notify('No se pudo agregar la promoción al carrito', 'error');
      return;
    }

    // Validar que la promoción tenga detalles
    if (!promocion.detalles || promocion.detalles.length === 0) {
      console.error('Error: Promoción sin detalles', promocion);
      notify('Error: La promoción no tiene productos configurados', 'error');
      return;
    }

    // Formatear los detalles de la promoción
    const detallesFormateados = promocion.detalles.map(detalle => ({
      articuloId: detalle.articuloId || detalle.articuloManufacturadoId || (detalle.articuloManufacturado && detalle.articuloManufacturado.id),
      cantidad: detalle.cantidad || 1,
      articulo: detalle.articulo || detalle.articuloManufacturado?.denominacion || 'Producto',
      precioUnitario: detalle.precioUnitario || 0,
      subtotal: (detalle.precioUnitario || 0) * (detalle.cantidad || 1)
    })).filter(d => d.articuloId);

    if (detallesFormateados.length === 0) {
      console.error('Error: Ningún detalle válido en la promoción', promocion);
      notify('Error: La promoción no tiene productos válidos', 'error');
      return;
    }

    console.log('Detalles formateados de la promoción:', detallesFormateados);

    addToCart({
      tipo: 'PROMOCION',
      idPromocion: promocion.id,
      cantidad: cantidad,
      esPromocion: true,
      promocion: {
        ...promocion,
        detalles: detallesFormateados
      },
      precioUnitario: promocion.precioPromocional || 0,
      idArticuloManufacturado: promocion.id, // Usar el ID de la promoción como idArticuloManufacturado
      detallesPromocion: detallesFormateados
    } as any);

    notify(
      `Se ${cantidad > 1 ? 'agregaron ' + cantidad + ' unidades de' : 'agregó'} ${
        promocion.denominacion
      } al carrito`,
      'success'
    );
  };

  const isActiveNow = () => {
    if (!promocion) return false;

    const now = new Date();
    const fechaDesde = new Date(promocion.fechaDesde);
    const fechaHasta = new Date(promocion.fechaHasta);

    // Verificar si estamos en el rango de fechas
    if (now < fechaDesde || now > fechaHasta) return false;

    // Verificar horarios si están definidos
    if (promocion.horaDesde && promocion.horaHasta) {
      const horaActual = now.getHours() * 60 + now.getMinutes();
      const [horaDesdeH, horaDesdeM] = promocion.horaDesde.split(':').map(Number);
      const [horaHastaH, horaHastaM] = promocion.horaHasta.split(':').map(Number);

      const minutosDesde = horaDesdeH * 60 + horaDesdeM;
      const minutosHasta = horaHastaH * 60 + horaHastaM;

      if (horaActual < minutosDesde || horaActual > minutosHasta) return false;
    }

    return promocion.activa;
  };

  const getEstadoPromocion = () => {
    if (!promocion) return { texto: 'Cargando...', clase: 'text-gray-400', icono: ClockIcon };

    if (!promocion.activa) {
      return { texto: 'Inactiva', clase: 'text-red-400', icono: XCircleIcon };
    }

    if (isActiveNow()) {
      return { texto: 'Activa ahora', clase: 'text-green-400', icono: CheckCircleIcon };
    }

    const now = new Date();
    const fechaDesde = new Date(promocion.fechaDesde);
    const fechaHasta = new Date(promocion.fechaHasta);

    if (now < fechaDesde) {
      return { texto: 'Próximamente', clase: 'text-yellow-400', icono: ClockIcon };
    }

    if (now > fechaHasta) {
      return { texto: 'Finalizada', clase: 'text-red-400', icono: XCircleIcon };
    }

    return { texto: 'Fuera de horario', clase: 'text-orange-400', icono: ClockIcon };
  };

  useEffect(() => {
    getPromocion();
  }, [id]);

  if (loading) {
    return <Loader texto="Cargando promoción" closeLoading={() => setLoading(false)} />;
  }

  if (!promocion) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-gray-900 to-gray-800">
        <div className="text-center">
          <h2 className="mb-4 text-2xl font-bold text-white">Promoción no encontrada</h2>
          <button
            onClick={() => navigate('/productos')}
            className="text-amber-400 transition-colors hover:text-amber-300"
          >
            Volver a productos
          </button>
        </div>
      </div>
    );
  }

  const estado = getEstadoPromocion();
  const IconoEstado = estado.icono;

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 to-gray-800">
      <div className="mx-auto max-w-7xl px-4 py-8">
        {/* Botón de volver */}
        <button
          onClick={() => navigate(-1)}
          className="group mb-6 flex items-center gap-2 text-gray-300 transition-colors duration-300 hover:text-amber-400"
        >
          <ArrowLeftIcon className="h-5 w-5 transition-transform group-hover:-translate-x-1" />
          <span className="font-medium">Volver a productos</span>
        </button>

        <div className="overflow-hidden rounded-3xl border border-gray-700/50 bg-gray-800/90 shadow-xl backdrop-blur-sm">
          <div className="grid grid-cols-1 gap-8 p-8 lg:grid-cols-2">
            {/* Imagen de la promoción */}
            <div className="relative">
              <div className="aspect-square overflow-hidden rounded-2xl bg-gradient-to-br from-gray-50 to-gray-100 shadow-lg">
                <img
                  src={promocion.urlImagen || '/promocion-placeholder.jpg'}
                  alt={promocion.denominacion}
                  className="h-full w-full object-cover"
                  onError={(e) => {
                    e.currentTarget.src = '/promocion-placeholder.jpg';
                  }}
                />
              </div>

              {/* Badge de promoción */}
              <div className="absolute left-4 top-4">
                <span className="inline-flex items-center rounded-full bg-gradient-to-r from-red-500 to-pink-500 px-3 py-1.5 text-sm font-medium text-white shadow-lg">
                  <TagIcon className="mr-1 h-4 w-4" />
                  PROMOCIÓN
                </span>
              </div>

              {/* Estado de la promoción */}
              <div className="absolute right-4 top-4">
                <span
                  className={`inline-flex items-center rounded-full bg-gray-800/80 px-3 py-1.5 text-sm font-medium backdrop-blur-sm ${estado.clase} border border-gray-600/50`}
                >
                  <IconoEstado className="mr-1 h-4 w-4" />
                  {estado.texto}
                </span>
              </div>
            </div>

            {/* Información de la promoción */}
            <div className="flex flex-col justify-between">
              <div>
                {/* Breadcrumb */}
                <p className="mb-2 text-sm uppercase tracking-wide text-gray-400">
                  Promoción Especial
                </p>

                <div className="mb-4 flex items-start justify-between">
                  <h1 className="text-3xl font-bold leading-tight text-white lg:text-4xl">
                    {promocion.denominacion}
                  </h1>
                </div>

                {/* Rating falso para consistencia visual */}
                <div className="mb-6 flex items-center gap-2">
                  <div className="flex items-center gap-1">
                    {[...Array(5)].map((_, i) => (
                      <StarIcon
                        key={i}
                        className={`h-5 w-5 ${i < 5 ? 'text-amber-400' : 'text-gray-300'}`}
                      />
                    ))}
                  </div>
                  <span className="text-sm text-gray-300">(5.0) • Oferta especial</span>
                </div>

                {/* Descripción */}
                <div className="mb-6">
                  <h3 className="mb-3 text-lg font-semibold text-white">Descripción</h3>
                  <p className="leading-relaxed text-gray-300">
                    {promocion.descripcion ||
                      'Promoción especial con productos seleccionados. ¡No te pierdas esta oportunidad única!'}
                  </p>
                </div>

                {/* Información adicional */}
                <div className="mb-8 grid grid-cols-1 gap-4">
                  <div className="rounded-xl bg-gray-700 p-4">
                    <div className="mb-2 flex items-center gap-2 text-gray-300">
                      <CalendarDaysIcon className="h-4 w-4" />
                      <span className="text-sm font-medium">Período de vigencia</span>
                    </div>
                    <p className="text-lg font-semibold text-white">
                      {formatearSoloFecha(promocion.fechaDesde)} -{' '}
                      {formatearSoloFecha(promocion.fechaHasta)}
                    </p>
                    {promocion.horaDesde && promocion.horaHasta && (
                      <p className="mt-1 text-sm text-gray-400">
                        {formatearHoraSimple(promocion.horaDesde)} -{' '}
                        {formatearHoraSimple(promocion.horaHasta)}
                      </p>
                    )}
                  </div>

                  {/* Productos incluidos */}
                  {promocion.promocionDetalles && promocion.promocionDetalles.length > 0 && (
                    <div className="rounded-xl bg-gray-700 p-4">
                      <div className="mb-2 flex items-center gap-2 text-gray-300">
                        <TagIcon className="h-4 w-4" />
                        <span className="text-sm font-medium">Productos incluidos</span>
                      </div>
                      <div className="space-y-2">
                        {promocion.promocionDetalles.map((detalle, index) => (
                          <div key={index} className="text-sm text-white">
                            {detalle.cantidad}x{' '}
                            {detalle.articuloManufacturado?.denominacion ||
                              detalle.articulo?.denominacion ||
                              'Producto'}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Precio y acciones */}
              <div className="border-t border-gray-600 pt-6">
                <div className="mb-6 flex items-center justify-between">
                  <div>
                    <p className="mb-1 text-sm text-gray-400">Precio promocional</p>
                    <p className="text-3xl font-bold text-white">
                      $
                      {promocion.precioPromocional?.toLocaleString('es-AR', {
                        minimumFractionDigits: 0,
                        maximumFractionDigits: 0,
                      }) || '--'}
                    </p>
                    {promocion.tipoPromocion === 'DESCUENTO' && (
                      <p className="mt-1 text-sm text-green-400">¡Descuento especial aplicado!</p>
                    )}
                  </div>

                  {/* Selector de cantidad */}
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-medium text-gray-300">Cantidad:</span>
                    <div className="flex items-center rounded-lg border border-gray-600">
                      <button
                        onClick={() => setCantidad(Math.max(1, cantidad - 1))}
                        className="p-2 transition-colors hover:bg-gray-700"
                      >
                        <span className="text-lg font-medium text-gray-300">−</span>
                      </button>
                      <span className="min-w-[3rem] px-4 py-2 text-center text-lg font-medium text-white">
                        {cantidad}
                      </span>
                      <button
                        onClick={() => setCantidad(cantidad + 1)}
                        className="p-2 transition-colors hover:bg-gray-700"
                      >
                        <span className="text-lg font-medium text-gray-300">+</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Botón de agregar al carrito */}
                <button
                  onClick={handleAddToCart}
                  disabled={!isAuthenticated || !isActiveNow()}
                  className={`flex w-full items-center justify-center gap-3 rounded-xl px-6 py-4 text-lg font-semibold transition-all duration-300 ${
                    isAuthenticated && isActiveNow()
                      ? 'transform bg-gradient-to-r from-red-500 to-pink-500 text-white shadow-lg hover:-translate-y-1 hover:from-red-600 hover:to-pink-600 hover:shadow-xl hover:shadow-red-200/50 active:scale-95'
                      : 'cursor-not-allowed bg-gray-200 text-gray-500'
                  }`}
                >
                  <ShoppingCartIcon className="h-6 w-6" />
                  <span>
                    {!isAuthenticated
                      ? 'Inicia sesión para comprar'
                      : !isActiveNow()
                      ? 'Promoción no disponible'
                      : `Agregar al carrito • $${(
                          (promocion.precioPromocional || 0) * cantidad
                        ).toLocaleString('es-AR')}`}
                  </span>
                </button>

                {!isAuthenticated && (
                  <p className="mt-3 text-center text-sm text-gray-400">
                    Necesitas iniciar sesión para agregar promociones al carrito
                  </p>
                )}

                {isAuthenticated && !isActiveNow() && (
                  <p className="mt-3 text-center text-sm text-gray-400">
                    Esta promoción no está disponible en este momento
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
      <ToastAlert />
    </div>
  );
};
