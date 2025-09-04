import React, { useState, useEffect } from 'react';
import EbCard from '../../components/EbCard/EbCard';
import EbButton from '../../components/EbButton/EbButton';
import { notify } from '../../components/Toast/ToastAlert';
import { DeliveryService } from '../../API/Services/DeliveryService';
import { PedidoDeliveryDto, DeliveryDto } from '../../Interfaces/Delivery';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faMotorcycle,
  faClock,
  faUser,
  faMapMarkerAlt,
  faCreditCard,
  faCheckCircle,
  faSync,
  faDollarSign,
  faBoxOpen,
  faPhone,
  faRoute,
  faFlag
} from '@fortawesome/free-solid-svg-icons';
import { faArrowLeft } from '@fortawesome/free-solid-svg-icons';
import { useNavigate } from 'react-router-dom';
import { useAuth0 } from '@auth0/auth0-react';
import { useUser } from '../../context/UserProvider';
import { employeeRoles } from '../../Utils/Constants/UserRoles';
import { useDevelopmentContext } from '../../components/Auth0/Auth0ProviderWithNavigate';

const DeliveryView: React.FC = () => {
  const navigate = useNavigate();
  const { getAccessTokenSilently } = useAuth0();
  const { userRole } = useUser();
  const devContext = useDevelopmentContext();
  const isAdmin = userRole === employeeRoles.ADMINISTRADOR;
  
  const [pedidosAsignados, setPedidosAsignados] = useState<PedidoDeliveryDto[]>([]);
  const [perfilDelivery, setPerfilDelivery] = useState<DeliveryDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [completandoPedido, setCompletandoPedido] = useState<string | null>(null);
  const [modalCompletarEntrega, setModalCompletarEntrega] = useState<{
    show: boolean;
    pedidoId: string;
    pedido: PedidoDeliveryDto | null;
  }>({
    show: false,
    pedidoId: '',
    pedido: null
  });

  useEffect(() => {
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    setLoading(true);
    try {
      // Intentar cargar perfil y pedidos con autenticación (con fallbacks internos)
      await cargarPerfilDelivery();
      await cargarPedidosAsignados();
    } catch (error) {
      console.error('Error al cargar datos:', error);
    } finally {
      setLoading(false);
    }
  };

  const cargarDatosPublicos = async () => {
    try {


      // Cargar todos los deliveries desde endpoint público
      const allDeliveries = await DeliveryService.getAllDeliveries();


      if (allDeliveries.length > 0) {
        // Si no es admin, usar el primer delivery como perfil del usuario
        if (!isAdmin) {
          setPerfilDelivery(allDeliveries[0]);

        }
      }

      // Por ahora, lista de pedidos vacía hasta resolver autenticación
      setPedidosAsignados([]);

    } catch (error) {
      console.error('Error al cargar datos públicos:', error);
      notify('Error al cargar datos del panel delivery', 'error');
    }
  };

  const cargarPerfilDelivery = async () => {
    try {
      let token;

      if (devContext?.isDevelopmentMode && devContext.mockUser) {
        // Usar el método correcto para generar tokens mock
        token = devContext.generateMockToken(devContext.mockUser);
      } else {
        token = await getAccessTokenSilently();
      }

      try {
        const perfil = await DeliveryService.getPerfilDelivery(token);
        setPerfilDelivery(perfil);
      } catch (authError) {
        console.log('Error de autenticación en getPerfilDelivery, usando datos de fallback');

        if (!isAdmin) {
          // Para usuarios delivery, intentar obtener datos del endpoint sin auth
          try {
            const allDeliveries = await DeliveryService.getAllDeliveries();
            // En modo desarrollo, asumir que el primer delivery es el del usuario actual
            const fallbackPerfil = allDeliveries[0];
            if (fallbackPerfil) {
              setPerfilDelivery(fallbackPerfil);
              console.log('Usando perfil de fallback:', fallbackPerfil.nombre);
            }
          } catch (fallbackError) {
            console.log('También falló el fallback');
          }
        }
      }
    } catch (error) {
      console.error('Error al cargar perfil de delivery:', error);
      if (!isAdmin) {
        notify('Error al cargar perfil de delivery', 'error');
      }
    }
  };

  const cargarPedidosAsignados = async () => {
    try {
      let token;

      if (devContext?.isDevelopmentMode && devContext.mockUser) {
        // Usar el método correcto para generar tokens mock
        token = devContext.generateMockToken(devContext.mockUser);

      } else {
        token = await getAccessTokenSilently();
      }

      if (isAdmin) {
        // En modo admin, intenta cargar también con autenticación si hay token
        try {
          const pedidos = await DeliveryService.getMisPedidos(token!);
          setPedidosAsignados(pedidos);
        } catch {
          setPedidosAsignados([]);
        }
      } else {
        // Para delivery, intentar obtener pedidos asignados
        try {
          const pedidos = await DeliveryService.getMisPedidos(token);
          setPedidosAsignados(pedidos);
        } catch (deliveryError) {
          console.log('Error de autenticación en getMisPedidos, usando fallback');
          // Fallback: si existe perfil con pedidoActualId, mostrar tarjeta mínima
          if (perfilDelivery?.pedidoActualId) {
            setPedidosAsignados([{
              id: perfilDelivery.pedidoActualId,
              fechaPedido: new Date().toISOString(),
              horaEstimadaFinalizacion: new Date().toISOString(),
              total: 0,
              estado: 'EN_CAMINO',
              tipoEnvio: 'DELIVERY',
              formaPago: 'EFECTIVO',
              cliente: { id: '', nombre: 'Cliente', apellido: '', telefono: '', email: '' },
              domicilioEntrega: null,
              detalles: [],
              factura: null
            } as any]);
          } else {
            setPedidosAsignados([]);
          }
        }
      }
    } catch (error) {
      console.error('Error al cargar pedidos asignados:', error);
      if (!isAdmin) {
        notify('Error al cargar pedidos asignados', 'error');
      }
      setPedidosAsignados([]);
    }
  };

  const abrirModalCompletarEntrega = (pedido: PedidoDeliveryDto) => {
    setModalCompletarEntrega({
      show: true,
      pedidoId: pedido.id,
      pedido
    });
  };

  const cerrarModalCompletarEntrega = () => {
    setModalCompletarEntrega({
      show: false,
      pedidoId: '',
      pedido: null
    });
  };

  const completarEntrega = async () => {
    if (!modalCompletarEntrega.pedidoId) return;

    try {
      setCompletandoPedido(modalCompletarEntrega.pedidoId);

      let token;

      if (devContext?.isDevelopmentMode && devContext.mockUser) {
        // Usar el método correcto para generar tokens mock
        token = devContext.generateMockToken(devContext.mockUser);
      } else {
        token = await getAccessTokenSilently();
      }

      await DeliveryService.completarEntrega(modalCompletarEntrega.pedidoId, token);

      cerrarModalCompletarEntrega();
      await cargarDatos();
    } catch (error) {
      console.error('Error al completar entrega:', error);
    } finally {
      setCompletandoPedido(null);
    }
  };

  const formatearFecha = (fecha: string) => {
    return new Date(fecha).toLocaleString('es-AR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatearPrecio = (precio: number) => {
    return new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency: 'ARS'
    }).format(precio);
  };

  const getEstadoDeliveryColor = (estado: string) => {
    switch (estado) {
      case 'DISPONIBLE':
        return 'bg-green-100 text-green-800';
      case 'OCUPADO':
        return 'bg-yellow-100 text-yellow-800';
      case 'INACTIVO':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="flex items-center space-x-3">
          <FontAwesomeIcon icon={faSync} className="h-6 w-6 animate-spin text-accent-cyan" />
          <span className="text-xl text-text-dark-primary">Cargando panel de delivery...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-8 bg-dark-primary min-h-screen">
      {isAdmin && (
        <div className="flex justify-start">
          <button
            onClick={() => navigate('/employee')}
            className="flex items-center gap-2 bg-dark-surface text-text-dark-secondary hover:bg-dark-surface/70 hover:text-accent-cyan px-4 py-2 rounded-lg shadow-sm transition-colors text-sm"
          >
            <FontAwesomeIcon icon={faArrowLeft} />
            Volver al Dashboard
          </button>
        </div>
      )}
      {/* Header */}
      <div className="text-center mb-8">
        <div className="flex items-center justify-center space-x-3 mb-4">
          <FontAwesomeIcon icon={faMotorcycle} className="h-8 w-8 text-accent-cyan" />
          <h1 className="text-4xl font-display font-bold text-text-dark-primary">Panel de Delivery</h1>
        </div>
        <p className="text-lg text-text-dark-secondary max-w-2xl mx-auto">
          Gestiona tus entregas y completa pedidos asignados
        </p>
        <div className="mt-4">
          <EbButton
            onClick={cargarDatos}
            btnType="ghost"
            disabled={loading}
          >
            <FontAwesomeIcon icon={faSync} className={`mr-2 ${loading ? 'animate-spin' : ''}`} />
            Actualizar
          </EbButton>
        </div>

        {/* Mensaje informativo para administradores */}
        {isAdmin && (
          <div className="mt-4 rounded-lg bg-blue-500/20 p-3 text-center">
            <p className="text-sm text-blue-300">
              Estás viendo el panel de delivery como <strong>Administrador</strong>.
              Para ver pedidos específicos de delivery, usa el selector de usuario para cambiar a un usuario delivery.
            </p>
          </div>
        )}

        {/* Mensaje sobre modo desarrollo */}
        {devContext?.isDevelopmentMode && (
          <div className="mt-4 rounded-lg bg-yellow-500/20 p-3 text-center">
            <p className="text-sm text-yellow-300">
              <strong>Modo Desarrollo:</strong> Usando datos públicos mientras se configura la autenticación.
              Los pedidos específicos de delivery no están disponibles temporalmente.
            </p>
          </div>
        )}
      </div>

      {/* Información del delivery - Solo mostrar si es delivery real o admin con datos */}
      {perfilDelivery && !isAdmin && (
        <div className="bg-dark-surface rounded-xl p-6 shadow-card-dark mb-8">
          <h2 className="text-2xl font-display font-bold text-text-dark-primary mb-4">
            Mi Información
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="space-y-2">
              <p className="text-sm text-text-dark-secondary">Nombre</p>
              <p className="text-lg font-semibold text-text-dark-primary">
                {perfilDelivery.nombre} {perfilDelivery.apellido}
              </p>
            </div>
            <div className="space-y-2">
              <p className="text-sm text-text-dark-secondary">Estado</p>
              <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getEstadoDeliveryColor(perfilDelivery.estado)}`}>
                {perfilDelivery.estado}
              </span>
            </div>
            <div className="space-y-2">
              <p className="text-sm text-text-dark-secondary">Vehículo</p>
              <p className="text-lg font-semibold text-text-dark-primary">
                {perfilDelivery.vehiculo || 'No especificado'}
                {perfilDelivery.patente && ` - ${perfilDelivery.patente}`}
              </p>
            </div>
            <div className="space-y-2">
              <p className="text-sm text-text-dark-secondary">Teléfono</p>
              <p className="text-lg font-semibold text-text-dark-primary">
                <FontAwesomeIcon icon={faPhone} className="mr-2 text-accent-cyan" />
                {perfilDelivery.telefono}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <EbCard
          titulo="Pedidos Asignados"
          descripcion="En camino"
          precio={pedidosAsignados.length.toString()}
          className="text-center"
          accion={
            <div className="text-center w-full">
              <FontAwesomeIcon icon={faBoxOpen} className="h-12 w-12 text-accent-cyan mx-auto" />
            </div>
          }
        />
        
        <EbCard
          titulo="Estado"
          descripcion="Disponibilidad actual"
          precio={perfilDelivery?.estado || 'N/A'}
          className="text-center"
          accion={
            <div className="text-center w-full">
              <FontAwesomeIcon icon={faFlag} className="h-12 w-12 text-accent-magenta mx-auto" />
            </div>
          }
        />

        <EbCard
          titulo="Total a Entregar"
          descripcion="Valor de pedidos"
          precio={formatearPrecio(
            pedidosAsignados.reduce((total, pedido) => total + Number(pedido.total), 0)
          )}
          className="text-center"
          accion={
            <div className="text-center w-full">
              <FontAwesomeIcon icon={faDollarSign} className="h-12 w-12 text-accent-cyan mx-auto" />
            </div>
          }
        />
      </div>

      {/* Lista de pedidos asignados */}
      <div className="space-y-6">
        <h2 className="text-2xl font-display font-bold text-text-dark-primary mb-4">
          Mis Pedidos Asignados
        </h2>
        
        {pedidosAsignados.length === 0 ? (
          <EbCard
            titulo="No tienes pedidos asignados"
            descripcion="No hay pedidos asignados para entrega en este momento."
            className="text-center py-12"
            accion={
              <div className="text-center w-full">
                <FontAwesomeIcon icon={faCheckCircle} className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              </div>
            }
          />
        ) : (
          pedidosAsignados.map((pedido) => (
            <div key={pedido.id} className="bg-dark-surface rounded-xl border-l-4 border-l-accent-cyan p-6 shadow-card-dark">
              {/* Header del Pedido */}
              <div className="flex flex-wrap items-center justify-between mb-6 gap-4">
                <div>
                  <h3 className="text-2xl font-display font-bold text-text-dark-primary mb-2">
                    Pedido #{pedido.id.slice(-8).toUpperCase()}
                  </h3>
                  <div className="flex flex-wrap items-center gap-4 text-sm text-text-dark-secondary">
                    <span className="flex items-center">
                      <FontAwesomeIcon icon={faClock} className="mr-2" />
                      {formatearFecha(pedido.fechaPedido)}
                    </span>
                    <span className="flex items-center">
                      <FontAwesomeIcon icon={faUser} className="mr-2" />
                      {pedido.cliente.nombre} {pedido.cliente.apellido}
                    </span>
                    <span className="flex items-center">
                      <FontAwesomeIcon icon={faPhone} className="mr-2" />
                      {pedido.cliente.telefono}
                    </span>
                  </div>
                </div>
                
                <div className="text-right">
                  <div className="text-2xl font-bold text-accent-cyan mb-2">
                    {formatearPrecio(Number(pedido.total))}
                  </div>
                  <span className="px-3 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-800">
                    En Camino
                  </span>
                </div>
              </div>

              {/* Dirección de entrega */}
              {pedido.domicilioEntrega && (
                <div className="mb-6 p-4 bg-dark-input rounded-lg">
                  <h4 className="font-semibold text-text-dark-primary mb-3">
                    <FontAwesomeIcon icon={faMapMarkerAlt} className="mr-2 text-accent-cyan" />
                    Dirección de Entrega
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <p className="text-text-dark-primary font-medium">
                        {pedido.domicilioEntrega.calle} {pedido.domicilioEntrega.numero}
                      </p>
                      {(pedido.domicilioEntrega.pisoDpto || pedido.domicilioEntrega.numeroDpto) && (
                        <p className="text-text-dark-secondary text-sm">
                          {pedido.domicilioEntrega.pisoDpto && `Piso ${pedido.domicilioEntrega.pisoDpto}`}
                          {pedido.domicilioEntrega.numeroDpto && `, Depto ${pedido.domicilioEntrega.numeroDpto}`}
                        </p>
                      )}
                      <p className="text-text-dark-secondary">
                        {pedido.domicilioEntrega.localidad} - CP: {pedido.domicilioEntrega.codigoPostal}
                      </p>
                    </div>
                    <div className="text-right">
                      <EbButton
                        onClick={() => window.open(`https://maps.google.com/maps?q=${encodeURIComponent(
                          `${pedido.domicilioEntrega!.calle} ${pedido.domicilioEntrega!.numero}, ${pedido.domicilioEntrega!.localidad}`
                        )}`, '_blank')}
                        btnType="ghost"
                        className="text-sm"
                      >
                        <FontAwesomeIcon icon={faRoute} className="mr-2" />
                        Ver en Maps
                      </EbButton>
                    </div>
                  </div>
                </div>
              )}              {/* Detalles del pedido */}
              <div className="mb-6 p-4 bg-dark-input rounded-lg">
                <h4 className="font-semibold text-text-dark-primary mb-3">
                  <FontAwesomeIcon icon={faBoxOpen} className="mr-2 text-accent-cyan" />
                  Productos a Entregar
                </h4>
                <div className="space-y-3">
                  {pedido.detalles.map((detalle) => (
                    <div key={detalle.id} className="flex justify-between items-start p-3 bg-dark-surface rounded-lg">
                      <div className="flex-1">
                        <div className="flex items-center gap-3">
                          {detalle.articuloManufacturado?.urlImagen && (
                            <img 
                              src={detalle.articuloManufacturado.urlImagen} 
                              alt={detalle.articuloManufacturado.denominacion}
                              className="w-12 h-12 object-cover rounded-lg"
                            />
                          )}
                          <div>
                            <h5 className="font-semibold text-text-dark-primary">
                              {detalle.articuloManufacturado?.denominacion || 'Producto'}
                            </h5>
                            {detalle.articuloManufacturado?.descripcion && (
                              <p className="text-sm text-text-dark-secondary">
                                {detalle.articuloManufacturado.descripcion}
                              </p>
                            )}
                            <div className="flex items-center gap-4 mt-1">
                              <span className="text-sm text-accent-cyan font-medium">
                                Cantidad: {detalle.cantidad}
                              </span>
                              <span className="text-sm text-text-dark-secondary">
                                Precio unit: {formatearPrecio(Number(detalle.articuloManufacturado?.precioVenta || 0))}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="text-lg font-semibold text-accent-cyan">
                          {formatearPrecio(Number(detalle.subtotal))}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-4 pt-4 border-t border-border-dark-subtle">
                  <div className="flex justify-between items-center">
                    <span className="font-semibold text-text-dark-primary text-lg">Total del Pedido:</span>
                    <span className="font-bold text-accent-cyan text-xl">
                      {formatearPrecio(Number(pedido.total))}
                    </span>
                  </div>
                  <div className="flex justify-between items-center mt-2">
                    <span className="text-sm text-text-dark-secondary">Forma de Pago:</span>
                    <span className="text-sm text-text-dark-primary font-medium px-3 py-1 bg-dark-surface rounded-full">
                      <FontAwesomeIcon icon={faCreditCard} className="mr-2" />
                      {pedido.formaPago}
                    </span>
                  </div>
                  {pedido.factura && (
                    <div className="flex justify-between items-center mt-2">
                      <span className="text-sm text-text-dark-secondary">Factura:</span>
                      <span className="text-sm text-text-dark-primary font-medium">
                        #{pedido.factura.id.slice(-8).toUpperCase()}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Acciones */}
              <div className="flex flex-wrap gap-3 justify-end">
                <EbButton
                  onClick={() => abrirModalCompletarEntrega(pedido)}
                  btnType="primary"
                  disabled={completandoPedido === pedido.id}
                >
                  <FontAwesomeIcon 
                    icon={completandoPedido === pedido.id ? faSync : faCheckCircle} 
                    className={`mr-2 ${completandoPedido === pedido.id ? 'animate-spin' : ''}`} 
                  />
                  {completandoPedido === pedido.id ? 'Completando...' : 'Marcar como Entregado'}
                </EbButton>
              </div>
            </div>
          ))
        )}
      </div>      {/* Modal para completar entrega */}
      {modalCompletarEntrega.show && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-dark-primary/80 backdrop-blur-md flex items-center justify-center transition-opacity p-4">
          <div className="relative w-full max-w-lg transform flex flex-col gap-6 overflow-hidden rounded-xl bg-dark-surface p-6 sm:p-8 text-left shadow-card-dark transition-all">
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-semibold text-text-dark-primary">Completar Entrega</h3>
              <button
                onClick={cerrarModalCompletarEntrega}
                className="text-text-dark-secondary hover:text-text-dark-primary"
              >
                ✕
              </button>
            </div>
            
            <p className="text-text-dark-secondary">
              ¿Confirmas que has entregado el pedido #{modalCompletarEntrega.pedido?.id.slice(-8).toUpperCase()} al cliente?
            </p>
            
            {modalCompletarEntrega.pedido && (
              <div className="mt-4 p-4 bg-dark-input rounded-lg">
                <h4 className="font-semibold text-text-dark-primary mb-2">Resumen del Pedido</h4>
                <div className="space-y-1 text-sm text-text-dark-secondary">
                  <p><strong className="text-text-dark-primary">Cliente:</strong> {modalCompletarEntrega.pedido.cliente.nombre} {modalCompletarEntrega.pedido.cliente.apellido}</p>
                  <p><strong className="text-text-dark-primary">Total:</strong> {formatearPrecio(Number(modalCompletarEntrega.pedido.total))}</p>
                  <p><strong className="text-text-dark-primary">Forma de Pago:</strong> {modalCompletarEntrega.pedido.formaPago}</p>
                  {modalCompletarEntrega.pedido.domicilioEntrega && (
                    <p><strong className="text-text-dark-primary">Dirección:</strong> {modalCompletarEntrega.pedido.domicilioEntrega.calle} {modalCompletarEntrega.pedido.domicilioEntrega.numero}</p>
                  )}
                </div>
              </div>
            )}
            
            <div className="flex gap-3 pt-4">
              <EbButton
                onClick={cerrarModalCompletarEntrega}
                btnType="ghost"
              >
                Cancelar
              </EbButton>
              <EbButton
                onClick={completarEntrega}
                btnType="primary"
                disabled={completandoPedido === modalCompletarEntrega.pedidoId}
              >
                {completandoPedido === modalCompletarEntrega.pedidoId ? 'Completando...' : 'Sí, Completar Entrega'}
              </EbButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DeliveryView;
