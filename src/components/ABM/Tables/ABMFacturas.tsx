import { useEffect, useState, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import FacturaService from '../../../API/Requests/FacturaRequests/FacturaService';
import { FacturaDto, EstadoFactura, GetFacturasQueryDto, FormaPagoFactura } from '../../../Interfaces/ABM/Factura';
import { AxiosError } from 'axios';
import { Button } from '../../Botones/Button';
import { MoonLoader } from 'react-spinners';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faEye,
  faFilePdf,
  faBan, // Para anular
  faReceipt, // Para Facturas
  faFilter,
  faRedo,
  faCalendarDay,
  faSearch,
  faExclamationCircle,
  faCheckCircle
} from '@fortawesome/free-solid-svg-icons';
import { formatearSoloFecha } from '../../../Utils/DateUtils';
import { notify, ToastAlert } from '../../Toast/ToastAlert';
import { PaginationControls } from '../../Pagination/PaginationControls';

const ITEMS_PER_PAGE_FACTURAS = 10;

interface FacturaFiltersState extends Omit<GetFacturasQueryDto, 'page' | 'limit' | 'sortBy' | 'order'> {}

const initialFacturaFilters: FacturaFiltersState = {
  estado: undefined,
  formaPago: undefined,
  fechaDesde: '',
  fechaHasta: '',
  clienteId: undefined,
  pedidoId: undefined,
  nroFactura: undefined,
};

