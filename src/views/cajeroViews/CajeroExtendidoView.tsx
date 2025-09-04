import React, { useState, useEffect } from 'react';
import EbCard from '../../components/EbCard/EbCard';
import EbButton from '../../components/EbButton/EbButton';
import { notify } from '../../components/Toast/ToastAlert';
import { cajeroService } from '../../services/cajeroService';
import { useAuth0Enhanced } from '../../components/Auth0/Auth0ProviderWithNavigate';
import { CajeroExtendidoService } from '../../API/Services/CajeroExtendidoService';
import { DeliveryService } from '../../API/Services/DeliveryService';
import { PedidoCompleto } from '../../API/Types/pedido.types';
import { DeliveryDto } from '../../Interfaces/Delivery';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faShoppingCart,
  faClock,
  faUser,
  faMapMarkerAlt,
  faCheckCircle,
  faSync,
  faExclamationTriangle,
  faStore,
  faTruck,
  faBoxOpen,
  faMotorcycle,
  faHandHoldingUsd,
  faTimes,
  faUtensils,
  faTag,
  faGift,
  faArrowLeft,
} from '@fortawesome/free-solid-svg-icons';
import { useNavigate } from 'react-router-dom';

const CajeroExtendidoView: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated, getAccessTokenSilently } = useAuth0Enhanced();
  // Estados para pedidos pendientes de pago
  const [pedidosPendientes, setPedidosPendientes] = useState<PedidoCompleto[]>([]);
  const [filtroPendientes, setFiltroPendientes] = useState({
    query: '',
    tipoEnvio: 'ALL' as 'ALL' | 'DELIVERY' | 'TAKE_AWAY',
    formaPago: 'ALL' as 'ALL' | 'EFECTIVO' | 'MERCADO_PAGO',
    fechaDesde: '' as string,
    fechaHasta: '' as string,
  });
  const [pagePend, setPagePend] = useState(1);
  const [pageSizePend, setPageSizePend] = useState(5);
  const [confirmandoPedido, setConfirmandoPedido] = useState<string | null>(null);
  const [validandoPedido, setValidandoPedido] = useState<string | null>(null);

  // Estados para pedidos pendientes de entrega
  const [pedidosPendienteEntrega, setPedidosPendienteEntrega] = useState<PedidoCompleto[]>([]);
  const [filtroEntrega, setFiltroEntrega] = useState({
    query: '',
    tipoEnvio: 'ALL' as 'ALL' | 'DELIVERY' | 'TAKE_AWAY',
    formaPago: 'ALL' as 'ALL' | 'EFECTIVO' | 'MERCADO_PAGO',
    fechaDesde: '' as string,
    fechaHasta: '' as string,
  });
  const [pageEnt, setPageEnt] = useState(1);
  const [pageSizeEnt, setPageSizeEnt] = useState(5);
  const [deliveriesDisponibles, setDeliveriesDisponibles] = useState<DeliveryDto[]>([]);
  const [entregandoPedido, setEntregandoPedido] = useState<string | null>(null);
  const [asignandoDelivery, setAsignandoDelivery] = useState<string | null>(null);

  // Estados generales
  const [loading, setLoading] = useState(true);
  const [seccionActiva, setSeccionActiva] = useState<'pendientes' | 'entrega'>('pendientes');

  // Estados para modales
  const [modalAsignarDelivery, setModalAsignarDelivery] = useState<{
    show: boolean;
    pedidoId: string;
    deliverySeleccionado: string;
  }>({
    show: false,
    pedidoId: '',
    deliverySeleccionado: '',
  });

  useEffect(() => {
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    setLoading(true);
    try {
      await Promise.all([
        cargarPedidosPendientes(),
        cargarPedidosPendienteEntrega(),
        cargarDeliveriesDisponibles(),
      ]);
      setPagePend(1);
      setPageEnt(1);
    } catch (error) {
      console.error('Error al cargar datos:', error);
    } finally {
      setLoading(false);
    }
  };
  const cargarPedidosPendientes = async () => {
    try {
      const token = isAuthenticated ? await getAccessTokenSilently() : undefined;
      const pedidos = await cajeroService.getPedidosPendientes(token);
      setPedidosPendientes(pedidos);
    } catch (error) {
      console.error('Error al cargar pedidos pendientes:', error);
      notify('Error al cargar los pedidos pendientes', 'error');
    }
  };

  const cargarPedidosPendienteEntrega = async () => {
    try {
      // Bypass Auth0 token for now
      const pedidos = await CajeroExtendidoService.getPedidosPendienteEntrega();
      setPedidosPendienteEntrega(pedidos);
    } catch (error) {
      console.error('Error al cargar pedidos pendientes de entrega:', error);
      notify('Error al cargar los pedidos pendientes de entrega', 'error');
    }
  };

  const cargarDeliveriesDisponibles = async () => {
    try {
      // Bypass Auth0 token for now
      const deliveries = await DeliveryService.getDeliveriesDisponibles();
      setDeliveriesDisponibles(deliveries);
    } catch (error) {
      console.error('Error al cargar deliveries disponibles:', error);
      notify('Error al cargar deliveries disponibles', 'error');
    }
  };

  const validarConfirmacion = async (pedidoId: string) => {
    try {
      console.log('🔍 Iniciando validación de stock para pedido:', pedidoId);
      setValidandoPedido(pedidoId);

      const token = isAuthenticated ? await getAccessTokenSilently() : undefined;
      console.log('🔐 Token obtenido:', token ? 'Sí' : 'No');

      const validacion = await cajeroService.validarConfirmacion(pedidoId, token);
      console.log('📦 Resultado de validación:', validacion);

      if (!validacion) {
        console.error('❌ No se recibió respuesta de validación');
        notify('Error: No se recibió respuesta del servidor', 'error');
        return false;
      }

      // Verificar estructura de respuesta
      if (typeof validacion.esValido === 'undefined') {
        console.error('❌ Respuesta de validación malformada:', validacion);
        notify('Error: Respuesta del servidor malformada', 'error');
        return false;
      }

      if (!validacion.esValido) {
        console.log('⚠️ Validación fallida, errores:', validacion.errores);
        const errores = validacion.errores || [];
        const erroresTexto = errores.map((error: any) => error.mensaje || 'Error desconocido').join('\n');
        notify(`No se puede confirmar el pedido:\n${erroresTexto}`, 'error');
        return false;
      }

      if (validacion.advertencias && validacion.advertencias.length > 0) {
        console.log('⚠️ Advertencias encontradas:', validacion.advertencias);
        const advertenciasTexto = validacion.advertencias.map((adv: any) => adv.mensaje || 'Advertencia').join('\n');
        notify(`Advertencias de stock:\n${advertenciasTexto}`, 'warning');
      }

      console.log('✅ Validación exitosa');
      notify('✅ Pedido validado exitosamente. Puede proceder con la confirmación.', 'success');
      return true;
    } catch (error: any) {
      console.error('❌ Error al validar confirmación:', error);

      // Manejo específico de errores
      let errorMessage = 'Error al validar el pedido';

      if (error.message?.includes('404')) {
        errorMessage = 'Error: Endpoint de validación no encontrado. Verifique la configuración del servidor.';
      } else if (error.message?.includes('400')) {
        errorMessage = 'Error: Datos del pedido inválidos para validación.';
      } else if (error.message?.includes('401')) {
        errorMessage = 'Error: No autorizado. Verifique su sesión.';
      } else if (error.message?.includes('403')) {
        errorMessage = 'Error: No tiene permisos para validar pedidos.';
      } else if (error.message?.includes('500')) {
        errorMessage = 'Error interno del servidor. Contacte al administrador.';
      } else if (error.message) {
        errorMessage = `Error: ${error.message}`;
      }

      notify(errorMessage, 'error');
      return false;
    } finally {
      setValidandoPedido(null);
    }
  };

  const confirmarPedido = async (pedidoId: string) => {
    // Prevenir múltiples ejecuciones simultáneas
    if (confirmandoPedido === pedidoId) {
      console.warn('⚠️ Confirmación ya en progreso para pedido:', pedidoId);
      return;
    }

    try {
      console.log('🔄 Iniciando confirmación de pedido:', pedidoId);
      setConfirmandoPedido(pedidoId);
      
      const token = isAuthenticated ? await getAccessTokenSilently() : undefined;
      const resultado = await cajeroService.confirmarPedido(pedidoId, token);
      console.log('✅ Pedido confirmado exitosamente:', resultado);

      notify('¡Pedido confirmado! Estado -> PREPARACIÓN y stock descontado.', 'success');

      // Actualizar estado del pedido localmente sin esperar recarga completa
      setPedidosPendientes(prev => prev.map(p => p.id === pedidoId ? { ...p, estado: 'PREPARACION' } : p));

      // Recarga diferida para sincronizar otros datos (factura, tiempos, etc.)
      setTimeout(async () => {
        await cargarPedidosPendientes();
      }, 800);
      
    } catch (error) {
      console.error('❌ Error al confirmar pedido:', error);
      const errorMessage = error instanceof Error ? error.message : 'Error desconocido';
      notify(`Error al confirmar el pedido: ${errorMessage}`, 'error');
    } finally {
      // Limpiar estado después de un delay para evitar clics rápidos
      setTimeout(() => {
        setConfirmandoPedido(null);
      }, 1000);
    }
  };

  const entregarPedidoLocal = async (pedidoId: string) => {
    try {
      setEntregandoPedido(pedidoId);
      // Bypass Auth0 token for now
      await CajeroExtendidoService.entregarPedidoLocal(pedidoId);

      await cargarDatos();
    } catch (error) {
      console.error('Error al entregar pedido local:', error);
    } finally {
      setEntregandoPedido(null);
    }
  };

  const abrirModalAsignarDelivery = (pedidoId: string) => {
    setModalAsignarDelivery({
      show: true,
      pedidoId,
      deliverySeleccionado: '',
    });
  };

  const cerrarModalAsignarDelivery = () => {
    setModalAsignarDelivery({
      show: false,
      pedidoId: '',
      deliverySeleccionado: '',
    });
  };
  const asignarYEntregarDelivery = async () => {
    if (!modalAsignarDelivery.deliverySeleccionado) {
      notify('Debe seleccionar un delivery', 'error');
      return;
    }

    try {
      setAsignandoDelivery(modalAsignarDelivery.pedidoId);
      // Bypass Auth0 token for now

      // Asignar delivery al pedido
      await DeliveryService.asignarPedido({
        deliveryId: modalAsignarDelivery.deliverySeleccionado,
        pedidoId: modalAsignarDelivery.pedidoId,
      });

      notify('Delivery asignado exitosamente', 'success');
      cerrarModalAsignarDelivery();
      await cargarDatos();
    } catch (error) {
      console.error('Error al asignar delivery:', error);
      notify('Error al asignar el delivery al pedido', 'error');
    } finally {
      setAsignandoDelivery(null);
    }
  };

  const formatearFecha = (fecha: string) => {
    return new Date(fecha).toLocaleString('es-AR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatearPrecio = (precio: number) => {
    return new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency: 'ARS',
    }).format(precio);
  };

  // Helpers de filtros y paginación
  const aplicaFiltros = (items: PedidoCompleto[], f: typeof filtroPendientes) => {
    return items.filter(p => {
      const txt = `${p.cliente?.nombre || ''} ${p.cliente?.apellido || ''} ${p.id}`.toLowerCase();
      const okTxt = f.query ? txt.includes(f.query.toLowerCase()) : true;
      const okTipo = f.tipoEnvio === 'ALL' ? true : p.tipoEnvio === f.tipoEnvio;
      const okPago = f.formaPago === 'ALL' ? true : p.formaPago === f.formaPago;
      const fecha = new Date(p.fechaPedido).getTime();
      const okDesde = f.fechaDesde ? fecha >= new Date(f.fechaDesde).getTime() : true;
      const okHasta = f.fechaHasta ? fecha <= new Date(f.fechaHasta).getTime() + 86399999 : true;
      return okTxt && okTipo && okPago && okDesde && okHasta;
    });
  };

  const pagina = <T,>(items: T[], page: number, size: number) => {
    const start = (page - 1) * size;
    return items.slice(start, start + size);
  };

  const renderDetalleProducto = (detalle: any, index: number) => {
    // Detectar el tipo de producto basado en los datos del backend
    const esPromocion = detalle.promocion || detalle.tipoProducto === 'PROMOCION';
    const esInsumo = detalle.articuloInsumo || detalle.tipoProducto === 'ARTICULO_INSUMO';
    const esArticuloManufacturado = detalle.articuloManufacturado || detalle.tipoProducto === 'ARTICULO_MANUFACTURADO';

    // Renderizar promoción
    if (esPromocion) {
      const promocion = detalle.promocion;
      return (
        <div
          key={index}
          className="flex items-center justify-between rounded-lg border border-red-200 bg-gradient-to-r from-red-50 to-pink-50 p-3"
        >
          <div className="flex items-center space-x-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-r from-red-500 to-pink-500">
              <FontAwesomeIcon icon={faGift} className="text-xs text-white" />
            </div>
            <div>
              <p className="flex items-center gap-2 font-semibold text-gray-800">
                <FontAwesomeIcon icon={faTag} className="text-xs text-red-500" />
                {promocion?.denominacion || 'Promoción especial'}
              </p>
              <p className="text-xs text-gray-600">
                Promoción • {formatearPrecio(promocion?.precioPromocional || Number(detalle.subtotal) / detalle.cantidad)}
              </p>
            </div>
          </div>
          <div className="text-right">
            <span className="text-sm font-semibold text-red-600">x{detalle.cantidad}</span>
            <p className="text-xs text-gray-500">{formatearPrecio(Number(detalle.subtotal))}</p>
          </div>
        </div>
      );
    }

    // Renderizar insumo
    if (esInsumo) {
      const insumo = detalle.articuloInsumo;
      return (
        <div key={index} className="flex items-center justify-between rounded-lg bg-blue-50 border border-blue-200 p-3">
          <div className="flex items-center space-x-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-500">
              <span className="text-sm font-bold text-white">{detalle.cantidad}</span>
            </div>
            <div>
              <p className="font-semibold text-gray-800">
                {insumo?.denominacion || 'Insumo'}
              </p>
              <p className="text-xs text-gray-600">
                Insumo • {formatearPrecio(insumo?.precioVenta || insumo?.precioCompra || Number(detalle.subtotal) / detalle.cantidad)} c/u
              </p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-xs text-gray-500">{formatearPrecio(Number(detalle.subtotal))}</p>
          </div>
        </div>
      );
    }

    // Renderizar artículo manufacturado (producto normal)
    if (esArticuloManufacturado) {
      const articulo = detalle.articuloManufacturado;
      return (
        <div key={index} className="flex items-center justify-between rounded-lg bg-dark-primary p-3">
          <div className="flex items-center space-x-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-accent-cyan">
              <span className="text-sm font-bold text-dark-primary">{detalle.cantidad}</span>
            </div>
            <div>
              <p className="font-semibold text-text-dark-primary">
                {articulo?.denominacion || 'Producto'}
              </p>
              <p className="text-xs text-text-dark-secondary">
                {formatearPrecio(Number(articulo?.precioVenta || Number(detalle.subtotal) / detalle.cantidad))} c/u
              </p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-xs text-text-dark-secondary">{formatearPrecio(Number(detalle.subtotal))}</p>
          </div>
        </div>
      );
    }

    // Fallback para casos no identificados
    return (
      <div key={index} className="flex items-center justify-between rounded-lg bg-gray-100 border border-gray-200 p-3">
        <div className="flex items-center space-x-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-400">
            <span className="text-sm font-bold text-white">{detalle.cantidad}</span>
          </div>
          <div>
            <p className="font-semibold text-gray-800">Producto desconocido</p>
            <p className="text-xs text-gray-600">Tipo no identificado</p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-xs text-gray-500">{formatearPrecio(Number(detalle.subtotal))}</p>
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="flex items-center space-x-3">
          <FontAwesomeIcon icon={faSync} className="h-6 w-6 animate-spin text-accent-cyan" />
          <span className="text-xl text-text-dark-primary">Cargando vista del cajero...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto min-h-screen space-y-8 bg-dark-primary p-6">
      {/* Botón de volver al dashboard removido para enfocarse en la administración de caja */}
      {/* Header */}
      <div className="mb-8 text-center">
        <div className="mb-4 flex items-center justify-center space-x-3">
          <FontAwesomeIcon icon={faStore} className="h-8 w-8 text-accent-cyan" />
          <h1 className="font-display text-4xl font-bold text-text-dark-primary">
            Vista Cajero Extendida
          </h1>
        </div>
        <p className="mx-auto max-w-2xl text-lg text-text-dark-secondary">
          Gestiona pedidos pendientes de pago y entrega con sistema de delivery
        </p>
        <div className="mt-4">
          <EbButton onClick={cargarDatos} btnType="ghost" disabled={loading}>
            <FontAwesomeIcon icon={faSync} className={`mr-2 ${loading ? 'animate-spin' : ''}`} />
            Actualizar Lista
          </EbButton>
        </div>
      </div>
      {/* Navegación de secciones */}
      <div className="mb-8 flex justify-center">
        <div className="inline-flex rounded-lg bg-dark-surface p-1">
          <button
            onClick={() => setSeccionActiva('pendientes')}
            className={`rounded-md px-6 py-3 text-sm font-medium transition-all ${
              seccionActiva === 'pendientes'
                ? 'bg-accent-cyan text-dark-primary shadow-lg'
                : 'text-text-dark-primary hover:text-accent-cyan'
            }`}
          >
            <FontAwesomeIcon icon={faShoppingCart} className="mr-2" />
            Pendientes de Pago
          </button>
          <button
            onClick={() => setSeccionActiva('entrega')}
            className={`rounded-md px-6 py-3 text-sm font-medium transition-all ${
              seccionActiva === 'entrega'
                ? 'bg-accent-cyan text-dark-primary shadow-lg'
                : 'text-text-dark-primary hover:text-accent-cyan'
            }`}
          >
            <FontAwesomeIcon icon={faBoxOpen} className="mr-2" />
            Pendientes de Entrega
          </button>
        </div>
      </div>

      {/* Filtros y búsqueda */}
      <div className="mb-6 grid grid-cols-1 gap-4 rounded-xl bg-dark-surface p-4 shadow-card-dark md:grid-cols-4">
        <input
          placeholder="Buscar por cliente o ID"
          value={seccionActiva === 'pendientes' ? filtroPendientes.query : filtroEntrega.query}
          onChange={(e) => seccionActiva === 'pendientes'
            ? setFiltroPendientes({ ...filtroPendientes, query: e.target.value })
            : setFiltroEntrega({ ...filtroEntrega, query: e.target.value })}
          className="bg-dark-input rounded-lg border border-border-dark-subtle p-3 text-text-dark-primary focus:border-transparent focus:ring-2 focus:ring-accent-cyan"
        />
        <select
          value={seccionActiva === 'pendientes' ? filtroPendientes.tipoEnvio : filtroEntrega.tipoEnvio}
          onChange={(e) => seccionActiva === 'pendientes'
            ? setFiltroPendientes({ ...filtroPendientes, tipoEnvio: e.target.value as any })
            : setFiltroEntrega({ ...filtroEntrega, tipoEnvio: e.target.value as any })}
          className="bg-dark-input rounded-lg border border-border-dark-subtle p-3 text-text-dark-primary focus:border-transparent focus:ring-2 focus:ring-accent-cyan"
        >
          <option value="ALL">Todos los envíos</option>
          <option value="DELIVERY">Delivery</option>
          <option value="TAKE_AWAY">Retiro</option>
        </select>
        <select
          value={seccionActiva === 'pendientes' ? filtroPendientes.formaPago : filtroEntrega.formaPago}
          onChange={(e) => seccionActiva === 'pendientes'
            ? setFiltroPendientes({ ...filtroPendientes, formaPago: e.target.value as any })
            : setFiltroEntrega({ ...filtroEntrega, formaPago: e.target.value as any })}
          className="bg-dark-input rounded-lg border border-border-dark-subtle p-3 text-text-dark-primary focus:border-transparent focus:ring-2 focus:ring-accent-cyan"
        >
          <option value="ALL">Todas las formas de pago</option>
          <option value="EFECTIVO">Efectivo</option>
          <option value="MERCADO_PAGO">Mercado Pago</option>
        </select>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="date"
            value={seccionActiva === 'pendientes' ? filtroPendientes.fechaDesde : filtroEntrega.fechaDesde}
            onChange={(e) => seccionActiva === 'pendientes'
              ? setFiltroPendientes({ ...filtroPendientes, fechaDesde: e.target.value })
              : setFiltroEntrega({ ...filtroEntrega, fechaDesde: e.target.value })}
            className="bg-dark-input rounded-lg border border-border-dark-subtle p-3 text-text-dark-primary focus:border-transparent focus:ring-2 focus:ring-accent-cyan"
          />
          <input
            type="date"
            value={seccionActiva === 'pendientes' ? filtroPendientes.fechaHasta : filtroEntrega.fechaHasta}
            onChange={(e) => seccionActiva === 'pendientes'
              ? setFiltroPendientes({ ...filtroPendientes, fechaHasta: e.target.value })
              : setFiltroEntrega({ ...filtroEntrega, fechaHasta: e.target.value })}
            className="bg-dark-input rounded-lg border border-border-dark-subtle p-3 text-text-dark-primary focus:border-transparent focus:ring-2 focus:ring-accent-cyan"
          />
        </div>
      </div>
      {/* Stats Cards */}
      <div className="mb-8 grid grid-cols-1 gap-6 md:grid-cols-3">
        <EbCard
          titulo="Pendientes de Pago"
          descripcion="Esperando confirmación"
          precio={pedidosPendientes.length.toString()}
          className="text-center"
          accion={
            <div className="w-full text-center">
              <FontAwesomeIcon
                icon={faShoppingCart}
                className="mx-auto h-12 w-12 text-accent-cyan"
              />
            </div>
          }
        />

        <EbCard
          titulo="Pendientes de Entrega"
          descripcion="Listos para entregar"
          precio={pedidosPendienteEntrega.length.toString()}
          className="text-center"
          accion={
            <div className="w-full text-center">
              <FontAwesomeIcon icon={faBoxOpen} className="mx-auto h-12 w-12 text-accent-magenta" />
            </div>
          }
        />

        <EbCard
          titulo="Deliveries Disponibles"
          descripcion="Repartidores libres"
          precio={deliveriesDisponibles.length.toString()}
          className="text-center"
          accion={
            <div className="w-full text-center">
              <FontAwesomeIcon icon={faMotorcycle} className="mx-auto h-12 w-12 text-accent-cyan" />
            </div>
          }
        />
      </div>
      {/* Contenido de las secciones */}
      {seccionActiva === 'pendientes' ? (
        // Sección de pedidos pendientes de pago
        <div className="space-y-6">
          <h2 className="mb-4 font-display text-2xl font-bold text-text-dark-primary">
            Pedidos Pendientes de Pago
          </h2>

          {aplicaFiltros(pedidosPendientes, filtroPendientes).length === 0 ? (
            <EbCard
              titulo="No hay pedidos pendientes"
              descripcion="Todos los pedidos han sido procesados o no hay nuevos pedidos."
              className="py-12 text-center"
              accion={
                <div className="w-full text-center">
                  <FontAwesomeIcon
                    icon={faCheckCircle}
                    className="mx-auto mb-4 h-16 w-16 text-gray-400"
                  />
                </div>
              }
            />
          ) : (
            pagina(aplicaFiltros(pedidosPendientes, filtroPendientes), pagePend, pageSizePend).map((pedido) => (
              <div
                key={pedido.id}
                className="rounded-xl border-l-4 border-l-accent-magenta bg-dark-surface p-6 shadow-card-dark"
              >
                {/* Header del Pedido */}
                <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h3 className="mb-2 font-display text-2xl font-bold text-text-dark-primary">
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
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="mb-2 text-2xl font-bold text-accent-cyan">
                      {formatearPrecio(Number(pedido.total))}
                    </div>
                    <span className="rounded-full bg-yellow-100 px-3 py-1 text-xs font-semibold text-yellow-800">
                      Pendiente Pago
                    </span>
                  </div>
                </div>

                {/* Detalles del Pedido */}
                {pedido.detalles && pedido.detalles.length > 0 && (
                  <div className="mb-4">
                    <h4 className="mb-3 flex items-center font-semibold text-text-dark-primary">
                      <FontAwesomeIcon icon={faUtensils} className="mr-2 text-accent-cyan" />
                      Productos del Pedido
                    </h4>
                    <div className="space-y-2">
                      {pedido.detalles.map((detalle, index) => renderDetalleProducto(detalle, index))}
                    </div>
                  </div>
                )}

                {/* Acciones */}
                <div className="flex flex-wrap gap-3">
                  <EbButton
                    onClick={() => validarConfirmacion(pedido.id)}
                    btnType="ghost"
                    disabled={validandoPedido === pedido.id}
                  >
                    <FontAwesomeIcon
                      icon={validandoPedido === pedido.id ? faSync : faExclamationTriangle}
                      className={`mr-2 ${validandoPedido === pedido.id ? 'animate-spin' : ''}`}
                    />
                    {validandoPedido === pedido.id ? 'Validando...' : 'Validar Stock'}
                  </EbButton>

                  <EbButton
                    onClick={() => confirmarPedido(pedido.id)}
                    btnType="primary"
                    disabled={confirmandoPedido === pedido.id || confirmandoPedido !== null}
                  >
                    <FontAwesomeIcon
                      icon={confirmandoPedido === pedido.id ? faSync : faCheckCircle}
                      className={`mr-2 ${confirmandoPedido === pedido.id ? 'animate-spin' : ''}`}
                    />
                    {confirmandoPedido === pedido.id ? 'Confirmando...' : 'Confirmar Pedido'}
                  </EbButton>
                </div>
              </div>
            ))
          )}
          {/* Paginación pendientes */}
          {aplicaFiltros(pedidosPendientes, filtroPendientes).length > 0 && (
            <div className="mt-4 flex items-center justify-between">
              <div className="text-sm text-text-dark-secondary">
                Página {pagePend} de {Math.max(1, Math.ceil(aplicaFiltros(pedidosPendientes, filtroPendientes).length / pageSizePend))}
              </div>
              <div className="flex items-center gap-2">
                <button
                  className="rounded-md bg-dark-surface px-3 py-1 text-sm text-text-dark-primary hover:text-accent-cyan disabled:opacity-50"
                  onClick={() => setPagePend(Math.max(1, pagePend - 1))}
                  disabled={pagePend === 1}
                >
                  Anterior
                </button>
                {/* Números de página */}
                <div className="flex items-center gap-1">
                  {Array.from({ length: Math.max(1, Math.ceil(aplicaFiltros(pedidosPendientes, filtroPendientes).length / pageSizePend)) }).map((_, idx) => {
                    const num = idx + 1;
                    const isActive = pagePend === num;
                    return (
                      <button
                        key={`pg-pend-${num}`}
                        onClick={() => setPagePend(num)}
                        className={`min-w-[2rem] rounded-md px-2 py-1 text-xs border border-border-dark-subtle transition-colors ${isActive ? 'bg-accent-cyan text-dark-primary' : 'bg-dark-input text-text-dark-primary hover:text-accent-cyan'}`}
                      >
                        {num}
                      </button>
                    );
                  })}
                </div>
                <select
                  value={pageSizePend}
                  onChange={(e) => { setPageSizePend(Number(e.target.value)); setPagePend(1); }}
                  className="bg-dark-input rounded-md border border-border-dark-subtle p-2 text-text-dark-primary"
                >
                  <option value={5}>5</option>
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                </select>
                <button
                  className="rounded-md bg-dark-surface px-3 py-1 text-sm text-text-dark-primary hover:text-accent-cyan disabled:opacity-50"
                  onClick={() => setPagePend(Math.min(Math.ceil(aplicaFiltros(pedidosPendientes, filtroPendientes).length / pageSizePend), pagePend + 1))}
                  disabled={pagePend >= Math.ceil(aplicaFiltros(pedidosPendientes, filtroPendientes).length / pageSizePend)}
                >
                  Siguiente
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        // Sección de pedidos pendientes de entrega
        <div className="space-y-6">
          <h2 className="mb-4 font-display text-2xl font-bold text-text-dark-primary">
            Pedidos Pendientes de Entrega
          </h2>

          {aplicaFiltros(pedidosPendienteEntrega, filtroEntrega).length === 0 ? (
            <EbCard
              titulo="No hay pedidos pendientes de entrega"
              descripcion="Todos los pedidos han sido entregados o no hay pedidos listos para entrega."
              className="py-12 text-center"
              accion={
                <div className="w-full text-center">
                  <FontAwesomeIcon
                    icon={faCheckCircle}
                    className="mx-auto mb-4 h-16 w-16 text-gray-400"
                  />
                </div>
              }
            />
          ) : (
            pagina(aplicaFiltros(pedidosPendienteEntrega, filtroEntrega), pageEnt, pageSizeEnt).map((pedido) => (
              <div
                key={pedido.id}
                className="rounded-xl border-l-4 border-l-accent-cyan bg-dark-surface p-6 shadow-card-dark"
              >
                {/* Header del Pedido */}
                <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h3 className="mb-2 font-display text-2xl font-bold text-text-dark-primary">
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
                        <FontAwesomeIcon
                          icon={pedido.tipoEnvio === 'DELIVERY' ? faTruck : faStore}
                          className="mr-2"
                        />
                        {pedido.tipoEnvio === 'DELIVERY' ? 'Delivery' : 'Retiro en Local'}
                      </span>
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="mb-2 text-2xl font-bold text-accent-cyan">
                      {formatearPrecio(Number(pedido.total))}
                    </div>
                    <span className="rounded-full bg-purple-100 px-3 py-1 text-xs font-semibold text-purple-800">
                      Listo para Entrega
                    </span>
                  </div>
                </div>

                {/* Dirección para delivery */}
                {pedido.tipoEnvio === 'DELIVERY' && pedido.domicilioEntrega && (
                  <div className="bg-dark-input mb-4 rounded-lg p-4">
                    <h4 className="mb-2 font-semibold text-text-dark-primary">
                      <FontAwesomeIcon icon={faMapMarkerAlt} className="mr-2 text-accent-cyan" />
                      Dirección de Entrega
                    </h4>
                    <p className="text-text-dark-secondary">
                      {pedido.domicilioEntrega.calle} {pedido.domicilioEntrega.numero}
                      {pedido.domicilioEntrega.pisoDpto &&
                        `, Piso ${pedido.domicilioEntrega.pisoDpto}`}
                      {pedido.domicilioEntrega.numeroDpto &&
                        `, Depto ${pedido.domicilioEntrega.numeroDpto}`}
                      <br />
                      {pedido.domicilioEntrega.localidad} - CP:{' '}
                      {pedido.domicilioEntrega.codigoPostal}
                    </p>
                  </div>
                )}

                {/* Detalles del Pedido */}
                {pedido.detalles && pedido.detalles.length > 0 && (
                  <div className="mb-4">
                    <h4 className="mb-3 flex items-center font-semibold text-text-dark-primary">
                      <FontAwesomeIcon icon={faUtensils} className="mr-2 text-accent-cyan" />
                      Productos del Pedido
                    </h4>
                    <div className="space-y-2">
                      {pedido.detalles.map((detalle, index) => renderDetalleProducto(detalle, index))}
                    </div>
                  </div>
                )}

                {/* Acciones */}
                <div className="flex flex-wrap gap-3">
                  {pedido.tipoEnvio === 'TAKE_AWAY' ? (
                    <EbButton
                      onClick={() => entregarPedidoLocal(pedido.id)}
                      btnType="primary"
                      disabled={entregandoPedido === pedido.id}
                    >
                      <FontAwesomeIcon
                        icon={entregandoPedido === pedido.id ? faSync : faHandHoldingUsd}
                        className={`mr-2 ${entregandoPedido === pedido.id ? 'animate-spin' : ''}`}
                      />
                      {entregandoPedido === pedido.id ? 'Entregando...' : 'Entregar en Local'}
                    </EbButton>
                  ) : (
                    <EbButton
                      onClick={() => abrirModalAsignarDelivery(pedido.id)}
                      btnType="primary"
                      disabled={asignandoDelivery === pedido.id}
                    >
                      <FontAwesomeIcon
                        icon={asignandoDelivery === pedido.id ? faSync : faMotorcycle}
                        className={`mr-2 ${asignandoDelivery === pedido.id ? 'animate-spin' : ''}`}
                      />
                      {asignandoDelivery === pedido.id ? 'Asignando...' : 'Asignar Delivery'}
                    </EbButton>
                  )}
                </div>
              </div>
            ))
          )}
          {/* Paginación entrega */}
          {aplicaFiltros(pedidosPendienteEntrega, filtroEntrega).length > 0 && (
            <div className="mt-4 flex items-center justify-between">
              <div className="text-sm text-text-dark-secondary">
                Página {pageEnt} de {Math.max(1, Math.ceil(aplicaFiltros(pedidosPendienteEntrega, filtroEntrega).length / pageSizeEnt))}
              </div>
              <div className="flex items-center gap-2">
                <button
                  className="rounded-md bg-dark-surface px-3 py-1 text-sm text-text-dark-primary hover:text-accent-cyan disabled:opacity-50"
                  onClick={() => setPageEnt(Math.max(1, pageEnt - 1))}
                  disabled={pageEnt === 1}
                >
                  Anterior
                </button>
                {/* Números de página */}
                <div className="flex items-center gap-1">
                  {Array.from({ length: Math.max(1, Math.ceil(aplicaFiltros(pedidosPendienteEntrega, filtroEntrega).length / pageSizeEnt)) }).map((_, idx) => {
                    const num = idx + 1;
                    const isActive = pageEnt === num;
                    return (
                      <button
                        key={`pg-ent-${num}`}
                        onClick={() => setPageEnt(num)}
                        className={`min-w-[2rem] rounded-md px-2 py-1 text-xs border border-border-dark-subtle transition-colors ${isActive ? 'bg-accent-cyan text-dark-primary' : 'bg-dark-input text-text-dark-primary hover:text-accent-cyan'}`}
                      >
                        {num}
                      </button>
                    );
                  })}
                </div>
                <select
                  value={pageSizeEnt}
                  onChange={(e) => { setPageSizeEnt(Number(e.target.value)); setPageEnt(1); }}
                  className="bg-dark-input rounded-md border border-border-dark-subtle p-2 text-text-dark-primary"
                >
                  <option value={5}>5</option>
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                </select>
                <button
                  className="rounded-md bg-dark-surface px-3 py-1 text-sm text-text-dark-primary hover:text-accent-cyan disabled:opacity-50"
                  onClick={() => setPageEnt(Math.min(Math.ceil(aplicaFiltros(pedidosPendienteEntrega, filtroEntrega).length / pageSizeEnt), pageEnt + 1))}
                  disabled={pageEnt >= Math.ceil(aplicaFiltros(pedidosPendienteEntrega, filtroEntrega).length / pageSizeEnt)}
                >
                  Siguiente
                </button>
              </div>
            </div>
          )}
        </div>
      )}{' '}
      {/* Modal para asignar delivery */}
      {modalAsignarDelivery.show && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-dark-primary/80 p-4 backdrop-blur-md transition-opacity">
          <div className="relative flex w-full max-w-lg transform flex-col gap-6 overflow-hidden rounded-xl bg-dark-surface p-6 text-left shadow-card-dark transition-all sm:p-8">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-semibold text-text-dark-primary">Asignar Delivery</h3>
              <button
                onClick={cerrarModalAsignarDelivery}
                className="text-text-dark-secondary hover:text-text-dark-primary"
              >
                <FontAwesomeIcon icon={faTimes} />
              </button>
            </div>

            <p className="text-text-dark-secondary">
              Selecciona un delivery disponible para este pedido:
            </p>

            <div className="mt-4">
              <label className="mb-2 block text-sm font-medium text-text-dark-primary">
                Delivery Disponible:
              </label>
              <select
                className="bg-dark-input w-full rounded-lg border border-border-dark-subtle p-3 text-text-dark-primary focus:border-transparent focus:ring-2 focus:ring-accent-cyan"
                value={modalAsignarDelivery.deliverySeleccionado}
                onChange={(e) =>
                  setModalAsignarDelivery((prev) => ({
                    ...prev,
                    deliverySeleccionado: e.target.value,
                  }))
                }
              >
                <option value="">Seleccionar delivery...</option>
                {deliveriesDisponibles.map((delivery) => (
                  <option key={delivery.id} value={delivery.id}>
                    {delivery.nombre} {delivery.apellido} - {delivery.vehiculo || 'Sin vehículo'} (
                    {delivery.telefono})
                  </option>
                ))}
              </select>

              {deliveriesDisponibles.length === 0 && (
                <p className="mt-2 text-sm text-accent-magenta">
                  No hay deliveries disponibles en este momento.
                </p>
              )}
            </div>

            <div className="flex gap-3 pt-4">
              <EbButton onClick={cerrarModalAsignarDelivery} btnType="ghost">
                Cancelar
              </EbButton>
              <EbButton
                onClick={asignarYEntregarDelivery}
                btnType="primary"
                disabled={
                  !modalAsignarDelivery.deliverySeleccionado ||
                  asignandoDelivery === modalAsignarDelivery.pedidoId
                }
              >
                {asignandoDelivery === modalAsignarDelivery.pedidoId ? 'Asignando...' : 'Asignar'}
              </EbButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CajeroExtendidoView;
