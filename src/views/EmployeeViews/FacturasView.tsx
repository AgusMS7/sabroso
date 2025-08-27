import { useState, useEffect } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faMoneyBills, faFileInvoiceDollar, faArrowLeft, faSpinner, faCheckCircle, faTimesCircle } from '@fortawesome/free-solid-svg-icons';
import { Loader } from '../../components/Loader/Loader';
import { Factura } from '../../Interfaces/ABM/Factura';
import { AxiosError } from 'axios';
import { ToastAlert, notify } from '../../components/Toast/ToastAlert';
import { getAll } from '../../API/Requests/BaseRequests';
import { ConfirmationModal } from '../../components/Modal/ConfirmationModal';
import { anularFactura } from '../../API/Requests/PlanillaRequests/FacturaRequests';
import CartConstants from '../../Utils/Constants/CartConstants';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../../components/Botones/Button';
import { formatearSoloFecha } from '../../Utils/DateUtils';
import { useAuth0 } from '@auth0/auth0-react';

export const FacturasView = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [facturas, setFacturas] = useState<Factura[]>([]);
  const navigate = useNavigate();
  const { getAccessTokenSilently } = useAuth0();

  const getFacturas = async () => {
    setIsLoading(true);
    try {
      const token = await getAccessTokenSilently();
      const data = await getAll({ endpoint: 'facturas', token });
      setFacturas(data.sort((a: Factura, b: Factura) => new Date(b.fechaFacturacion).getTime() - new Date(a.fechaFacturacion).getTime()));
    } catch (err) {
      const error = err as AxiosError;
      console.error('Error al obtener facturas:', error.response?.data || error.message);
      notify( (error.response?.data as any)?.message || 'Ocurrió un error al cargar las facturas', 'error');
    }
    setIsLoading(false);
  };

  const handleAnularFactura = async (factura: Factura) => {
    try {
      await anularFactura('', factura.pedido.id);
      notify('Nota de crédito emitida correctamente.', 'success');
      getFacturas();
    } catch (err) {
      const error = err as AxiosError;
      console.error('Error al anular factura:', error.response?.data || error.message);
      notify( (error.response?.data as any)?.message || 'Error al emitir nota de crédito', 'error');
    }
  };

  useEffect(() => {
    getFacturas();
  }, []);

  if (isLoading) {
    return <Loader texto="Cargando facturas CyberChic..." />;
  }

  return (
    <div className="bg-dark-primary min-h-screen py-8 px-4 md:px-6 lg:px-8 font-body">
      <div className="max-w-7xl mx-auto">
        <div className="mb-6 flex justify-start">
          <Button 
            type="button"
            callback={() => navigate('/employee')} 
            content={<><FontAwesomeIcon icon={faArrowLeft} className="mr-2" /> Volver al Dashboard</>}
            className="bg-dark-surface hover:bg-dark-hover text-text-dark-secondary font-medium py-2 px-4 rounded-lg shadow-sm hover:shadow-card-dark transition-all"
          />
        </div>

        <header className="mb-8 flex items-center justify-between">
          <h1 className="text-3xl md:text-4xl font-display text-accent-cyan flex items-center">
            <FontAwesomeIcon icon={faMoneyBills} className="mr-3" />
            Gestión de Facturas CyberChic
          </h1>
        </header>

        {facturas.length === 0 && !isLoading && (
          <div className="bg-dark-surface rounded-xl shadow-card-dark p-8 text-center">
            <FontAwesomeIcon icon={faFileInvoiceDollar} className="text-5xl text-text-dark-secondary mb-4" />
            <h2 className="text-2xl font-display text-text-dark-primary mb-2">No hay facturas para mostrar</h2>
            <p className="text-text-dark-secondary">Parece que aún no se ha generado ninguna factura en el sistema.</p>
          </div>
        )}

        {facturas.length > 0 && (
          <div className="bg-dark-surface rounded-xl shadow-card-dark overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm text-left">
                <thead className="bg-dark-hover">
                  <tr>
                    <th scope="col" className="px-6 py-3 text-xs font-medium text-text-dark-secondary uppercase tracking-wider">ID</th>
                    <th scope="col" className="px-6 py-3 text-xs font-medium text-text-dark-secondary uppercase tracking-wider">Fecha</th>
                    <th scope="col" className="px-6 py-3 text-xs font-medium text-text-dark-secondary uppercase tracking-wider">Forma Pago</th>
                    <th scope="col" className="px-6 py-3 text-xs font-medium text-text-dark-secondary uppercase tracking-wider">Total</th>
                    <th scope="col" className="px-6 py-3 text-xs font-medium text-text-dark-secondary uppercase tracking-wider">Datos MP</th>
                    <th scope="col" className="px-6 py-3 text-xs font-medium text-text-dark-secondary uppercase tracking-wider">Estado</th>
                    <th scope="col" className="px-6 py-3 text-xs font-medium text-text-dark-secondary uppercase tracking-wider text-center">Acción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-dark-subtle">
                  {facturas.map((factura) => (
                    <tr key={factura.id} className="hover:bg-dark-hover transition-colors duration-150">
                      <td className="px-6 py-4 whitespace-nowrap font-semibold text-accent-cyan">#{factura.id}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-text-dark-primary">{formatearSoloFecha(factura.fechaFacturacion)}</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full 
                          ${factura.formaPago === CartConstants.EFECTIVO ? 'bg-emerald-500/20 text-emerald-400' : 'bg-sky-500/20 text-sky-400'}
                        `}>
                          {factura.formaPago === CartConstants.EFECTIVO ? 'Efectivo' : (factura.mpPaymentType || 'Mercado Pago')}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-text-dark-primary font-medium">${factura.totalVenta.toFixed(2)}</td>
                      <td className="px-6 py-4 text-text-dark-secondary text-xs">
                        {factura.mpPaymentId ? (
                          <div className="space-y-0.5">
                            <p><strong>ID Pago:</strong> {factura.mpPaymentId}</p>
                            {factura.mpMerchantOrderId && <p><strong>Orden:</strong> {factura.mpMerchantOrderId}</p>}
                          </div>
                        ) : (
                          <span className="text-text-dark-tertiary italic">N/A</span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {factura.fechaBaja ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-accent-magenta/20 text-accent-magenta">
                            <FontAwesomeIcon icon={faTimesCircle} className="mr-1.5" /> Anulada ({formatearSoloFecha(factura.fechaBaja)})
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-500/20 text-green-400">
                            <FontAwesomeIcon icon={faCheckCircle} className="mr-1.5" /> Activa
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center">
                        {factura.fechaBaja === null && (
                          <ConfirmationModal
                            triggerButtonContent={<FontAwesomeIcon icon={faFileInvoiceDollar} />}
                            triggerButtonClassName="text-accent-magenta hover:text-accent-magenta-hover p-2 rounded-md transition-colors duration-200"
                            callback={() => handleAnularFactura(factura)}
                            alertText={'Nota de crédito emitida con éxito'}
                            contentText="Confirmar Anulación de Factura"
                            confirmationText="Sí, Emitir Nota de Crédito"
                            confirmButtonClassName="bg-accent-magenta hover:bg-accent-magenta-hover text-white"
                            cancelButtonClassName="bg-dark-input hover:bg-dark-hover text-text-dark-secondary"
                            aditionalInfo={(
                              <div className="text-sm space-y-1 text-text-dark-secondary">
                                <p><strong>Factura ID:</strong> <span className="text-text-dark-primary">{factura.id}</span></p>
                                <p><strong>Monto:</strong> <span className="text-text-dark-primary">${factura.totalVenta.toFixed(2)}</span></p>
                                <p><strong>Fecha:</strong> <span className="text-text-dark-primary">{formatearSoloFecha(factura.fechaFacturacion)}</span></p>
                                <p className="mt-3 text-xs text-text-dark-tertiary">Esta acción generará una nota de crédito y anulará la factura seleccionada. Esta operación no se puede deshacer.</p>
                              </div>
                            )}
                          />
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
      <ToastAlert />
    </div>
  );
};
