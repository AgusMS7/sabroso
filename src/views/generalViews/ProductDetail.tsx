import { useEffect, useState } from 'react';
import { ArticuloManufacturado } from '../../Interfaces/ABM/ArticuloManufacturado';
import { ToastAlert, notify } from '../../components/Toast/ToastAlert';
import { useNavigate, useParams } from 'react-router-dom';
import { base_product } from '../../Interfaces/ABM/InterfaceDelivery';
import { Button } from '../../components/Botones/Button';
import { useCart } from '../../context/CarritoProvider';
import { delayedRedirect } from '../../Utils/NavigationUtils';
import { useAuth0 } from '@auth0/auth0-react';
import { getOne } from '../../API/Requests/BaseRequests';
import axios, { AxiosError } from 'axios';
import { Loader } from '../../components/Loader/Loader';
import { backend_url } from '../../Utils/ConstUtils';
import { StarIcon, HeartIcon, ShoppingCartIcon, ArrowLeftIcon, ClockIcon } from '@heroicons/react/24/solid';
import { HeartIcon as HeartOutlineIcon } from '@heroicons/react/24/outline';

export const ProductDetailView = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [producto, setProducto] = useState<ArticuloManufacturado>(base_product);
  const { addToCart } = useCart();
  const { user, isAuthenticated } = useAuth0();
  const [loading, isLoading] = useState<boolean>(false);
  const [isFavorite, setIsFavorite] = useState<boolean>(false);
  const [cantidad, setCantidad] = useState<number>(1);
  
  const getProducto = async () => {
    isLoading(true);
    try {
      const response = await axios.get(`${backend_url}/articulos-manufacturados/${id}`, {});
      
      // Corregir la URL de la imagen si es problemática
      if (response.data.urlImagen && 
          typeof response.data.urlImagen === 'string' && 
          response.data.urlImagen.includes('placeholder.com')) {
        response.data.urlImagen = '/placeholder-food.jpg';
      }
      
      setProducto(response.data);
    } catch (err) {
      const error = err as AxiosError;
      notify(error.response?.data as string, 'error');
    }

    isLoading(false);
  };

  const handleAddToCart = () => {
    if (!producto.id || producto.id === undefined) {
      console.error('Error: Producto sin ID válido', producto);
      notify('No se pudo agregar el producto al carrito', 'error');
      return;
    }
    
    // Asegurarnos de que el ID sea un string para preservar el UUID completo
    const idProducto = String(producto.id);
    console.log('Agregando al carrito producto con UUID:', idProducto);
    
    addToCart({
      idArticuloManufacturado: idProducto,
      cantidad: cantidad,
      producto: producto
    });
    notify(`Se ${cantidad > 1 ? 'agregaron ' + cantidad + ' unidades de' : 'agregó'} ${producto.denominacion} al carrito`, 'success');
  };

  const toggleFavorite = () => {
    setIsFavorite(!isFavorite);
    notify(isFavorite ? 'Removido de favoritos' : 'Agregado a favoritos', 'info');
  };

  useEffect(() => {
    getProducto();
    return () => {};
  }, [user]);
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 to-gray-800">
      {loading ? (
        <Loader texto="Cargando detalle" closeLoading={isLoading} />
      ) : (
        <div className="max-w-7xl mx-auto px-4 py-8">
          {/* Botón de volver */}
          <button
            onClick={() => navigate(-1)}
            className="mb-6 flex items-center gap-2 text-gray-300 hover:text-amber-400 transition-colors duration-300 group"
          >
            <ArrowLeftIcon className="h-5 w-5 transition-transform group-hover:-translate-x-1" />
            <span className="font-medium">Volver a productos</span>
          </button>

          <div className="bg-gray-800/90 backdrop-blur-sm rounded-3xl shadow-xl border border-gray-700/50 overflow-hidden">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 p-8">
              {/* Imagen del producto */}
              <div className="relative">
                <div className="aspect-square rounded-2xl overflow-hidden bg-gradient-to-br from-gray-50 to-gray-100 shadow-lg">
                  <img
                    src={producto.urlImagen || "/burga.jpg"}
                    alt={producto.denominacion || 'Producto'}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.currentTarget.src = '/burga.jpg';
                    }}
                  />
                </div>
                
                {/* Badge de categoría */}
                <div className="absolute top-4 left-4">
                  <span className="inline-flex items-center px-3 py-1.5 rounded-full text-sm font-medium bg-amber-50 text-amber-800 border border-amber-200/50 shadow-sm">
                    Gourmet
                  </span>
                </div>
              </div>

              {/* Información del producto */}
              <div className="flex flex-col justify-between">
                <div>
                  {/* Breadcrumb */}
                  <p className="text-sm text-gray-400 uppercase tracking-wide mb-2">
                    Sabroso
                  </p>

                  <div className="flex items-start justify-between mb-4">
                    <h1 className="text-3xl lg:text-4xl font-bold text-white leading-tight">
                      {producto.denominacion || 'Producto Delicioso'}
                    </h1>
                   
                  </div>

                  {/* Rating */}
                  <div className="flex items-center gap-2 mb-6">
                    <div className="flex items-center gap-1">
                      {[...Array(5)].map((_, i) => (
                        <StarIcon key={i} className={`h-5 w-5 ${i < 4 ? 'text-amber-400' : 'text-gray-300'}`} />
                      ))}
                    </div>
                    <span className="text-gray-300 text-sm">(4.5) • 127 reseñas</span>
                  </div>

                  {/* Descripción */}
                  <div className="mb-6">
                    <h3 className="text-lg font-semibold text-white mb-3">Descripción</h3>
                    <p className="text-gray-300 leading-relaxed">
                      {producto.descripcion || 'Exquisita creación culinaria preparada con ingredientes frescos y de la más alta calidad. Una experiencia gastronómica única que deleitará todos tus sentidos con sabores auténticos y presentación excepcional.'}
                    </p>
                  </div>

                  {/* Información adicional */}
                  <div className="grid grid-cols-2 gap-4 mb-8">
                    <div className="bg-gray-700 rounded-xl p-4">
                      <div className="flex items-center gap-2 text-gray-300 mb-1">
                        <ClockIcon className="h-4 w-4" />
                        <span className="text-sm font-medium">Tiempo de preparación</span>
                      </div>
                      <p className="text-lg font-semibold text-white">
                        {producto.tiempoEstimadoCocina || 15} minutos
                      </p>
                    </div>
                    
                    <div className="bg-gray-700 rounded-xl p-4">
                      <div className="flex items-center gap-2 text-gray-300 mb-1">
                        <ShoppingCartIcon className="h-4 w-4" />
                        <span className="text-sm font-medium">Disponibilidad</span>
                      </div>
                      <p className="text-lg font-semibold text-green-400">
                        En stock
                      </p>
                    </div>
                  </div>
                </div>

                {/* Precio y acciones */}
                <div className="border-t border-gray-600 pt-6">
                  <div className="flex items-center justify-between mb-6">
                    <div>
                      <p className="text-sm text-gray-400 mb-1">Precio por unidad</p>
                      <p className="text-3xl font-bold text-white">
                        ${producto.precioVenta?.toLocaleString('es-AR', { minimumFractionDigits: 0, maximumFractionDigits: 0 }) || '--'}
                      </p>
                    </div>

                    {/* Selector de cantidad */}
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-medium text-gray-300">Cantidad:</span>
                      <div className="flex items-center border border-gray-600 rounded-lg">
                        <button
                          onClick={() => setCantidad(Math.max(1, cantidad - 1))}
                          className="p-2 hover:bg-gray-700 transition-colors"
                        >
                          <span className="text-lg font-medium text-gray-300">−</span>
                        </button>
                        <span className="px-4 py-2 text-lg font-medium text-white min-w-[3rem] text-center">
                          {cantidad}
                        </span>
                        <button
                          onClick={() => setCantidad(cantidad + 1)}
                          className="p-2 hover:bg-gray-700 transition-colors"
                        >
                          <span className="text-lg font-medium text-gray-300">+</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Botón de agregar al carrito */}
                  <button
                    onClick={handleAddToCart}
                    disabled={!isAuthenticated}
                    className={`w-full flex items-center justify-center gap-3 rounded-xl py-4 px-6 text-lg font-semibold transition-all duration-300 ${
                      isAuthenticated
                        ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white hover:from-amber-600 hover:to-orange-600 shadow-lg hover:shadow-xl hover:shadow-amber-200/50 transform hover:-translate-y-1 active:scale-95'
                        : 'bg-gray-200 text-gray-500 cursor-not-allowed'
                    }`}
                  >
                    <ShoppingCartIcon className="h-6 w-6" />
                    <span>
                      {isAuthenticated 
                        ? `Agregar al carrito • $${((producto.precioVenta || 0) * cantidad).toLocaleString('es-AR')}`
                        : 'Inicia sesión para comprar'
                      }
                    </span>
                  </button>

                  {!isAuthenticated && (
                    <p className="text-center text-sm text-gray-400 mt-3">
                      Necesitas iniciar sesión para agregar productos al carrito
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      <ToastAlert />
    </div>
  );
};
