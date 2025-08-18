import { Link } from 'react-router-dom';
import { ArticuloManufacturado } from '../../Interfaces/ABM/ArticuloManufacturado';
import { InsumoVendibleParaProducto } from '../../API/Services/InsumosVendiblesService';
import { useCart } from '../../context/CarritoProvider';
import { notify } from '../Toast/ToastAlert';
import { useAuth0 } from '@auth0/auth0-react';
import { ShoppingCartIcon, HeartIcon } from '@heroicons/react/24/outline';
import { StarIcon } from '@heroicons/react/24/solid';

interface ProductCardProps {
  producto: (ArticuloManufacturado & {
    esPromocion?: boolean;
    promocion?: any;
  }) | InsumoVendibleParaProducto;
}

export const ProductCard = ({ producto }: ProductCardProps) => {
  const { addToCart } = useCart();
  const { isAuthenticated } = useAuth0();

  if (!producto || !producto.id) {
    console.error('Error: Datos de producto incompletos o inválidos en ProductCard', producto);
    return null;
  }

  // Determinar si es un insumo vendible
  const esInsumoVendible = 'stockActual' in producto && 'unidadMedida' in producto;
  const esPromocion = !esInsumoVendible && ('esPromocion' in producto ? producto.esPromocion : false) || String(producto.id).startsWith('promo-');

  const handleAddToCart = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();

    if (esPromocion && 'promocion' in producto && producto.promocion) {
      // Manejar promociones
      addToCart({
        tipo: 'PROMOCION',
        idPromocion: producto.promocion.id,
        cantidad: 1,
        esPromocion: true,
        promocion: producto.promocion,
        precioUnitario: producto.precioVenta,
      } as any);
      notify(`Promoción "${producto.denominacion}" añadida al carrito!`, 'success');
    } else if (esInsumoVendible) {
      // Manejar insumos vendibles
      const insumoVendible = producto as InsumoVendibleParaProducto;
      addToCart({
        idArticuloInsumo: insumoVendible.id,
        cantidad: 1,
        insumo: insumoVendible,
      } as any);
      notify(`${producto.denominacion} añadido al carrito!`, 'success');
    } else {
      // Manejar productos manufacturados normales
      const productoManufacturado = producto as ArticuloManufacturado;
      const idProducto = String(producto.id);

      addToCart({
        idArticuloManufacturado: idProducto,
        cantidad: 1,
        producto: productoManufacturado,
      });
      notify(`${producto.denominacion} añadido al carrito!`, 'success');
    }
  };

  // Determinar el tiempo de preparación
  const tiempoPreparacion = esInsumoVendible ? 0 : (producto as ArticuloManufacturado).tiempoEstimadoCocina || 15;

  return (
    <div className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-gray-100/50 bg-white/95 shadow-sm backdrop-blur-sm transition-all duration-500 hover:-translate-y-1 hover:border-amber-200/30 hover:shadow-xl hover:shadow-amber-100/20">
      <Link
        to={
          esPromocion && 'promocion' in producto && producto.promocion
            ? `/Promociones/Detalle/${producto.promocion.id}`
            : `/Productos/Detalle/${producto.id}`
        }
        className="relative block aspect-[5/4] overflow-hidden bg-gradient-to-br from-gray-50 to-gray-100"
        aria-label={`Ver detalles de ${producto.denominacion || 'producto'}`}
      >
        <img
          src={producto.urlImagen || '/burga.jpg'}
          loading="lazy"
          alt={producto.denominacion || 'Imagen de producto'}
          className="h-full w-full object-cover object-center transition-transform duration-700 group-hover:scale-105"
          onError={(e) => {
            e.currentTarget.src = '/burga.jpg';
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100"></div>

        {/* Indicador de promoción */}
        {esPromocion && (
          <div className="absolute right-2 top-2 rounded-full bg-gradient-to-r from-red-500 to-pink-500 px-2 py-1 text-xs font-bold text-white shadow-lg">
            PROMO
          </div>
        )}

        {/* Indicador de insumo vendible */}
        {esInsumoVendible && (
          <div className="absolute right-2 top-2 rounded-full bg-gradient-to-r from-green-500 to-blue-500 px-2 py-1 text-xs font-bold text-white shadow-lg">
            INSUMO
          </div>
        )}
      </Link>

      <div className="flex flex-grow flex-col p-4">
        <h3
          className="mb-1 truncate text-base font-semibold text-gray-900 transition-colors duration-300 group-hover:text-amber-700"
          title={producto.denominacion || 'Producto Gourmet'}
        >
          {producto.denominacion || 'Producto Gourmet'}
        </h3>

        <p className="mb-3 line-clamp-2 text-xs leading-relaxed text-gray-600">
          {producto.descripcion ||
            'Exquisita creación culinaria preparada con ingredientes frescos.'}
        </p>

        {/* Tiempo de preparación y precio en una línea */}
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-1 text-xs text-gray-500">
            <svg className="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <span>{esInsumoVendible ? 'Disponible' : `${tiempoPreparacion} min`}</span>
          </div>

          <span className="text-lg font-bold text-gray-900">
            $
            {producto.precioVenta?.toLocaleString('es-AR', {
              minimumFractionDigits: 0,
              maximumFractionDigits: 0,
            }) || '--'}
          </span>
        </div>

        <button
          type="button"
          onClick={handleAddToCart}
          disabled={!isAuthenticated}
          className={`flex w-full items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-medium transition-all duration-300
                      ${
                        isAuthenticated
                          ? 'transform bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-md hover:-translate-y-0.5 hover:from-amber-600 hover:to-orange-600 hover:shadow-lg hover:shadow-amber-200/50 active:scale-95'
                          : 'cursor-not-allowed border border-gray-200 bg-gray-100 text-gray-400'
                      }
                      focus:outline-none focus:ring-2 focus:ring-amber-300 focus:ring-offset-2`}
          aria-label="Agregar al carrito"
        >
          <ShoppingCartIcon className="h-3.5 w-3.5" />
          <span>{isAuthenticated ? 'Añadir' : 'Inicia sesión'}</span>
        </button>
      </div>
    </div>
  );
};
