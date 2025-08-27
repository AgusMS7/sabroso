import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { facturaService } from '../../../services/FacturaService';
import { FacturaDto, EstadoFactura } from '../../../services/FacturaService';
import { AxiosError } from 'axios';
import { Button } from '../../Botones/Button';
import { MoonLoader } from 'react-spinners';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faArrowLeft,
  faFilePdf,
  faPrint,
  faCalendarAlt,
  faUserTie,
  faBuilding,
  faMapMarkerAlt,
  faHashtag,
  faCreditCard,
  faBarcode,
  faExclamationCircle,
  faCheckCircle,
  faBan,
  faReceipt,
  faShoppingBag,
  faKey,
  faPhone,
  faEnvelope,
  faClock,
  faTruck,
  faStore,
  faInfo,
  faList,
  faMoneyBillWave,
  faFileInvoice
} from '@fortawesome/free-solid-svg-icons';
import { formatearSoloFecha } from '../../../Utils/DateUtils';
import { notify, ToastAlert } from '../../Toast/ToastAlert';

// Funciones auxiliares para estilos
const getEstadoFacturaClassDetail = (estado: EstadoFactura) => {
  switch (estado) {
    case EstadoFactura.PAGADA: return 'bg-green-100 text-green-700 border-green-300';
    case EstadoFactura.PENDIENTE: return 'bg-yellow-100 text-yellow-700 border-yellow-300';
    case EstadoFactura.ANULADA: return 'bg-red-100 text-red-700 border-red-300';
    default: return 'bg-gray-100 text-gray-700 border-gray-300';
  }
};

const getEstadoFacturaIconDetail = (estado: EstadoFactura) => {
  switch (estado) {
    case EstadoFactura.PAGADA: return faCheckCircle;
    case EstadoFactura.PENDIENTE: return faExclamationCircle;
    case EstadoFactura.ANULADA: return faBan;
    default: return faReceipt;
  }
};

const getEstadoPedidoClass = (estado: string) => {
  switch (estado.toUpperCase()) {
    case 'PENDIENTE_PAGO': return 'bg-yellow-100 text-yellow-700 border-yellow-300';
    case 'PAGADO': return 'bg-blue-100 text-blue-700 border-blue-300';
    case 'PREPARACION': return 'bg-orange-100 text-orange-700 border-orange-300';
    case 'PENDIENTE_ENTREGA': return 'bg-purple-100 text-purple-700 border-purple-300';
    case 'EN_CAMINO': return 'bg-indigo-100 text-indigo-700 border-indigo-300';
    case 'COMPLETADO': 
    case 'ENTREGADO': return 'bg-green-100 text-green-700 border-green-300';
    case 'CANCELADO': return 'bg-red-100 text-red-700 border-red-300';
    default: return 'bg-gray-100 text-gray-700 border-gray-300';
  }
};

