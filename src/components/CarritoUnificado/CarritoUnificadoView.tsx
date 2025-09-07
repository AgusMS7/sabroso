import React, { useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { 
  faShoppingCart,
  faPlus,
  faMinus,
  faTrash,
  faBroom,
  faCheck,
  faExclamationTriangle,
  faSpinner
} from '@fortawesome/free-solid-svg-icons';
import { useCarritoUnificadoContext } from '../../context/CarritoUnificadoProvider';
import { TipoProductoCarrito } from '../../Interfaces/ClientSide/DetallePedido';

interface CarritoUnificadoViewProps {
  className?: string;
}

export const CarritoUnificadoView: React.FC<CarritoUnificadoViewProps> = ({ className = '' }) => {
  const {
    carrito,
    validacion,
    isValidating,
    totalItems,
    estaVacio,
    totalEstimado,
    removerItem,
    actualizarCantidad,
    limpiarCarrito,
    actualizarObservaciones,
    validarCarrito
  } = useCarritoUnificadoContext();

  const [mostrarValidacion, setMostrarValidacion] = useState(false);

  const handleValidarCarrito = async () => {
    setMostrarValidacion(true);
    await validarCarrito();
  };

  const handleCrearPedido = async () => {
    if (!validacion?.esValido) {
      await handleValidarCarrito();
      return;
    }

    // Aquí implementarías la lógica para crear el pedido
    // Por ejemplo, navegar a la página de checkout
    console.log('Crear pedido con carrito:', carrito);
  };

  const getTipoDisplayName = (tipo: TipoProductoCarrito): string => {
    switch (tipo) {
      case TipoProductoCarrito.ARTICULO_MANUFACTURADO:
        return 'Producto';
      case TipoProductoCarrito.ARTICULO_INSUMO:
        return 'Insumo';
      case TipoProductoCarrito.PROMOCION:
        return 'Promoción';
      default:
        return 'Desconocido';
    }
  };

  const getItemDetails = (idProducto: string, tipo: TipoProductoCarrito) => {
    return validacion?.itemsDetalle.find(
      item => item.idProducto === idProducto && item.tipo === tipo
    );
  };

  if (estaVacio) {
    return (
      <div className={`carrito-vacio text-center p-6 ${className}`}>
        <FontAwesomeIcon icon={faShoppingCart} size="3x" className="text-gray-400 mb-4" />
        <h3 className="text-xl font-semibold text-gray-600 mb-2">Tu carrito está vacío</h3>
        <p className="text-gray-500">¡Agrega algunos productos deliciosos!</p>
      </div>
    );
  }

  return (
    <div className={`carrito-unificado ${className}`}>
      {/* Header del carrito */}
      <div className="carrito-header flex justify-between items-center p-4 border-b">
        <h2 className="text-xl font-bold flex items-center">
          <FontAwesomeIcon icon={faShoppingCart} className="mr-2" />
          Carrito ({totalItems} {totalItems === 1 ? 'ítem' : 'ítems'})
        </h2>
        <button
          onClick={limpiarCarrito}
          className="text-red-500 hover:text-red-700 transition-colors flex items-center gap-2"
          title="Limpiar carrito"
        >
          <FontAwesomeIcon icon={faBroom} />
          <span className="sr-only">Limpiar carrito</span>
        </button>
      </div>

      {/* Items del carrito */}
      <div className="carrito-items max-h-96 overflow-y-auto">
        {carrito.items.map((item, index) => {
          const itemDetails = getItemDetails(item.idProducto, item.tipo);
          
          return (
            <div key={`${item.tipo}-${item.idProducto}-${index}`} className="carrito-item p-4 border-b">
              {/* Información del ítem */}
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <div className="flex items-center mb-1">
                    <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded-full mr-2">
                      {getTipoDisplayName(item.tipo)}
                    </span>
                    <h4 className="font-semibold">
                      {itemDetails?.nombre || `Producto ${item.idProducto.slice(-6)}`}
                    </h4>
                  </div>
                  
                  {itemDetails && (
                    <div className="text-sm text-gray-600 mb-2">
                      <span>Precio unitario: ${itemDetails.precioUnitario.toFixed(2)}</span>
                      <br />
                      <span className="font-semibold">Subtotal: ${itemDetails.subtotal.toFixed(2)}</span>
                    </div>
                  )}

                  {item.observaciones && (
                    <p className="text-sm text-gray-500 italic">{item.observaciones}</p>
                  )}

                  {/* Errores y advertencias del ítem */}
                  {itemDetails?.errores && itemDetails.errores.length > 0 && (
                    <div className="mt-2">
                      {itemDetails.errores.map((error, idx) => (
                        <div key={idx} className="text-red-600 text-xs flex items-center">
                          <FontAwesomeIcon icon={faExclamationTriangle} className="mr-1" />
                          {error}
                        </div>
                      ))}
                    </div>
                  )}

                  {itemDetails?.advertencias && itemDetails.advertencias.length > 0 && (
                    <div className="mt-2">
                      {itemDetails.advertencias.map((warning, idx) => (
                        <div key={idx} className="text-yellow-600 text-xs flex items-center">
                          <FontAwesomeIcon icon={faExclamationTriangle} className="mr-1" />
                          {warning}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Controles de cantidad */}
                <div className="flex items-center ml-4">
                  <button
                    onClick={() => actualizarCantidad(item.idProducto, item.tipo, item.cantidad - 1)}
                    className="w-8 h-8 rounded-full bg-gray-200 hover:bg-gray-300 flex items-center justify-center transition-colors"
                  >
                    <FontAwesomeIcon icon={faMinus} size="sm" />
                  </button>
                  
                  <span className="mx-3 font-semibold min-w-[2rem] text-center">
                    {item.cantidad}
                  </span>
                  
                  <button
                    onClick={() => actualizarCantidad(item.idProducto, item.tipo, item.cantidad + 1)}
                    className="w-8 h-8 rounded-full bg-gray-200 hover:bg-gray-300 flex items-center justify-center transition-colors"
                  >
                    <FontAwesomeIcon icon={faPlus} size="sm" />
                  </button>

                  <button
                    onClick={() => removerItem(item.idProducto, item.tipo)}
                    className="ml-3 text-red-500 hover:text-red-700 transition-colors"
                    title="Eliminar ítem"
                  >
                    <FontAwesomeIcon icon={faTrash} />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Observaciones generales */}
      <div className="carrito-observaciones p-4 border-b">
        <textarea
          value={carrito.observacionesGenerales || ''}
          onChange={(e) => actualizarObservaciones(e.target.value)}
          placeholder="Observaciones generales del pedido..."
          className="w-full p-2 border rounded-md resize-none"
          rows={2}
        />
      </div>

      {/* Validación */}
      {mostrarValidacion && validacion && (
        <div className="carrito-validacion p-4 border-b">
          <h4 className="font-semibold mb-2 flex items-center">
            {validacion.esValido ? (
              <FontAwesomeIcon icon={faCheck} className="text-green-500 mr-2" />
            ) : (
              <FontAwesomeIcon icon={faExclamationTriangle} className="text-red-500 mr-2" />
            )}
            Validación del Carrito
          </h4>

          {validacion.errores.length > 0 && (
            <div className="mb-2">
              <p className="text-red-600 font-medium">Errores:</p>
              <ul className="list-disc list-inside text-red-600 text-sm">
                {validacion.errores.map((error, index) => (
                  <li key={index}>{error}</li>
                ))}
              </ul>
            </div>
          )}

          {validacion.advertencias.length > 0 && (
            <div className="mb-2">
              <p className="text-yellow-600 font-medium">Advertencias:</p>
              <ul className="list-disc list-inside text-yellow-600 text-sm">
                {validacion.advertencias.map((warning, index) => (
                  <li key={index}>{warning}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Footer con totales y acciones */}
      <div className="carrito-footer p-4">
        {validacion && (
          <div className="totales mb-4">
            <div className="flex justify-between text-lg font-bold">
              <span>Total:</span>
              <span>${validacion.total.toFixed(2)}</span>
            </div>
          </div>
        )}

        <div className="acciones space-y-2">
          <button
            onClick={handleValidarCarrito}
            disabled={isValidating}
            className="w-full bg-blue-500 hover:bg-blue-600 disabled:bg-blue-300 text-white py-2 px-4 rounded-md transition-colors flex items-center justify-center"
          >
            {isValidating ? (
              <>
                <FontAwesomeIcon icon={faSpinner} spin className="mr-2" />
                Validando...
              </>
            ) : (
              'Validar Carrito'
            )}
          </button>

          {validacion?.esValido && (
            <button
              onClick={handleCrearPedido}
              className="w-full bg-green-500 hover:bg-green-600 text-white py-2 px-4 rounded-md transition-colors"
            >
              Continuar con el Pedido
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
