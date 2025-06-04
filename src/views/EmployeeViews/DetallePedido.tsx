import { Link, useParams, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { ToastAlert, notify } from '../../components/Toast/ToastAlert';
import { Loader } from '../../components/Loader/Loader';
import { Button } from '../../components/Botones/Button';
import { getPedidoCompleto } from '../../API/Requests/PlanillaRequests/PedidoRequests';
import { DetalleProducto } from '../../Interfaces/ABM/DetalleProducto';
import { PedidoCompleto } from '../../Interfaces/ClientSide/PedidoCompleto';
import { useUser } from '../../context/UserProvider';
import CartConstants from '../../Utils/Constants/CartConstants';
import { getDetalles as getDetallesProducto } from '../../API/Requests/ProductoRequests/DetalleProductoRequests';
import axios from 'axios';
import { backend_url } from '../../Utils/ConstUtils';
import { formatearFecha, formatearSoloFecha } from '../../Utils/DateUtils';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowLeft, faUserCircle, faMapMarkedAlt, faClipboardList, faBoxOpen, faReceipt, faTruck, faCheckCircle, faTimesCircle, faHourglassHalf, faQuestionCircle, faShoppingBag, faUtensils } from '@fortawesome/free-solid-svg-icons';

export const DetallePedidoView = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [pedidoCompleto, setPedidoCompleto] = useState<PedidoCompleto | null>(null);
  const [detallesProducto, setDetalleProducto] = useState<DetalleProducto[][]>([]);
  const [loading, setLoading] = useState(true);

  const getRegisterData = async () => {
    if (!id) {
      notify('ID de pedido no disponible', 'error');
      setLoading(false);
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
      const pedidoAdaptado: PedidoCompleto = {
        ...pedidoData,
        fechaAlta: pedidoData.fechaPedido || pedidoData.fechaAlta,
        detallesPedido: pedidoData.detalles || pedidoData.detallesPedido || [],
        // Asegurar consistencia en tipos de datos para evitar problemas de renderizado
        total: typeof pedidoData.total === 'string' ? parseFloat(pedidoData.total) : (typeof pedidoData.total === 'number' ? pedidoData.total : undefined),
        totalCosto: typeof pedidoData.totalCosto === 'string' ? parseFloat(pedidoData.totalCosto) : (typeof pedidoData.totalCosto === 'number' ? pedidoData.totalCosto : undefined),
        // Asegurar que tenemos los datos de domicilio si están disponibles
        domicilioEntrega: pedidoData.domicilio || pedidoData.domicilioEntrega || null,
        // Asegurarse que estas propiedades existan, aunque sean undefined
        cliente: pedidoData.cliente || undefined,
        estado: (pedidoData as any).estado || (pedidoData as any).estadoPedido || 'PENDIENTE', // Añadido para asegurar que 'estado' exista
        tipoEnvio: pedidoData.tipoEnvio || CartConstants.DELIVERY, // Default a delivery si no viene
        formaPago: pedidoData.formaPago || 'NO_ESPECIFICADO'
      };
      
      // Log para depurar información del domicilio
      console.log('Información de domicilio en el pedido:', pedidoAdaptado.domicilioEntrega);
      
      console.log('Pedido adaptado a la estructura esperada:', pedidoAdaptado);
      
      // Si es un pedido de delivery y no tiene información de domicilio, intentar obtenerlo
      if (pedidoAdaptado.tipoEnvio === CartConstants.DELIVERY && !pedidoAdaptado.domicilioEntrega) {
        try {
          // El ID del domicilio puede estar en diferentes propiedades según la API original (pedidoData)
          const domicilioId = (pedidoData as any).idDomicilioEntrega || (pedidoData as any).domicilioId || (pedidoData as any).domicilio?.id;
          
          if (domicilioId) {
            console.log(`Intentando obtener información adicional del domicilio ID: ${domicilioId}`);
            
            // Realizar consulta al endpoint de domicilios por ID
            try {
              const domicilioResponse = await axios.get(`${backend_url}/domicilios/formatted/${domicilioId}`);
              
              if (domicilioResponse.data) {
                console.log('Domicilio recuperado desde API:', domicilioResponse.data);
                const partes = (domicilioResponse.data.formattedAddress || '').split(',').map((p: string) => p.trim());
                pedidoAdaptado.domicilioEntrega = {
                  id: domicilioId,
                  calle: partes[0] || 'No disponible',
                  numero: partes[1] || '',
                  localidad: partes[2] || 'No disponible',
                  codigoPostal: partes[3] || 'No disponible',
                  direccionCompleta: domicilioResponse.data.formattedAddress
                };
              }
            } catch (err) {
              console.log('No se pudo obtener el domicilio desde el endpoint principal, intentando con endpoint formateado');
              
              // Intentar con el endpoint de domicilio formateado
              try {
                const domicilioFormateadoResponse = await axios.get(`${backend_url}/domicilios/formatted/${domicilioId}`);
                
                if (domicilioFormateadoResponse.data) {
                  console.log('Domicilio formateado recuperado:', domicilioFormateadoResponse.data);
                  // Crear un objeto de domicilio a partir de la respuesta formateada
                  const direccionCompleta = domicilioFormateadoResponse.data.formattedAddress || '';
                  
                  // Intentar extraer partes de la dirección formateada
                  const partes = direccionCompleta.split(',').map((parte: string) => parte.trim());
                  
                  pedidoAdaptado.domicilioEntrega = {
                    id: domicilioId,
                    calle: partes[0] || 'No disponible',
                    numero: partes[1] || '',
                    localidad: partes[2] || 'No disponible',
                    codigoPostal: partes[3] || 'No disponible',
                    direccionCompleta: direccionCompleta
                  };
                }
              } catch (formattedErr) {
                console.error('Error al intentar obtener el domicilio formateado:', formattedErr);
              }
            }
          } else {
            console.log('El pedido es tipo Delivery pero no tiene ID de domicilio asociado');
          }
        } catch (domErr) {
          console.error('Error al recuperar información adicional del domicilio:', domErr);
          // No mostrar notificación al usuario para no confundirlo, solo logear el error
        }
      }
      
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

  const getArticulosInsumos = async (detalles: NonNullable<PedidoCompleto['detallesPedido']>) => {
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
  const getStatusStyle = (estado?: string | null): { icon: any; color: string; bgColor: string; label: string } => {
    if (!estado) return { icon: faQuestionCircle, color: 'text-text-dark-secondary', bgColor: 'bg-dark-input', label: 'Desconocido' };
    
    // Normalizar el estado (eliminar espacios y convertir a mayúsculas)
    const estadoNorm = estado.trim().toUpperCase().replace(/\s+/g, '_');
    
    switch (estadoNorm) {
      case 'PAGADO':
        return { icon: faCheckCircle, color: 'text-accent-cyan', bgColor: 'bg-accent-cyan/10', label: 'Pagado' };
      case 'PENDIENTE_PAGO':
      case 'PENDIENTE':
        return { icon: faHourglassHalf, color: 'text-yellow-400', bgColor: 'bg-yellow-400/10', label: 'Pendiente de Pago' };
      case 'PREPARACION':
      case 'EN_PREPARACION':
        return { icon: faUtensils, color: 'text-blue-400', bgColor: 'bg-blue-400/10', label: 'En Preparación' };
      case 'PENDIENTE_ENTREGA':
        return { icon: faBoxOpen, color: 'text-purple-400', bgColor: 'bg-purple-400/10', label: 'Pendiente Entrega' };
      case 'EN_CAMINO':
        return { icon: faTruck, color: 'text-indigo-400', bgColor: 'bg-indigo-400/10', label: 'En Camino' };
      case 'COMPLETADO':
      case 'ENTREGADO':
        return { icon: faCheckCircle, color: 'text-green-400', bgColor: 'bg-green-400/10', label: 'Entregado' };
      case 'CANCELADO':
        return { icon: faTimesCircle, color: 'text-accent-magenta', bgColor: 'bg-accent-magenta/10', label: 'Cancelado' };
      default:
        console.log(`Estado no reconocido: "${estado}"`);
        return { icon: faQuestionCircle, color: 'text-text-dark-secondary', bgColor: 'bg-dark-input', label: estado };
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

  if (loading) {
    return <Loader texto="Cargando detalles del pedido CyberChic..." />;
  }

  if (!pedidoCompleto) {
    return (
      <div className="bg-dark-primary min-h-screen flex flex-col items-center justify-center text-center p-8">
        <FontAwesomeIcon icon={faQuestionCircle} className="text-accent-magenta text-6xl mb-6" />
        <h2 className="text-3xl font-display text-text-dark-primary mb-3">Pedido No Encontrado</h2>
        <p className="text-text-dark-secondary mb-6 max-w-md">
          No pudimos encontrar los detalles para el ID de pedido proporcionado. 
          Verifica que el ID sea correcto o contacta a soporte.
        </p>
        <Button 
          type="button"
          content="Volver a Pedidos" 
          callback={() => navigate('/employee/pedidos')} 
          className="bg-accent-cyan hover:bg-accent-cyan-hover text-dark-primary font-semibold py-2.5 px-6 rounded-lg shadow-md"
        />
      </div>
    );
  }

  const { 
    id: pedidoId, 
    fechaAlta, 
    estado,
    tipoEnvio, 
    formaPago, 
    total, 
    cliente, 
    domicilioEntrega, 
    detallesPedido 
  } = pedidoCompleto;

  const statusInfo = getStatusStyle(estado);

  return (
    <div className="bg-dark-primary min-h-screen py-8 px-4 md:px-6 lg:px-8 font-body">
      <div className="max-w-5xl mx-auto">
        <div className="mb-6 flex justify-start">
          <Button 
            type="button"
            callback={() => navigate(-1)} 
            content={<><FontAwesomeIcon icon={faArrowLeft} className="mr-2" /> Volver</>}
            className="bg-dark-surface hover:bg-dark-hover text-text-dark-secondary font-medium py-2 px-4 rounded-lg shadow-sm hover:shadow-card-dark transition-all"
          />
        </div>

        <header className="mb-8 p-6 bg-dark-surface shadow-card-dark rounded-xl">
          <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
            <div>
              <h1 className="text-3xl md:text-4xl font-display text-accent-cyan mb-1">
                Detalle del Pedido #{pedidoId}
              </h1>
              <p className="text-sm text-text-dark-secondary">
                {fechaAlta ? formatearFecha(fechaAlta) : 'Fecha no disponible'}
              </p>
            </div>
            <div className={`inline-flex items-center px-3 py-1.5 rounded-full text-sm font-semibold ${statusInfo.bgColor} ${statusInfo.color}`}>
              <FontAwesomeIcon icon={statusInfo.icon} className="mr-2" />
              {statusInfo.label}
            </div>
          </div>
          <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-4 text-sm border-t border-border-dark-subtle pt-4">
            <div>
              <p className="text-text-dark-tertiary font-medium">Tipo Envío:</p>
              <p className="text-text-dark-secondary font-semibold">{tipoEnvio || 'N/A'}</p>
            </div>
            <div>
              <p className="text-text-dark-tertiary font-medium">Forma Pago:</p>
              <p className="text-text-dark-secondary font-semibold">{formaPago || 'N/A'}</p>
            </div>
            <div className="col-span-2 md:col-span-1">
              <p className="text-text-dark-tertiary font-medium">Total Pedido:</p>
              <p className="text-accent-magenta text-lg font-bold">
                ${typeof total === 'number' ? total.toFixed(2) : (total ? Number(total).toFixed(2) : '0.00')}
              </p>
            </div>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
          {/* Columna de Cliente y Domicilio */} 
          <div className="lg:col-span-1 space-y-8">
            {cliente && (cliente.nombre || cliente.apellido) && (
              <section className="p-6 bg-dark-surface shadow-card-dark rounded-xl">
                <h2 className="text-xl font-display text-accent-magenta mb-4 flex items-center">
                  <FontAwesomeIcon icon={faUserCircle} className="mr-2" /> Cliente CyberChic
                </h2>
                <div className="space-y-1 text-sm">
                  <p><strong className="text-text-dark-secondary">Nombre:</strong> <span className="text-text-dark-primary">{cliente.nombre} {cliente.apellido}</span></p>
                  {cliente.email && <p><strong className="text-text-dark-secondary">Email:</strong> <span className="text-text-dark-primary">{cliente.email}</span></p>}
                  {cliente.telefono && <p><strong className="text-text-dark-secondary">Teléfono:</strong> <span className="text-text-dark-primary">{cliente.telefono}</span></p>}
                </div>
              </section>
            )}

            {tipoEnvio === CartConstants.DELIVERY && domicilioEntrega && (
              <section className="p-6 bg-dark-surface shadow-card-dark rounded-xl">
                <h2 className="text-xl font-display text-accent-magenta mb-4 flex items-center">
                  <FontAwesomeIcon icon={faMapMarkedAlt} className="mr-2" /> Destino Futurista
                </h2>
                <div className="space-y-1 text-sm">
                  <p className="text-text-dark-primary">{domicilioEntrega.direccionCompleta || `${domicilioEntrega.calle} ${domicilioEntrega.numero}, ${domicilioEntrega.localidad}`}</p>
                  {domicilioEntrega.pisoDpto && <p className="text-text-dark-secondary">Piso: {domicilioEntrega.pisoDpto}, Depto: {domicilioEntrega.numeroDpto}</p>}
                  <p className="text-text-dark-secondary">CP: {domicilioEntrega.codigoPostal}</p>
                </div>
              </section>
            )}
          </div>

          {/* Columna de Detalles del Pedido */} 
          <div className="lg:col-span-2">
            <section className="p-6 bg-dark-surface shadow-card-dark rounded-xl">
              <h2 className="text-xl font-display text-accent-cyan mb-5 flex items-center">
                <FontAwesomeIcon icon={faClipboardList} className="mr-2" /> Artículos del Pedido
              </h2>
              {detallesPedido && detallesPedido.length > 0 ? (
                <ul className="space-y-5">
                  {detallesPedido.map((detalle, index) => (
                    <li key={detalle.id || index} className="py-4 border-b border-border-dark-subtle last:border-b-0">
                      <div className="flex justify-between items-start gap-4">
                        <div>
                          <h3 className="text-lg font-semibold text-text-dark-primary mb-1">
                            {detalle.articuloManufacturado?.denominacion || detalle.articuloInsumo?.denominacion || 'Artículo Desconocido'}
                          </h3>
                          <p className="text-sm text-text-dark-secondary">
                            Cantidad: {detalle.cantidad} x ${detalle.subtotal && detalle.cantidad ? (Number(detalle.subtotal) / detalle.cantidad).toFixed(2) : 'N/A'}
                          </p>
                        </div>
                        <p className="text-md font-semibold text-accent-cyan whitespace-nowrap">
                          ${detalle.subtotal ? Number(detalle.subtotal).toFixed(2) : '0.00'}
                        </p>
                      </div>
                      {/* Mostrar ingredientes si existen para este producto */} 
                      {detallesProducto[index] && detallesProducto[index].length > 0 && (
                        <div className="mt-3 pl-4 border-l-2 border-accent-magenta/30">
                          <h4 className="text-sm font-semibold text-accent-magenta mb-1.5">Ingredientes CyberCore:</h4>
                          <ul className="list-disc list-inside space-y-0.5">
                            {detallesProducto[index].map(ing => (
                              <li key={ing.id} className="text-xs text-text-dark-secondary">
                                {ing.articuloInsumo?.denominacion} - {ing.cantidad} {ing.unidadMedida?.abreviatura || 'un.'}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-center text-text-dark-secondary py-8">
                  <FontAwesomeIcon icon={faShoppingBag} className="text-3xl mb-3" /> <br/>
                  Este pedido no contiene artículos.
                </p>
              )}
            </section>
          </div>
        </div>
        
        {/* Opcional: Botón para generar factura si el rol es cajero 
        {userRole === employeeRoles.CAJERO && estadoPedido === 'COMPLETADO' && (
            <div className="mt-8 text-center">
                <Button content="Generar Factura" className="..." />
            </div>
        )}
        */}

      </div>
      <ToastAlert />
    </div>
  );
};
