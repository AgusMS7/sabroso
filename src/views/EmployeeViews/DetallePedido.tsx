import { Link, useParams } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { ToastAlert, notify } from '../../components/Toast/ToastAlert';
import { Loader } from '../../components/Loader/Loader';
import { Button } from '../../components/Botones/Button';
import { getPedidoCompleto } from '../../API/Requests/PlanillaRequests/PedidoRequests';
import { DetalleProducto } from '../../Interfaces/ABM/DetalleProducto';
import { PedidoCompleto } from '../../Interfaces/ClientSide/PedidoCompleto';
import { useUser } from '../../context/UserProvider';
import { employeeRoles } from '../../Utils/Constants/UserRoles';
import CartConstants from '../../Utils/Constants/CartConstants';
import { getDetalles as getDetallesProducto } from '../../API/Requests/ProductoRequests/DetalleProductoRequests';

export const DetallePedidoView = () => {
  const { id } = useParams();
  const [pedidoCompleto, setPedidoCompleto] = useState<PedidoCompleto | null>(null);
  const [detallesProducto, setDetalleProducto] = useState<DetalleProducto[][]>([]);
  const [loading, setLoading] = useState(true);
  const { userRole } = useUser();

  const getRegisterData = async () => {
    if (!id) {
      notify('ID de pedido no disponible', 'error');
      return;
    }

    setLoading(true);
    try {
      console.log(`Cargando datos completos para el pedido: ${id}`);
      
      // Llamada única al nuevo endpoint para obtener todos los datos del pedido
      const pedidoData = await getPedidoCompleto(id);
      
      if (!pedidoData) {
        throw new Error('No se pudo obtener la información del pedido');
      }
      
      console.log('Datos completos del pedido cargados:', pedidoData);
      
      // Adaptación de la estructura API a la estructura PedidoCompleto
      const pedidoAdaptado = {
        ...pedidoData,
        fechaAlta: pedidoData.fechaPedido || pedidoData.fechaAlta,
        detallesPedido: pedidoData.detalles || pedidoData.detallesPedido || [],
        // Asegurar consistencia en tipos de datos para evitar problemas de renderizado
        total: typeof pedidoData.total === 'string' ? parseFloat(pedidoData.total) : pedidoData.total,
        totalCosto: typeof pedidoData.totalCosto === 'string' ? parseFloat(pedidoData.totalCosto) : pedidoData.totalCosto
      };
      
      console.log('Pedido adaptado a la estructura esperada:', pedidoAdaptado);
      setPedidoCompleto(pedidoAdaptado);
      
      // Solo si hay detalles, cargamos la información de ingredientes
      if (pedidoAdaptado.detallesPedido && pedidoAdaptado.detallesPedido.length > 0) {
        await getArticulosInsumos(pedidoAdaptado.detallesPedido);
        notify('Pedido cargado correctamente', 'success');
      } else {
        console.warn('No se encontraron detalles para este pedido');
        notify('No se encontraron detalles para este pedido', 'warning');
      }
    } catch (err) {
      console.error('Error al cargar el pedido:', err);
      notify(
        'Error al cargar el pedido: ' +
          (err instanceof Error ? err.message : String(err)),
        'error'
      );
    } finally {
      setLoading(false);
    }
  };

  const getArticulosInsumos = async (detalles = pedidoCompleto?.detallesPedido || []) => {
    try {
      if (!detalles || detalles.length === 0) {
        console.warn('No hay detalles de pedido para cargar ingredientes');
        setDetalleProducto([]);
        return;
      }

      // El token de acceso ya no es necesario con el nuevo endpoint
      let errores = 0;
      
      console.log(`Cargando ingredientes para ${detalles.length} artículos...`);
      console.log('Detalle del primer producto:', detalles[0]);
      
      const promises = detalles.map(async (detalle, index) => {
        // Verificar si es un artículo manufacturado (sólo estos tienen ingredientes)
        const idArticulo = detalle.articuloManufacturado?.id;
        
        if (!idArticulo) {
          console.log(`Detalle #${index+1}: No es un artículo manufacturado o no tiene ID válido`);
          return [];
        }
        
        try {
          const idUsado = idArticulo;
          console.log(`Obteniendo ingredientes para artículo ID: ${idUsado}`);
          const response = await getDetallesProducto({
            id: idUsado,
          });
          console.log(`Ingredientes obtenidos para artículo ${idUsado}:`, response);
          return response || [];
        } catch (error) {
          console.error(`Error al obtener ingredientes para artículo ${idArticulo}:`, error);
          errores++;
          return [];
        }
      });
      
      const resultados = await Promise.all(promises);
      console.log(`Ingredientes cargados con ${errores} errores de ${detalles.length} artículos`);
      console.log('Resultados detallados:', resultados);
      
      // Agregar mensaje solo si hubo errores pero no para todos los items
      if (errores > 0 && errores < detalles.length) {
        notify(`Algunos ingredientes (${errores}) no pudieron cargarse correctamente`, 'warning');
      } else if (errores === detalles.length && detalles.length > 0) {
        notify('No se pudieron cargar los ingredientes', 'error');
      }
      
      setDetalleProducto(resultados);
    } catch (err) {
      console.error('Error general al cargar ingredientes:', err);
      notify('Error al cargar información de ingredientes', 'error');
      setDetalleProducto([]);
    }
  };

  // Función para obtener colores según el estado del pedido
  const getTextColorByPedidoStatus = (estado: string | null) => {
    if (!estado) return 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300';
    
    // Normalizar el estado (eliminar espacios y convertir a mayúsculas)
    const estadoNormalizado = estado.trim().toUpperCase().replace(/\s+/g, '_');
    
    switch (estadoNormalizado) {
      case 'PAGADO':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300';
      case 'PENDIENTE_PAGO':
      case 'PENDIENTE_DE_PAGO':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300';
      case 'PENDIENTE_ENTREGA':
      case 'PENDIENTE_DE_ENTREGA':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300';
      case 'PREPARACION':
      case 'EN_PREPARACION':
        return 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300';
      case 'EN_CAMINO':
        return 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-300';
      case 'CANCELADO':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300';
      case 'COMPLETADO':
      case 'ENTREGADO':
        return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-300';
      default:
        console.log(`Estado no reconocido: "${estado}"`);
        return 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300';
    }
  };

  // Cargar datos cuando se monta el componente
  // Efecto para depurar los detalles y verificar que se están cargando correctamente
  useEffect(() => {
    if (detallesProducto && detallesProducto.length > 0) {
      console.log('Estado actualizado de detallesProducto:', detallesProducto);
      console.log('Cantidad de arrays:', detallesProducto.length);
      detallesProducto.forEach((detalleArray, index) => {
        console.log(`Detalles para el producto ${index}:`, detalleArray?.length || 0);
        if (detalleArray && detalleArray.length > 0) {
          console.log(`Ejemplo de ingrediente:`, detalleArray[0]);
        }
      });
    }
  }, [detallesProducto]);
  
  // Efecto para verificar la estructura del pedido completo
  useEffect(() => {
    if (pedidoCompleto) {
      console.log('Estructura del pedido completo:', 
        Object.keys(pedidoCompleto).map(key => `${key}: ${typeof pedidoCompleto[key as keyof PedidoCompleto]}`));
      
      // Si tenemos detalles pero no ingredientes, intentar cargarlos
      if (pedidoCompleto.detallesPedido?.length && 
          (!detallesProducto || detallesProducto.length === 0)) {
        console.log('Se detectaron detalles sin ingredientes cargados, intentando cargar...');
        getArticulosInsumos(pedidoCompleto.detallesPedido);
      }
    }
  }, [pedidoCompleto]);

  // Cargar datos cuando se monta el componente
  useEffect(() => {
    getRegisterData();
  }, [id]); // Recargar cuando cambia el ID

  return (
    <div className="flex bg-neutral-100 px-5 py-6 dark:bg-neutral-800 lg:px-24 min-h-screen">
      {loading ? (
        <div className="w-full flex flex-col items-center justify-center py-12">
          <Loader texto="Cargando datos del pedido" closeLoading={setLoading} />
        </div>
      ) : (
        <>
          <div className="flex w-full flex-col items-end">
            <div className="mx-auto grid grid-cols-1 gap-5 gap-y-3 px-2 md:grid-cols-2 xl:grid-cols-3 w-full">
              <div
                className="col-span-1 md:col-span-2 xl:col-span-3 rounded-xl overflow-hidden bg-white shadow-lg dark:bg-neutral-800"
              >
                {/* Cabecera */}
                <div className="bg-gradient-to-r from-amber-500 to-amber-400 py-4 px-6 flex justify-between items-center">
                  <h1 className="text-2xl md:text-3xl font-bold text-white">
                    Pedido #{id?.substring(0, 8)}
                  </h1>
                  <Link to={`/employee/Planilla/Pedidos`}>
                    <Button content="Volver" color="negro" type="button" />
                  </Link>
                </div>
                
                {/* Información del cliente */}
                <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Datos de cliente */}
                  <div className="bg-neutral-50 rounded-lg p-4 dark:bg-neutral-700 shadow">
                    <h3 className="text-lg font-bold mb-3 flex items-center gap-2 text-neutral-800 dark:text-neutral-100">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                      </svg>
                      Datos del Cliente
                    </h3>
                    <div className="space-y-2 text-neutral-600 dark:text-neutral-300">
                      <p><span className="font-medium">Nombre:</span> {
                        pedidoCompleto?.cliente ? 
                          `${pedidoCompleto.cliente.nombre || ''} ${pedidoCompleto.cliente.apellido || ''}`.trim() || 'No disponible'
                        : 'No disponible'
                      }</p>
                      <p><span className="font-medium">Usuario:</span> {
                        pedidoCompleto?.cliente?.usuario?.username || 
                        (pedidoCompleto?.cliente?.email ? pedidoCompleto.cliente.email.split('@')[0] : 'No disponible')
                      }</p>
                      <p><span className="font-medium">Email:</span> {
                        pedidoCompleto?.cliente?.usuario?.email || 
                        pedidoCompleto?.cliente?.email || 
                        'No disponible'
                      }</p>
                      <p><span className="font-medium">Teléfono:</span> {
                        pedidoCompleto?.cliente?.telefono || 
                        pedidoCompleto?.cliente?.telefono || 
                        'No disponible'
                      }</p>
                    </div>
                  </div>
                  
                  {/* Datos de envío */}
                  <div className="bg-neutral-50 rounded-lg p-4 dark:bg-neutral-700 shadow">
                    <h3 className="text-lg font-bold mb-3 flex items-center gap-2 text-neutral-800 dark:text-neutral-100">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                      </svg>
                      Envío y Pago
                    </h3>
                    <div className="space-y-2 text-neutral-600 dark:text-neutral-300">
                      <div className="flex justify-between items-center">
                        <span className="font-medium">Tipo de Envío:</span>
                        <span className={`px-3 py-1 rounded-full text-sm ${
                          pedidoCompleto?.tipoEnvio === CartConstants.DELIVERY 
                            ? 'bg-rose-100 text-rose-700 dark:bg-rose-900 dark:text-rose-300' 
                            : 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300'
                        }`}>
                          {pedidoCompleto?.tipoEnvio || 'No disponible'}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="font-medium">Medio de Pago:</span>
                        <span className={`px-3 py-1 rounded-full text-sm ${
                          pedidoCompleto?.formaPago === 'EFECTIVO' 
                            ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300' 
                            : 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300'
                        }`}>
                          {pedidoCompleto?.formaPago || 'No disponible'}
                        </span>
                      </div>
                      
                      {/* Dirección de entrega */}
                      <div className="mt-4 pt-4 border-t border-neutral-200 dark:border-neutral-600">
                        <p className="font-medium mb-2">Dirección de entrega:</p>
                        {pedidoCompleto?.domicilioEntrega ? (
                          <p className="text-sm bg-neutral-100 dark:bg-neutral-600 p-3 rounded">
                            {pedidoCompleto.domicilioEntrega.calle} {pedidoCompleto.domicilioEntrega.numero}
                            {pedidoCompleto.domicilioEntrega.numeroDpto && (
                              <>, Departamento {pedidoCompleto.domicilioEntrega.numeroDpto}{' '}
                              {pedidoCompleto.domicilioEntrega.pisoDpto && `Piso ${pedidoCompleto.domicilioEntrega.pisoDpto}`}</>
                            )}
                            {pedidoCompleto.domicilioEntrega.localidad && <><br/>{pedidoCompleto.domicilioEntrega.localidad} ({pedidoCompleto.domicilioEntrega.codigoPostal})</>}
                          </p>
                        ) : (
                          <p className="text-sm bg-neutral-100 dark:bg-neutral-600 p-3 rounded flex items-center gap-2">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-amber-500" viewBox="0 0 20 20" fill="currentColor">
                              <path fillRule="evenodd" d="M5 4a3 3 0 00-3 3v10a1 1 0 001 1h14a1 1 0 001-1V7a3 3 0 00-3-3H5zm-1 9v-6a1 1 0 011-1h10a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1z" clipRule="evenodd" />
                            </svg>
                            {CartConstants.RETIRO_EN_LOCAL}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                  
                  {/* Información adicional */}
                  <div className="col-span-1 md:col-span-2 bg-neutral-50 rounded-lg p-4 dark:bg-neutral-700 shadow">
                    <div className="grid grid-cols-3 gap-4">
                      <div className="text-center">
                        <p className="text-sm text-neutral-500 dark:text-neutral-400">Fecha de Alta</p>
                        <p className="text-base font-medium text-neutral-700 dark:text-neutral-200">
                          {(pedidoCompleto?.fechaAlta || pedidoCompleto?.fechaPedido) ? 
                            new Date(pedidoCompleto.fechaAlta || pedidoCompleto.fechaPedido || '').toLocaleDateString() : 
                            '-'}
                        </p>
                      </div>
                      <div className="text-center">
                        <p className="text-sm text-neutral-500 dark:text-neutral-400">Estado</p>
                        <p className="text-base font-medium text-neutral-700 dark:text-neutral-200">
                          <span className={`px-2 py-1 rounded-full text-sm ${getTextColorByPedidoStatus(pedidoCompleto?.estado ?? null)}`}>
                            {pedidoCompleto?.estado || '-'}
                          </span>
                        </p>
                      </div>
                      <div className="text-center">
                        <p className="text-sm text-neutral-500 dark:text-neutral-400">Total</p>
                        <p className="text-base font-medium text-green-600 dark:text-green-400">
                          ${Number(pedidoCompleto?.total || 0).toLocaleString('es-AR', { minimumFractionDigits: 2 })}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Sección de Productos */}
              <div className="col-span-1 md:col-span-3 rounded-xl overflow-hidden bg-white shadow-lg dark:bg-neutral-800 mt-6">
                <div className="bg-gradient-to-r from-amber-600 to-amber-500 py-3 px-6">
                  <h2 className="text-xl font-bold text-white flex items-center gap-2">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                    </svg>
                    Detalle de Productos
                  </h2>
                </div>

                <div className="p-4">
                  {pedidoCompleto?.detallesPedido && pedidoCompleto.detallesPedido.length > 0 ? (
                    <div className="space-y-4">
                      {pedidoCompleto.detallesPedido.map((detalle, index) => (
                        <div key={"detalle"+detalle.id} 
                          className="bg-neutral-50 border border-neutral-200 rounded-lg overflow-hidden dark:bg-neutral-700 dark:border-neutral-600">
                          
                          {/* Encabezado del producto */}
                          <div className="bg-neutral-100 dark:bg-neutral-600 p-3 flex flex-col md:flex-row md:justify-between md:items-center gap-2">
                            <div className="flex items-center gap-3">
                              <div className="relative">
                                {detalle.articuloManufacturado?.urlImagen ? (
                                  <img 
                                    src={detalle.articuloManufacturado.urlImagen.includes('placeholder.com') ? '/pizza.jpg' : detalle.articuloManufacturado.urlImagen} 
                                    alt={detalle.articuloManufacturado?.denominacion || 'Imagen de producto'} 
                                    className="h-12 w-12 rounded-full object-cover border-2 border-amber-500"
                                    onError={(e) => {
                                      const target = e.target as HTMLImageElement;
                                      target.onerror = null;
                                      target.src = '/pizza.jpg';
                                    }}
                                  />
                                ) : (
                                  <span className="bg-amber-500 text-white h-12 w-12 rounded-full flex items-center justify-center font-bold">{index + 1}</span>
                                )}
                              </div>
                              <h3 className="text-lg font-bold text-neutral-800 dark:text-neutral-100 line-clamp-2">
                                {detalle.articuloManufacturado?.denominacion || 
                                 detalle.articuloInsumo?.denominacion || 
                                 (typeof detalle.denominacion === 'string' ? detalle.denominacion : 'Producto sin nombre')}
                              </h3>
                            </div>
                            <div className="flex items-center gap-3 ml-10 md:ml-0">
                              <span className="bg-neutral-200 dark:bg-neutral-800 py-1 px-3 rounded-full font-medium text-neutral-700 dark:text-neutral-300">
                                Cantidad: {detalle.cantidad}
                              </span>
                              <span className="bg-green-100 dark:bg-green-900 py-1 px-3 rounded-full font-medium text-green-700 dark:text-green-300">
                                ${Number(detalle.subtotal || 0).toLocaleString('es-AR', { minimumFractionDigits: 2 })}
                              </span>
                            </div>
                          </div>
                          
                          {/* Contenido del producto */}
                          <div className="p-4 space-y-3">
                            {/* Mostrar ingredientes para roles específicos */}
                            {[employeeRoles.COCINERO, employeeRoles.ADMINISTRADOR].includes(userRole) && 
                             detalle.articuloManufacturado !== null && (
                              <div className="mt-2 border-t border-neutral-200 dark:border-neutral-600 pt-3">
                                <h4 className="font-medium text-neutral-700 dark:text-neutral-300 flex items-center gap-2 mb-2">
                                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
                                  </svg>
                                  Ingredientes ({index < detallesProducto.length && detallesProducto[index] ? detallesProducto[index].length : 0})
                                </h4>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                  {detallesProducto && detallesProducto[index] && detallesProducto[index].length > 0 ? (
                                    detallesProducto[index].map((ingrediente) => (
                                      <div 
                                        key={'detalleStock' + ingrediente.id}
                                        className="flex justify-between items-center bg-neutral-100 dark:bg-neutral-600 p-2 rounded hover:bg-neutral-200 dark:hover:bg-neutral-500 transition-colors"
                                      >
                                        <span className="text-neutral-700 dark:text-neutral-200 font-medium">
                                          {ingrediente.articuloInsumo?.denominacion || 
                                           (typeof ingrediente.denominacion === 'string' ? ingrediente.denominacion : 'Ingrediente sin nombre')}
                                        </span>
                                        <div className="flex items-center gap-1">
                                          <span className="text-neutral-600 dark:text-neutral-300 font-medium bg-neutral-200 dark:bg-neutral-700 px-2 py-1 rounded">
                                            {ingrediente.cantidad}
                                          </span>
                                          <span className="text-amber-600 dark:text-amber-400 font-medium">
                                            {ingrediente.unidadMedida?.abreviatura || 'u'}
                                          </span>
                                        </div>
                                      </div>
                                    ))
                                  ) : (
                                    <div className="col-span-2 bg-amber-50 dark:bg-amber-900/30 p-3 rounded text-center">
                                      <p className="text-amber-600 dark:text-amber-400 text-sm flex items-center justify-center gap-2">
                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                                          <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                                        </svg>
                                        Cargando ingredientes o no disponibles para este producto
                                      </p>
                                    </div>
                                  )}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-6">
                      <p className="text-neutral-500 dark:text-neutral-400">No hay productos en este pedido</p>
                    </div>
                  )}
                </div>
              </div>
              
              {/* Estado cuando no hay información del pedido */}
              {!loading && (!pedidoCompleto) && (
                <div className="col-span-1 md:col-span-3 bg-amber-50 dark:bg-amber-900/30 rounded-lg p-8 text-center mt-6 shadow-inner">
                  <div className="flex flex-col items-center gap-4">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 text-amber-400" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                    <h2 className="text-xl font-bold text-amber-800 dark:text-amber-200">
                      No se pudo cargar la información del pedido
                    </h2>
                    <p className="text-amber-700 dark:text-amber-300 mb-4">
                      El pedido #{id?.substring(0, 8)} no existe o ha ocurrido un error al cargar sus datos.
                    </p>
                    <Link to={`/employee/Planilla/Pedidos`}>
                      <Button content="Volver a la lista de pedidos" color="amarillo" type="button" />
                    </Link>
                  </div>
                </div>
              )}
              
              <ToastAlert />
            </div>
          </div>
        </>
      )}
    </div>
  );
};
