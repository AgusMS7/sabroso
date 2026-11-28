import React from 'react';
import { PedidoCompleto } from '../../API/Types/pedido.types';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faUtensils,
  faClock,
  faUser,
  faCheck,
  faSync,
  faTag,
  faGift,
  faMapMarkerAlt,
  faTruck,
  faStore,
} from '@fortawesome/free-solid-svg-icons';
import { ConfirmationModal } from '../Modal/ConfirmationModal';

interface PedidoCardProps {
  pedido: PedidoCompleto;
  onMarcarListo?: (id: string) => void;
  completandoPedido?: string | null;
  showActions?: boolean;
  variant?: 'cocina' | 'cajero' | 'delivery';
}

export const PedidoCard: React.FC<PedidoCardProps> = ({
  pedido,
  onMarcarListo,
  completandoPedido,
  showActions = true,
  variant = 'cocina',
}) => {
  const formatearFecha = (fecha: string) => {
    return new Date(fecha).toLocaleString('es-AR', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatearPrecio = (precio: number | string) => {
    return new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency: 'ARS',
    }).format(Number(precio));
  };

  const getEstadoColor = () => {
    switch (pedido.estado) {
      case 'PREPARACION':
        return 'border-l-orange-500';
      case 'PENDIENTE_ENTREGA':
        return 'border-l-blue-500';
      case 'EN_CAMINO':
        return 'border-l-purple-500';
      case 'COMPLETADO':
        return 'border-l-green-500';
      default:
        return 'border-l-gray-500';
    }
  };

  const getEstadoBadge = () => {
    const estados = {
      PREPARACION: { text: 'En Preparación', class: 'bg-orange-100 text-orange-800' },
      PENDIENTE_ENTREGA: { text: 'Pendiente Entrega', class: 'bg-blue-100 text-blue-800' },
      EN_CAMINO: { text: 'En Camino', class: 'bg-purple-100 text-purple-800' },
      COMPLETADO: { text: 'Completado', class: 'bg-green-100 text-green-800' },
      PAGADO: { text: 'Pagado', class: 'bg-cyan-100 text-cyan-800' },
      PENDIENTE_PAGO: { text: 'Pendiente Pago', class: 'bg-yellow-100 text-yellow-800' },
    };

    const estado = estados[pedido.estado as keyof typeof estados] || {
      text: pedido.estado,
      class: 'bg-gray-100 text-gray-800',
    };

    return (
      <span className={`rounded-full px-2 py-1 text-xs font-semibold ${estado.class}`}>
        {estado.text}
      </span>
    );
  };

  const renderProductoItem = (detalle: any, index: number) => {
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
                Promoción • {formatearPrecio(promocion?.precioPromocional || detalle.subtotal / detalle.cantidad)}
              </p>
            </div>
          </div>
          <div className="text-right">
            <span className="text-sm font-semibold text-red-600">Cantidad: {detalle.cantidad}</span>
            <p className="text-xs text-gray-500">Subtotal: {formatearPrecio(Number(detalle.subtotal))}</p>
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
                Insumo • {formatearPrecio(insumo?.precioVenta || insumo?.precioCompra || detalle.subtotal / detalle.cantidad)} c/u
              </p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-xs text-gray-500">Subtotal: {formatearPrecio(Number(detalle.subtotal))}</p>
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
                {formatearPrecio(Number(articulo?.precioVenta || detalle.subtotal / detalle.cantidad))} c/u
              </p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-xs text-text-dark-secondary">Subtotal: {formatearPrecio(Number(detalle.subtotal))}</p>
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
          <p className="text-xs text-gray-500">Subtotal: {formatearPrecio(Number(detalle.subtotal))}</p>
        </div>
      </div>
    );
  };

  const getActionButton = () => {
    if (!onMarcarListo || !showActions) return null;

    const isLoading = completandoPedido === pedido.id;

    switch (variant) {
      case 'cocina':
        return (
          <ConfirmationModal
            triggerButtonContent={
              isLoading ? (
                <>
                  <FontAwesomeIcon icon={faSync} className="mr-2 animate-spin" />
                  Enviando a Entrega...
                </>
              ) : (
                <>
                  <FontAwesomeIcon icon={faCheck} className="mr-2" />
                  Listo para Entrega
                </>
              )
            }
            triggerButtonClassName="bg-green-500 hover:bg-green-600 text-white font-semibold py-3 px-6 rounded-lg shadow-md hover:shadow-lg transition-all duration-300 ease-in-out disabled:opacity-50"
            callback={() => onMarcarListo(pedido.id)}
            contentText="Enviar Pedido a Entrega"
            confirmationText="Sí, Está Listo"
            alertText="Pedido enviado a entrega exitosamente"
            aditionalInfo={
              <div className="space-y-2">
                <p>
                  <strong>Pedido:</strong> #{pedido.id.slice(-8).toUpperCase()}
                </p>
                <p>
                  <strong>Cliente:</strong> {pedido.cliente.nombre} {pedido.cliente.apellido}
                </p>
                <p>El pedido se enviará al área de entrega para procesamiento</p>
              </div>
            }
          />
        );

      case 'delivery':
        return (
          <ConfirmationModal
            triggerButtonContent={
              isLoading ? (
                <>
                  <FontAwesomeIcon icon={faSync} className="mr-2 animate-spin" />
                  Entregando...
                </>
              ) : (
                <>
                  <FontAwesomeIcon icon={faCheck} className="mr-2" />
                  Marcar Entregado
                </>
              )
            }
            triggerButtonClassName="bg-purple-500 hover:bg-purple-600 text-white font-semibold py-3 px-6 rounded-lg shadow-md hover:shadow-lg transition-all duration-300 ease-in-out disabled:opacity-50"
            callback={() => onMarcarListo(pedido.id)}
            contentText="Marcar Pedido como Entregado"
            confirmationText="Sí, Entregado"
            alertText="Pedido marcado como entregado exitosamente"
            aditionalInfo={
              <div className="space-y-2">
                <p>
                  <strong>Pedido:</strong> #{pedido.id.slice(-8).toUpperCase()}
                </p>
                <p>
                  <strong>Cliente:</strong> {pedido.cliente.nombre} {pedido.cliente.apellido}
                </p>
                <p>El pedido se marcará como completado</p>
              </div>
            }
          />
        );

      case 'cajero':
        return (
          <ConfirmationModal
            triggerButtonContent={
              isLoading ? (
                <>
                  <FontAwesomeIcon icon={faSync} className="mr-2 animate-spin" />
                  Confirmando...
                </>
              ) : (
                <>
                  <FontAwesomeIcon icon={faCheck} className="mr-2" />
                  Confirmar Pedido
                </>
              )
            }
            triggerButtonClassName="bg-blue-500 hover:bg-blue-600 text-white font-semibold py-3 px-6 rounded-lg shadow-md hover:shadow-lg transition-all duration-300 ease-in-out disabled:opacity-50"
            callback={() => onMarcarListo(pedido.id)}
            contentText="Confirmar Pedido"
            confirmationText="Sí, Confirmar"
            alertText="Pedido confirmado exitosamente"
            aditionalInfo={
              <div className="space-y-2">
                <p>
                  <strong>Pedido:</strong> #{pedido.id.slice(-8).toUpperCase()}
                </p>
                <p>
                  <strong>Cliente:</strong> {pedido.cliente.nombre} {pedido.cliente.apellido}
                </p>
                <p>El pedido pasará a preparación y se descontará el stock</p>
              </div>
            }
          />
        );

      default:
        return null;
    }
  };

  return (
    <div
      className={`rounded-xl bg-dark-surface ${getEstadoColor()} border-l-4 p-6 shadow-card-dark`}
    >
      {/* Header del Pedido */}
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="font-display text-xl font-bold text-text-dark-primary">
            #{pedido.id.slice(-8).toUpperCase()}
          </h3>
          <div className="flex items-center gap-4 text-sm text-text-dark-secondary">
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
          <div className="mb-1 text-lg font-bold text-accent-cyan">
            {formatearPrecio(pedido.total)}
          </div>
          {getEstadoBadge()}
        </div>
      </div>

      {/* Productos y Promociones */}
      <div className="mb-4">
        <h4 className="mb-3 flex items-center font-semibold text-text-dark-primary">
          <FontAwesomeIcon icon={faUtensils} className="mr-2 text-accent-cyan" />
          {variant === 'cocina' ? 'Productos a Preparar' : 'Productos del Pedido'}
        </h4>
        <div className="space-y-2">
          {(pedido.detalles || []).map((detalle, index) => renderProductoItem(detalle, index))}
        </div>
      </div>

      {/* Información adicional */}
      <div className="mb-4 rounded-lg bg-dark-primary p-3">
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <span className="text-text-dark-secondary">Tipo:</span>
            <span className="ml-2 flex items-center gap-1 font-semibold text-text-dark-primary">
              <FontAwesomeIcon
                icon={pedido.tipoEnvio === 'TAKE_AWAY' ? faStore : faTruck}
                className="text-xs"
              />
              {pedido.tipoEnvio === 'TAKE_AWAY' ? 'Retiro' : 'Delivery'}
            </span>
          </div>
          <div>
            <span className="text-text-dark-secondary">Pago:</span>
            <span className="ml-2 font-semibold text-text-dark-primary">
              {pedido.formaPago || 'No especificado'}
            </span>
          </div>
          {pedido.tipoEnvio === 'DELIVERY' && pedido.domicilioEntrega && (
            <div className="col-span-2">
              <span className="text-text-dark-secondary">Dirección:</span>
              <span className="ml-2 flex items-center gap-1 font-semibold text-text-dark-primary">
                <FontAwesomeIcon icon={faMapMarkerAlt} className="text-xs text-accent-cyan" />
                {pedido.domicilioEntrega.calle} {pedido.domicilioEntrega.numero},{' '}
                {pedido.domicilioEntrega.localidad}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Botón de acción */}
      <div className="flex justify-end">{getActionButton()}</div>
    </div>
  );
};
