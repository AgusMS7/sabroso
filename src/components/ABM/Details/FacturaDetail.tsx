import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import FacturaService from '../../../API/Requests/FacturaRequests/FacturaService';
import { FacturaDto, DetalleFacturaDto, EstadoFactura } from '../../../Interfaces/ABM/Factura';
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
  faMapMarkedAlt,
  faHashtag,
  faCreditCard,
  faBarcode,
  faExclamationCircle,
  faCheckCircle,
  faBan,
  faReceipt,
  faShoppingBag,
  faKey
} from '@fortawesome/free-solid-svg-icons';
import { formatearSoloFecha } from '../../../Utils/DateUtils';
import { notify, ToastAlert } from '../../Toast/ToastAlert';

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
          const data = await FacturaService.getFacturaById(id);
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
      const blob = await FacturaService.downloadFacturaPdf(factura.id);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `factura_${factura.nroFactura || factura.id}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      notify('PDF de factura descargado con éxito', 'success');
    } catch (err) {
      notify('Error al descargar el PDF de la factura', 'error');
    }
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

  const InfoItem: React.FC<{icon: any, label: string, value?: string | number | null, children?: React.ReactNode, valueClass?: string}> = ({icon, label, value, children, valueClass}) => (
    <div className="flex items-start py-2">
        <FontAwesomeIcon icon={icon} className="text-accent-cyan mr-3 mt-1 w-5 text-center" />
        <div>
            <span className="text-sm text-text-dark-secondary">{label}:</span>
            { value !== undefined && <p className={`font-semibold text-text-dark-primary ${valueClass || ''}`}>{value}</p> }
            { children }
        </div>
    </div>
  );

  return (
    <div className="bg-dark-primary min-h-screen p-4 md:p-8 font-body text-text-dark-primary">
      <div className="max-w-4xl mx-auto bg-dark-surface shadow-card-dark rounded-xl p-6 md:p-8">
        {/* Encabezado y Botones */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 pb-4 border-b border-border-dark-subtle">
          <div>
            <Button
                type="button"
                callback={() => navigate('/employee/ABM/Facturas')}
                content={<><FontAwesomeIcon icon={faArrowLeft} className="mr-2" /> Volver a Lista</>}
                className="mb-3 sm:mb-0 bg-dark-hover text-text-dark-secondary hover:bg-dark-hover-strong px-4 py-2 rounded-lg text-sm shadow"
            />
            <h1 className="text-2xl md:text-3xl font-bold font-display mt-2 text-accent-cyan flex items-center">
              <FontAwesomeIcon icon={faReceipt} className="mr-3" /> Factura {factura.nroFactura || `#${factura.id.substring(0,8).toUpperCase()}`}
            </h1>
          </div>
          <div className="mt-3 sm:mt-0 flex gap-2">
            <Button 
              type="button"
              content={<><FontAwesomeIcon icon={faPrint} className="mr-2" /> Imprimir/Descargar PDF</>}
              callback={handleDownloadPdf} 
              className="bg-accent-blue text-dark-primary hover:bg-accent-blue-hover px-4 py-2 rounded-lg text-sm shadow"
            />
          </div>
        </div>

        {/* Estado de la Factura */}
        <div className={`p-3 mb-6 rounded-md border-l-4 text-sm ${getEstadoFacturaClassDetail(factura.estado)}`}>
            <FontAwesomeIcon icon={getEstadoFacturaIconDetail(factura.estado)} className="mr-2"/>
            Estado de la factura: <span className="font-semibold">{factura.estado.replace('_',' ')}</span>
            {factura.estado === EstadoFactura.ANULADA && factura.fechaAnulacion && 
                <span className="text-xs ml-2">(Anulada el {formatearSoloFecha(factura.fechaAnulacion)})</span>}
        </div>

        {/* Información General y Cliente */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-2 mb-6">
            <InfoItem icon={faHashtag} label="Número de Factura" value={factura.nroFactura || 'N/D'} />
            <InfoItem icon={faCalendarAlt} label="Fecha de Emisión" value={formatearSoloFecha(factura.fechaFacturacion)} />
            {factura.cliente && (
                <>
                    <InfoItem icon={faUserTie} label="Cliente" value={`${factura.cliente.nombre} ${factura.cliente.apellido || ''}`} />
                    <InfoItem icon={faBarcode} label="Identificación Cliente" value={factura.cuitComprador || factura.cliente.email || 'N/D'} />
                </>
            )}
            {factura.domicilioCliente && (
                <InfoItem icon={faMapMarkedAlt} label="Domicilio Cliente" value={`${factura.domicilioCliente.calle} ${factura.domicilioCliente.numero}, ${factura.domicilioCliente.localidad}`} />
            )}
             <InfoItem icon={faShoppingBag} label="Pedido Asociado">
                <Link to={`/employee/ABM/Pedidos/${factura.pedidoId}`} className="font-semibold text-accent-cyan hover:underline">
                    Ver Pedido #{factura.pedidoId.substring(0,8).toUpperCase()}
                </Link>
            </InfoItem>
        </div>

        {/* Detalles de los Artículos Facturados */}
        <div className="mt-8 pt-6 border-t border-border-dark-subtle">
          <h2 className="text-xl font-semibold text-text-dark-primary mb-4">Detalle de la Factura</h2>
          {factura.detallesFactura && factura.detallesFactura.length > 0 ? (
            <div className="overflow-x-auto rounded-lg border border-border-dark-subtle">
              <table className="min-w-full text-sm text-left text-text-dark-secondary">
                <thead className="bg-dark-primary/50 uppercase font-semibold">
                  <tr>
                    <th className="px-4 py-3">Descripción</th>
                    <th className="px-4 py-3 text-center">Cantidad</th>
                    <th className="px-4 py-3 text-right">P. Unitario</th>
                    <th className="px-4 py-3 text-right">Subtotal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-dark-subtle">
                  {factura.detallesFactura.map(detalle => (
                    <tr key={detalle.id} className="hover:bg-dark-primary/30 transition-colors">
                      <td className="px-4 py-3 whitespace-normal text-text-dark-primary">{detalle.descripcionArticulo}</td>
                      <td className="px-4 py-3 text-center whitespace-nowrap">{detalle.cantidad}</td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">${detalle.precioUnitario.toFixed(2)}</td>
                      <td className="px-4 py-3 text-right whitespace-nowrap font-medium text-text-dark-primary">${detalle.subtotal.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="border-t-2 border-accent-cyan">
                    <tr>
                        <td colSpan={3} className="px-4 py-3 text-right font-bold text-text-dark-primary text-base">TOTAL FACTURADO:</td>
                        <td className="px-4 py-3 text-right font-bold text-text-dark-primary text-base">${factura.totalVenta.toFixed(2)}</td>
                    </tr>
                </tfoot>
              </table>
            </div>
          ) : (
            <p className="text-text-dark-secondary italic text-center py-4">Esta factura no tiene detalles de artículos.</p>
          )}
        </div>

        {/* Información de Pago y Fiscal */}
        <div className="mt-8 pt-6 grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-2 border-t border-border-dark-subtle">
            <InfoItem icon={faCreditCard} label="Forma de Pago" value={factura.formaPago.replace('_',' ')} />
            {factura.mpPaymentId && <InfoItem icon={faBarcode} label="ID Pago MercadoPago" value={factura.mpPaymentId} />}
            {factura.cae && <InfoItem icon={faKey} label="CAE" value={factura.cae} />}
            {factura.fechaVencimientoCae && <InfoItem icon={faCalendarAlt} label="Vencimiento CAE" value={formatearSoloFecha(factura.fechaVencimientoCae)} />}
            {factura.tipoFactura && <InfoItem icon={faReceipt} label="Tipo Factura" value={`Tipo ${factura.tipoFactura}`} />}
            {factura.puntoVenta && <InfoItem icon={faBuilding} label="Punto de Venta" value={factura.puntoVenta} />}
        </div>

      </div>
      <ToastAlert />
    </div>
  );
}; 