export const ABMFacturas = () => {
  const navigate = useNavigate();
  const [facturas, setFacturas] = useState<FacturaDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const [filters, setFilters] = useState<FacturaFiltersState>(initialFacturaFilters);
  const [activeFilters, setActiveFilters] = useState<GetFacturasQueryDto>({});
  
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [totalItems, setTotalItems] = useState(0);

  const fetchFacturas = useCallback(async (currentAppliedFilters: GetFacturasQueryDto, page: number) => {
    setIsLoading(true);
    setError(null);
    try {
      const params: GetFacturasQueryDto = {
        ...currentAppliedFilters,
        page: page,
        limit: ITEMS_PER_PAGE_FACTURAS,
      };
      const response = await FacturaService.getFacturas(params);
      setFacturas(response.data);
      setTotalItems(response.total);
      setTotalPages(response.totalPages);
      if (response.page) setCurrentPage(response.page);
    } catch (err) {
      const axiosError = err as AxiosError;
      const errorMsg = (axiosError.response?.data as { message?: string })?.message || axiosError.message || 'Error al cargar las facturas.';
      setError(errorMsg);
      notify(errorMsg, 'error');
      setFacturas([]);
      setTotalItems(0);
      setTotalPages(0);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFacturas(activeFilters, currentPage);
  }, [activeFilters, currentPage, fetchFacturas]);

  const handleFilterChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFilters(prev => ({ ...prev, [name]: value === '' ? undefined : value }));
  };

  const handleApplyFilters = () => {
    setCurrentPage(1);
    setActiveFilters(filters);
  };

  const handleClearFilters = () => {
    setFilters(initialFacturaFilters);
    setCurrentPage(1);
    setActiveFilters({});
  };

  const handlePageChange = (newPage: number) => {
    setCurrentPage(newPage);
  };

  const handleDownloadPdf = async (facturaId: string) => {
    try {
      const blob = await FacturaService.downloadFacturaPdf(facturaId);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `factura_${facturaId}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      notify('PDF de factura descargado', 'success');
    } catch (err) {
      notify('Error al descargar PDF', 'error');
    }
  };
  
  const handleAnularFactura = async (facturaId: string) => {
    const motivo = prompt("Ingrese el motivo de anulación de la factura:");
    if (motivo === null) return;
    if (!motivo.trim()) {
        notify("El motivo de anulación no puede estar vacío.", "warning");
        return;
    }
    try {
        await FacturaService.anularFactura(facturaId, { motivoAnulacion: motivo });
        notify('Factura anulada correctamente', 'success');
        fetchFacturas(activeFilters, currentPage);
    } catch (error) {
        const axiosError = error as AxiosError;
        notify((axiosError.response?.data as { message?: string })?.message || axiosError.message || 'Error al anular factura', 'error');
    }
  };

  const getEstadoFacturaClass = (estado: EstadoFactura) => {
    switch (estado) {
      case EstadoFactura.PAGADA: return 'bg-green-500/20 text-green-400';
      case EstadoFactura.PENDIENTE: return 'bg-yellow-500/20 text-yellow-400';
      case EstadoFactura.ANULADA: return 'bg-red-500/20 text-red-400';
      default: return 'bg-gray-500/20 text-gray-400';
    }
  };
  const getEstadoFacturaIcon = (estado: EstadoFactura) => {
    switch (estado) {
      case EstadoFactura.PAGADA: return faCheckCircle;
      case EstadoFactura.PENDIENTE: return faExclamationCircle;
      case EstadoFactura.ANULADA: return faBan;
      default: return faReceipt;
    }
  };

  const renderFacturaFilters = () => (
    <div className="mb-6 p-4 bg-dark-surface rounded-lg shadow-card-dark">
        <h3 className="text-lg font-semibold text-text-dark-primary mb-4 flex items-center">
          <FontAwesomeIcon icon={faFilter} className="mr-2 text-accent-cyan" /> Filtros de Facturas
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 items-end">
            <div>
                <label htmlFor="nroFactura" className="block text-sm font-medium text-text-dark-secondary mb-1">N° Factura</label>
                <input type="text" name="nroFactura" id="nroFactura" value={filters.nroFactura || ''} onChange={handleFilterChange} placeholder="Ej: 0001-00001234" className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-3 py-2 text-sm text-text-dark-primary outline-none focus:ring-2 focus:ring-accent-cyan transition-all placeholder:text-text-dark-secondary/70" />
            </div>
            <div>
                <label htmlFor="estado" className="block text-sm font-medium text-text-dark-secondary mb-1">Estado</label>
                <select name="estado" id="estado" value={filters.estado || ''} onChange={handleFilterChange} className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-3 py-2 text-sm text-text-dark-primary outline-none focus:ring-2 focus:ring-accent-cyan transition-all placeholder:text-text-dark-secondary/70">
                    <option value="">Todos</option>
                    {Object.values(EstadoFactura).map(s => <option key={s} value={s}>{s.replace('_',' ')}</option>)} 
                </select>
            </div>
            <div>
                <label htmlFor="fechaDesde" className="block text-sm font-medium text-text-dark-secondary mb-1">Desde</label>
                <input type="date" name="fechaDesde" id="fechaDesde" value={filters.fechaDesde || ''} onChange={handleFilterChange} className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-3 py-2 text-sm text-text-dark-primary outline-none focus:ring-2 focus:ring-accent-cyan transition-all placeholder:text-text-dark-secondary/70" />
            </div>
            <div>
                <label htmlFor="fechaHasta" className="block text-sm font-medium text-text-dark-secondary mb-1">Hasta</label>
                <input type="date" name="fechaHasta" id="fechaHasta" value={filters.fechaHasta || ''} onChange={handleFilterChange} className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-3 py-2 text-sm text-text-dark-primary outline-none focus:ring-2 focus:ring-accent-cyan transition-all placeholder:text-text-dark-secondary/70" />
            </div>
            <div>
                <label htmlFor="clienteId" className="block text-sm font-medium text-text-dark-secondary mb-1">ID Cliente</label>
                <input type="text" name="clienteId" id="clienteId" value={filters.clienteId || ''} onChange={handleFilterChange} placeholder="ID Cliente..." className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-3 py-2 text-sm text-text-dark-primary outline-none focus:ring-2 focus:ring-accent-cyan transition-all placeholder:text-text-dark-secondary/70" />
            </div>
            <div>
                <label htmlFor="pedidoId" className="block text-sm font-medium text-text-dark-secondary mb-1">ID Pedido</label>
                <input type="text" name="pedidoId" id="pedidoId" value={filters.pedidoId || ''} onChange={handleFilterChange} placeholder="ID Pedido..." className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-3 py-2 text-sm text-text-dark-primary outline-none focus:ring-2 focus:ring-accent-cyan transition-all placeholder:text-text-dark-secondary/70" />
            </div>
            <div className="flex flex-col sm:flex-row gap-3 sm:col-span-full md:col-auto justify-end md:col-start-3 lg:col-start-4">
                <Button type="button" content={<><FontAwesomeIcon icon={faFilter} className="mr-2"/>Aplicar</>} callback={handleApplyFilters} className="bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover px-4 py-2 text-sm font-medium w-full sm:w-auto justify-center"/>
                <Button type="button" content={<><FontAwesomeIcon icon={faRedo} className="mr-2"/>Limpiar</>} callback={handleClearFilters} className="bg-dark-hover text-text-dark-secondary hover:bg-dark-hover-strong px-4 py-2 text-sm font-medium w-full sm:w-auto justify-center"/>
            </div>
        </div>
    </div>
  );

  // JSX Principal
  if (isLoading && facturas.length === 0) return <div className="flex justify-center items-center h-96"><MoonLoader size={50} color="#00E0FF" /><p className="ml-3">Cargando facturas...</p></div>;
  if (error && facturas.length === 0 && !isLoading) return <div className="text-center p-8"><h3 className="text-red-500">{error}</h3><Button type="button" callback={() => fetchFacturas(activeFilters, currentPage)} content="Reintentar"/></div>;

  return (
    <div className="bg-dark-primary min-h-screen p-4 md:p-8 lg:p-12 font-body">
      <div className="max-w-screen-xl mx-auto">
        <div className="flex items-center justify-between mb-6 md:mb-8">
          <h1 className="text-2xl lg:text-3xl font-display font-bold text-text-dark-primary flex items-center">
            <FontAwesomeIcon icon={faReceipt} className="mr-3 text-accent-cyan" /> Gestión de Facturas
          </h1>
        </div>

        {renderFacturaFilters()}

        {isLoading && <div className="flex justify-center my-4"><MoonLoader size={30} color="#00E0FF" /><p className="ml-2 text-text-dark-secondary">Actualizando...</p></div>}

        {!isLoading && facturas.length === 0 && !error && (
           <div className="text-center py-12 bg-dark-surface rounded-xl shadow-card-dark">
             <img src="/no-results.svg" alt="No hay facturas" className="mx-auto mb-6 h-32 w-32 opacity-60" />
             <h3 className="text-xl font-display text-text-dark-primary mb-2">No se encontraron Facturas</h3>
             <p className="text-text-dark-secondary max-w-md mx-auto mb-6">
               Prueba ajustando los filtros o espera a que se generen nuevas facturas.
             </p>
           </div>
        )}

        {facturas.length > 0 && (
          <div className="bg-dark-surface shadow-card-dark rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm text-left text-text-dark-secondary">
                <thead className="bg-dark-primary/50 uppercase font-semibold">
                  <tr className="border-b border-border-dark-subtle">
                    <th className="px-4 py-3">N° Factura</th>
                    <th className="px-4 py-3">Fecha</th>
                    <th className="px-4 py-3">Cliente</th>
                    <th className="px-4 py-3">Pedido ID</th>
                    <th className="px-4 py-3 text-center">Estado</th>
                    <th className="px-4 py-3 text-right">Total</th>
                    <th className="px-4 py-3 text-center">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-dark-subtle">
                  {facturas.map((factura) => (
                    <tr key={factura.id} className={`hover:bg-dark-primary/30 transition-colors ${factura.estado === EstadoFactura.ANULADA ? 'opacity-60 bg-red-900/10' : 'even:bg-dark-primary/10'}`}>
                      <td className="px-4 py-3 font-medium text-text-dark-primary whitespace-nowrap">{factura.nroFactura || factura.id.substring(0,8).toUpperCase()}</td>
                      <td className="px-4 py-3 whitespace-nowrap">{formatearSoloFecha(factura.fechaFacturacion)}</td>
                      <td className="px-4 py-3 whitespace-nowrap">{factura.cliente?.nombre ? `${factura.cliente.nombre} ${factura.cliente.apellido}` : (factura.clienteId || 'N/A')}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {factura.pedidoId ? (
                           <Link to={`/employee/ABM/Pedidos/${factura.pedidoId}`} className="text-accent-cyan hover:underline">
                             {factura.pedidoId.substring(0,8).toUpperCase()}
                           </Link>
                        ) : 'N/A'}
                      </td>
                      <td className="px-4 py-3 text-center whitespace-nowrap">
                        <span className={`px-2 py-1 text-xs font-semibold rounded-full flex items-center justify-center gap-1.5 ${getEstadoFacturaClass(factura.estado)}`}>
                           <FontAwesomeIcon icon={getEstadoFacturaIcon(factura.estado)} size="sm"/> {factura.estado.replace('_',' ')}
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-right">${factura.totalVenta.toFixed(2)}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-2">
                          <Link to={`/employee/ABM/Facturas/${factura.id}`} className="text-blue-400 hover:text-blue-300 p-1.5 rounded-md hover:bg-dark-primary/50 transition-colors" title="Ver Detalle">
                            <FontAwesomeIcon icon={faEye} />
                          </Link>
                          <Button type="button" callback={() => handleDownloadPdf(factura.id)} content={<FontAwesomeIcon icon={faFilePdf} />} className="text-green-400 hover:text-green-300 p-1.5 rounded-md hover:bg-dark-primary/50 transition-colors" title="Descargar PDF"/>
                          {factura.estado !== EstadoFactura.ANULADA && (
                            <Button type="button" callback={() => handleAnularFactura(factura.id)} content={<FontAwesomeIcon icon={faBan} />} className="text-accent-magenta hover:text-accent-magenta-hover p-1.5 rounded-md hover:bg-dark-primary/50 transition-colors" title="Anular Factura"/>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {totalPages > 0 && (
              <PaginationControls currentPage={currentPage} totalPages={totalPages} onPageChange={handlePageChange} itemsPerPage={ITEMS_PER_PAGE_FACTURAS} totalItems={totalItems} />
            )}
          </div>
        )}
      </div>
      <ToastAlert />
    </div>
  );
}; 