export const FacturaDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [factura, setFactura] = useState<FacturaDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (id) {
      const fetchFacturaDetalle = async () => {
        setIsLoading(true);
        setError(null);
        try {
          console.log('🔍 Cargando factura con ID:', id);
          const data = await facturaService.getFacturaById(id);
          console.log('✅ Factura cargada:', data);
          setFactura(data);
        } catch (err) {
          const axiosError = err as AxiosError<any>;
          let errorMsg = 'Error al cargar el detalle de la factura.';
          if (axiosError.response && axiosError.response.data && typeof axiosError.response.data === 'object' && 'message' in axiosError.response.data) {
            errorMsg = axiosError.response.data.message;
          } else if (axiosError.message) {
            errorMsg = axiosError.message;
          }
          setError(errorMsg);
          notify(errorMsg, 'error');
        } finally {
          setIsLoading(false);
        }
      };
      fetchFacturaDetalle();
    } else {
      setError('No se proporcionó un ID de factura.');
      setIsLoading(false);
      notify('ID de factura no válido', 'error');
    }
  }, [id]);

  const handleDownloadPdf = async () => {
    if (!factura) return;
    try {
      const blob = await facturaService.downloadFacturaPdf(factura.id);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `factura_${factura.nroFactura || factura.id}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      notify('PDF de factura descargado con éxito', 'success');
    } catch (err: any) {
      console.error('Error descargando PDF:', err);
      if (err.response?.status === 501) {
        notify('La generación de PDF no está implementada aún', 'warning');
      } else {
        notify('Error al descargar el PDF de la factura', 'error');
      }
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency: 'ARS'
    }).format(amount);
  };

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString('es-AR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-dark-primary">
        <MoonLoader size={50} color="#00E0FF" />
        <p className="mt-4 text-text-dark-secondary">Cargando detalle de la factura...</p>
      </div>
    );
  }

  if (error || !factura) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-dark-primary text-center p-4">
        <FontAwesomeIcon icon={faExclamationCircle} className="text-5xl text-accent-red mb-4" />
        <h2 className="text-xl font-semibold text-text-dark-primary mb-2">Error al Cargar Factura</h2>
        <p className="text-text-dark-secondary mb-6">{error || 'No se pudo encontrar la factura solicitada.'}</p>
        <Button 
          type="button"
          content={<><FontAwesomeIcon icon={faArrowLeft} className="mr-2" /> Volver a Facturas</>}
          callback={() => navigate('/employee/ABM/Facturas')} 
          className="bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover"
        />
      </div>
    );
  }

  const InfoItem: React.FC<{
    icon: any, 
    label: string, 
    value?: string | number | null, 
    children?: React.ReactNode, 
    valueClass?: string
  }> = ({icon, label, value, children, valueClass}) => (
    <div className="flex items-start py-3">
      <FontAwesomeIcon icon={icon} className="text-accent-cyan mr-3 mt-1 w-5 text-center flex-shrink-0" />
      <div className="flex-1">
        <span className="text-sm text-text-dark-secondary font-medium">{label}:</span>
        {value !== undefined && (
          <p className={`font-semibold text-text-dark-primary mt-1 ${valueClass || ''}`}>
            {value}
          </p>
        )}
        {children}
      </div>
    </div>
  );

  const SectionCard: React.FC<{
    title: string,
    icon: any,
    children: React.ReactNode,
    className?: string
  }> = ({title, icon, children, className = ''}) => (
    <div className={`bg-dark-surface rounded-lg border border-border-dark-subtle p-6 ${className}`}>
      <h3 className="text-lg font-semibold text-text-dark-primary mb-4 flex items-center">
        <FontAwesomeIcon icon={icon} className="text-accent-cyan mr-3" />
        {title}
      </h3>
      {children}
    </div>
  );

  // Obtener información del cliente y pedido
  const cliente = factura.pedido?.cliente || factura.cliente;
  const pedido = factura.pedido;

  return (
    <div className="bg-dark-primary min-h-screen p-4 md:p-8 font-body text-text-dark-primary">
      <div className="max-w-7xl mx-auto">
        
        {/* Encabezado */}
        <div className="bg-dark-surface rounded-lg border border-border-dark-subtle p-6 mb-6">
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
            <div className="flex-1">
              <Button
                type="button"
                callback={() => navigate('/employee/ABM/Facturas')}
                content={<><FontAwesomeIcon icon={faArrowLeft} className="mr-2" /> Volver a Lista</>}
                className="mb-4 bg-dark-hover text-text-dark-secondary hover:bg-dark-hover-strong px-4 py-2 rounded-lg text-sm shadow"
              />
              <h1 className="text-3xl font-bold font-display text-accent-cyan flex items-center">
                <FontAwesomeIcon icon={faFileInvoice} className="mr-3" />
                Factura {factura.nroFactura || `#${factura.id.substring(0,8).toUpperCase()}`}
              </h1>
              <p className="text-text-dark-secondary mt-2">
                Creada el {formatDateTime(factura.createdAt)}
              </p>
            </div>
            
            <div className="flex gap-3">
              {/* Estado de la Factura */}
              <div className={`px-4 py-2 rounded-lg border-l-4 text-sm font-medium ${getEstadoFacturaClassDetail(factura.estado)}`}>
                <FontAwesomeIcon icon={getEstadoFacturaIconDetail(factura.estado)} className="mr-2"/>
                {factura.estado.replace('_', ' ')}
              </div>
              
              <Button 
                type="button"
                content={<><FontAwesomeIcon icon={faPrint} className="mr-2" /> Descargar PDF</>}
                callback={handleDownloadPdf} 
                className="bg-accent-blue text-dark-primary hover:bg-accent-blue-hover px-4 py-2 rounded-lg text-sm shadow"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
          
          {/* Información de la Factura */}
          <SectionCard title="Información de la Factura" icon={faReceipt}>
            <div className="space-y-1">
              <InfoItem 
                icon={faHashtag} 
                label="Número de Factura" 
                value={factura.nroFactura || 'Generado automáticamente'} 
              />
              <InfoItem 
                icon={faCalendarAlt} 
                label="Fecha de Emisión" 
                value={formatearSoloFecha(factura.fechaFacturacion)} 
              />
              <InfoItem 
                icon={faCreditCard} 
                label="Forma de Pago" 
                value={factura.formaPago.replace('_', ' ')} 
              />
              <InfoItem 
                icon={faMoneyBillWave} 
                label="Total Facturado" 
                value={formatCurrency(factura.totalVenta)}
                valueClass="text-xl text-accent-cyan"
              />
              
              {/* Información de MercadoPago si existe */}
              {factura.mpPaymentId && (
                <>
                  <InfoItem icon={faBarcode} label="ID Pago MercadoPago" value={factura.mpPaymentId} />
                  <InfoItem icon={faKey} label="ID Preferencia MP" value={factura.mpPreferenceId} />
                  <InfoItem icon={faInfo} label="Tipo de Pago MP" value={factura.mpPaymentType} />
                </>
              )}
            </div>
          </SectionCard>

          {/* Información de la Sucursal */}
          <SectionCard title="Información de la Sucursal" icon={faBuilding}>
            {pedido?.sucursal ? (
              <div className="space-y-1">
                <InfoItem
                  icon={faStore}
                  label="Sucursal"
                  value={pedido.sucursal.nombre}
                />
                <InfoItem
                  icon={faClock}
                  label="Horario de Atención"
                  value={`${pedido.sucursal.horarioApertura} - ${pedido.sucursal.horarioCierre}`}
                />
                {pedido.sucursal.domicilio && (
                  <InfoItem icon={faMapMarkerAlt} label="Dirección de la Sucursal">
                    <p className="font-semibold text-text-dark-primary mt-1">
                      {pedido.sucursal.domicilio.calle} {pedido.sucursal.domicilio.numero}
                    </p>
                    <p className="text-text-dark-secondary text-sm">
                      {pedido.sucursal.domicilio.localidad}
                      {pedido.sucursal.domicilio.codigoPostal && ` (CP: ${pedido.sucursal.domicilio.codigoPostal})`}
                    </p>
                  </InfoItem>
                )}
                {pedido.sucursal.empresa && (
                  <InfoItem
                    icon={faBuilding}
                    label="Empresa"
                    value={pedido.sucursal.empresa.nombre}
                  />
                )}
              </div>
            ) : (
              <p className="text-text-dark-secondary">No hay información de sucursal disponible</p>
            )}
          </SectionCard>

          {/* Información del Cliente */}
          <SectionCard title="Información del Cliente" icon={faUserTie}>
            {cliente ? (
              <div className="space-y-1">
                <InfoItem
                  icon={faUserTie}
                  label="Nombre Completo" 
                  value={`${cliente.nombre} ${cliente.apellido || ''}`.trim()} 
                />
                {cliente.email && (
                  <InfoItem icon={faEnvelope} label="Email" value={cliente.email} />
                )}
                {cliente.telefono && (
                  <InfoItem icon={faPhone} label="Teléfono" value={cliente.telefono} />
                )}
                <InfoItem icon={faHashtag} label="ID Cliente" value={cliente.id.substring(0,8).toUpperCase()} />
              </div>
            ) : (
              <p className="text-text-dark-secondary italic">Información del cliente no disponible</p>
            )}
          </SectionCard>

        </div>

        {/* Información del Pedido */}
        {pedido && (
          <div className="mt-6">
            <SectionCard title="Información del Pedido Asociado" icon={faShoppingBag}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-1">
                
                <InfoItem icon={faHashtag} label="ID del Pedido">
                  <Link 
                    to={`/employee/ABM/Pedidos/${pedido.id}`} 
                    className="font-semibold text-accent-cyan hover:underline"
                  >
                    #{pedido.id.substring(0,8).toUpperCase()}
                  </Link>
                </InfoItem>
                
                <InfoItem 
                  icon={faCalendarAlt} 
                  label="Fecha del Pedido" 
                  value={formatDateTime(pedido.fechaPedido)} 
                />
                
                <div className="flex items-start py-3">
                  <FontAwesomeIcon icon={faInfo} className="text-accent-cyan mr-3 mt-1 w-5 text-center flex-shrink-0" />
                  <div className="flex-1">
                    <span className="text-sm text-text-dark-secondary font-medium">Estado del Pedido:</span>
                    <div className={`inline-block px-3 py-1 rounded-lg border-l-4 text-sm font-medium mt-1 ${getEstadoPedidoClass(pedido.estado)}`}>
                      {pedido.estado.replace('_', ' ')}
                    </div>
                  </div>
                </div>
                
                <InfoItem 
                  icon={faTruck} 
                  label="Tipo de Envío" 
                  value={pedido.tipoEnvio === 'DELIVERY' ? 'Delivery' : 'Retiro en Local'} 
                />
                
                {pedido.horaEstimadaFinalizacion && (
                  <InfoItem 
                    icon={faClock} 
                    label="Hora Estimada de Finalización" 
                    value={new Date(pedido.horaEstimadaFinalizacion).toLocaleTimeString('es-AR')} 
                  />
                )}
                
                {pedido.tiempoEstimadoFinalizacion && (
                  <InfoItem 
                    icon={faClock} 
                    label="Tiempo Estimado" 
                    value={`${pedido.tiempoEstimadoFinalizacion} minutos`} 
                  />
                )}
                
                <InfoItem 
                  icon={faMoneyBillWave} 
                  label="Total del Pedido" 
                  value={formatCurrency(pedido.total)} 
                />
                
                {/* Domicilio de entrega si es delivery */}
                {pedido.domicilioEntrega && pedido.tipoEnvio === 'DELIVERY' && (
                  <InfoItem icon={faMapMarkerAlt} label="Dirección de Entrega">
                    <p className="font-semibold text-text-dark-primary mt-1">
                      {pedido.domicilioEntrega.calle} {pedido.domicilioEntrega.numero}
                      {pedido.domicilioEntrega.pisoDpto && `, Piso ${pedido.domicilioEntrega.pisoDpto}`}
                      {pedido.domicilioEntrega.numeroDpto && `, Depto ${pedido.domicilioEntrega.numeroDpto}`}
                    </p>
                    <p className="text-text-dark-secondary text-sm">
                      {pedido.domicilioEntrega.localidad}
                      {pedido.domicilioEntrega.codigoPostal && ` (CP: ${pedido.domicilioEntrega.codigoPostal})`}
                    </p>
                  </InfoItem>
                )}
              </div>
            </SectionCard>
          </div>
        )}

        {/* Productos del Pedido */}
        {pedido?.detallesPedido && pedido.detallesPedido.length > 0 && (
          <div className="mt-6">
            <SectionCard title="Productos Facturados" icon={faList}>
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead className="bg-dark-primary/50">
                    <tr>
                      <th className="px-4 py-3 text-left font-semibold text-text-dark-primary">Producto</th>
                      <th className="px-4 py-3 text-center font-semibold text-text-dark-primary">Cantidad</th>
                      <th className="px-4 py-3 text-right font-semibold text-text-dark-primary">Precio Unit.</th>
                      <th className="px-4 py-3 text-right font-semibold text-text-dark-primary">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-dark-subtle">
                    {pedido.detallesPedido.map((detalle) => {
                      const articulo = detalle.articuloManufacturado || detalle.articuloInsumo;
                      const precioUnitario = detalle.articuloManufacturado?.precioVenta || detalle.articuloInsumo?.precioVenta || 0;
                      
                      return (
                        <tr key={detalle.id} className="hover:bg-dark-primary/20 transition-colors">
                          <td className="px-4 py-3">
                            <div>
                              <p className="font-medium text-text-dark-primary">
                                {articulo?.denominacion || 'Producto no especificado'}
                              </p>
                              {detalle.articuloManufacturado?.descripcion && (
                                <p className="text-sm text-text-dark-secondary">
                                  {detalle.articuloManufacturado.descripcion}
                                </p>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-center font-medium">
                            {detalle.cantidad}
                          </td>
                          <td className="px-4 py-3 text-right">
                            {formatCurrency(precioUnitario)}
                          </td>
                          <td className="px-4 py-3 text-right font-semibold text-text-dark-primary">
                            {formatCurrency(detalle.subtotal)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot className="border-t-2 border-accent-cyan bg-dark-primary/30">
                    <tr>
                      <td colSpan={3} className="px-4 py-4 text-right font-bold text-text-dark-primary text-lg">
                        TOTAL FACTURADO:
                      </td>
                      <td className="px-4 py-4 text-right font-bold text-accent-cyan text-xl">
                        {formatCurrency(factura.totalVenta)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </SectionCard>
          </div>
        )}

        {/* Detalles de factura alternativos si no hay productos del pedido */}
        {factura.detallesFactura && factura.detallesFactura.length > 0 && (!pedido?.detallesPedido || pedido.detallesPedido.length === 0) && (
          <div className="mt-6">
            <SectionCard title="Detalles de la Factura" icon={faList}>
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead className="bg-dark-primary/50">
                    <tr>
                      <th className="px-4 py-3 text-left font-semibold">Descripción</th>
                      <th className="px-4 py-3 text-center font-semibold">Cantidad</th>
                      <th className="px-4 py-3 text-right font-semibold">P. Unitario</th>
                      <th className="px-4 py-3 text-right font-semibold">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-dark-subtle">
                    {factura.detallesFactura.map(detalle => (
                      <tr key={detalle.id} className="hover:bg-dark-primary/20 transition-colors">
                        <td className="px-4 py-3 text-text-dark-primary">{detalle.descripcionArticulo}</td>
                        <td className="px-4 py-3 text-center">{detalle.cantidad}</td>
                        <td className="px-4 py-3 text-right">{formatCurrency(detalle.precioUnitario)}</td>
                        <td className="px-4 py-3 text-right font-medium">{formatCurrency(detalle.subtotal)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </SectionCard>
          </div>
        )}

      </div>
      <ToastAlert />
    </div>
  );
};
