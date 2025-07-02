import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import EmpresaService from '../../../API/Requests/EmpresaRequests/EmpresaService';
import { EmpresaDto, GetEmpresasQueryDto } from '../../../Interfaces/ABM/Empresa';
import { AxiosError } from 'axios';
import { Button } from '../../Botones/Button';
import { MoonLoader } from 'react-spinners';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faBuilding,
  faEdit,
  faPlus,
  faFilter,
  faRedo,
  faTimesCircle,
  faCheckCircle,
  faEnvelope,
  faPhone,
  faGlobe,
  faIdCard,
  faTrash,
  faEye,
  faStore,
} from '@fortawesome/free-solid-svg-icons';
import { notify, ToastAlert } from '../../Toast/ToastAlert';
import { PaginationControls } from '../../Pagination/PaginationControls';

const ITEMS_PER_PAGE_EMPRESAS = 10;

interface EmpresaFiltersState extends Omit<GetEmpresasQueryDto, 'page' | 'limit'> {
  id?: string;
}

const initialEmpresaFilters: EmpresaFiltersState = {
  nombre: undefined,
  cuil: undefined,
  id: '',
};

const ABMEmpresas = () => {
  const navigate = useNavigate();
  const [empresas, setEmpresas] = useState<EmpresaDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [filters, setFilters] = useState<EmpresaFiltersState>(initialEmpresaFilters);
  const [activeFilters, setActiveFilters] = useState<GetEmpresasQueryDto>({});

  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [totalItems, setTotalItems] = useState(0);

  const fetchEmpresas = useCallback(
    async (currentAppliedFilters: GetEmpresasQueryDto, page: number) => {
      setIsLoading(true);
      setError(null);
      try {
        const params: GetEmpresasQueryDto = {
          ...currentAppliedFilters,
          page: page,
          limit: ITEMS_PER_PAGE_EMPRESAS,
        };

        // Limpiar filtros vacíos
        if (params.id === '') delete params.id;
        if (params.nombre === '') delete params.nombre;
        if (params.cuil === '') delete params.cuil;

        // Si hay un ID específico, buscar solo esa empresa
        if (params.id && params.id.trim() !== '') {
          try {
            const empresaById = await EmpresaService.getEmpresaById(params.id.trim());
            setEmpresas([empresaById]);
            setTotalItems(1);
            setTotalPages(1);
            setCurrentPage(1);
            return;
          } catch (idError) {
            console.warn('Empresa no encontrada por ID, realizando búsqueda general');
            delete params.id;
          }
        }

        const response = await EmpresaService.getEmpresas(params);
        console.log(
          '🏢 Empresas recibidas en tabla:',
          response.data.map((e) => ({
            nombre: e.nombre,
            cantidadSucursales: e.cantidadSucursales,
          }))
        );
        setEmpresas(response.data);
        setTotalItems(response.total);
        setTotalPages(response.totalPages);
        if (response.page) setCurrentPage(response.page);
      } catch (err) {
        const axiosError = err as AxiosError;
        const errorMsg =
          (axiosError.response?.data as { message?: string })?.message ||
          axiosError.message ||
          'Error al cargar empresas.';
        setError(errorMsg);
        notify(errorMsg, 'error');
        setEmpresas([]);
        setTotalItems(0);
        setTotalPages(0);
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    fetchEmpresas(activeFilters, currentPage);
  }, [activeFilters, currentPage, fetchEmpresas]);

  const handleFilterChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFilters((prev) => ({ ...prev, [name]: value === '' ? undefined : value }));
  };

  const handleApplyFilters = () => {
    setCurrentPage(1);
    setActiveFilters(filters as GetEmpresasQueryDto);
  };

  const handleClearFilters = () => {
    setFilters(initialEmpresaFilters);
    setCurrentPage(1);
    setActiveFilters({});
  };

  const handlePageChange = (newPage: number) => {
    setCurrentPage(newPage);
  };

  const handleEditEmpresa = (id: string) => navigate(`/employee/ABM/Empresas/edit/${id}`);
  const handleViewEmpresa = (id: string) => navigate(`/employee/ABM/Empresas/detail/${id}`);
  const handleAddEmpresa = () => navigate('/employee/ABM/Empresas/newRegister');

  const handleDeleteEmpresa = async (empresa: EmpresaDto) => {
    let confirmMessage = `¿Estás seguro de que deseas eliminar la empresa "${empresa.nombre}"?`;

    if (empresa.cantidadSucursales && empresa.cantidadSucursales > 0) {
      confirmMessage += `\n\n⚠️ ADVERTENCIA: Esta empresa tiene ${empresa.cantidadSucursales} sucursal(es) asociada(s). Primero debes eliminar todas las sucursales antes de eliminar la empresa.`;
    }

    confirmMessage += '\n\nEsta acción no se puede deshacer.';

    if (window.confirm(confirmMessage)) {
      try {
        await EmpresaService.deleteEmpresa(empresa.id);
        notify(`Empresa ${empresa.nombre} eliminada`, 'success');
        fetchEmpresas(activeFilters, currentPage);
      } catch (error) {
        console.error('Error al eliminar empresa:', error);
      }
    }
  };

  const renderFilters = () => (
    <div className="mb-6 rounded-lg bg-dark-surface p-4 shadow-card-dark">
      <h3 className="mb-4 flex items-center text-lg font-semibold text-text-dark-primary">
        <FontAwesomeIcon icon={faFilter} className="mr-2 text-accent-cyan" /> Filtros
      </h3>
      <div className="grid grid-cols-1 items-end gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        <div>
          <label htmlFor="id" className="mb-1 block text-sm font-medium text-text-dark-secondary">
            ID
          </label>
          <input
            type="text"
            name="id"
            id="id"
            value={filters.id || ''}
            onChange={handleFilterChange}
            placeholder="Buscar por ID..."
            className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-3 py-2 text-sm text-text-dark-primary outline-none transition-all placeholder:text-text-dark-secondary/70 focus:ring-2 focus:ring-accent-cyan"
          />
        </div>
        <div>
          <label
            htmlFor="nombre"
            className="mb-1 block text-sm font-medium text-text-dark-secondary"
          >
            Nombre
          </label>
          <input
            type="text"
            name="nombre"
            id="nombre"
            value={filters.nombre || ''}
            onChange={handleFilterChange}
            placeholder="Buscar por nombre..."
            className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-3 py-2 text-sm text-text-dark-primary outline-none transition-all placeholder:text-text-dark-secondary/70 focus:ring-2 focus:ring-accent-cyan"
          />
        </div>
        <div>
          <label htmlFor="cuil" className="mb-1 block text-sm font-medium text-text-dark-secondary">
            CUIL
          </label>
          <input
            type="text"
            name="cuil"
            id="cuil"
            value={filters.cuil || ''}
            onChange={handleFilterChange}
            placeholder="Buscar por CUIL..."
            className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-3 py-2 text-sm text-text-dark-primary outline-none transition-all placeholder:text-text-dark-secondary/70 focus:ring-2 focus:ring-accent-cyan"
          />
        </div>
        <div className="flex flex-col items-end justify-end gap-3 sm:col-span-full sm:flex-row md:col-span-1">
          <Button
            type="button"
            content={
              <>
                <FontAwesomeIcon icon={faFilter} className="mr-2" />
                Aplicar
              </>
            }
            callback={handleApplyFilters}
            className="w-full justify-center bg-accent-cyan px-4 py-2 text-sm font-medium text-dark-primary hover:bg-accent-cyan-hover sm:w-auto"
          />
          <Button
            type="button"
            content={
              <>
                <FontAwesomeIcon icon={faRedo} className="mr-2" />
                Limpiar
              </>
            }
            callback={handleClearFilters}
            className="bg-dark-hover hover:bg-dark-hover-strong w-full justify-center px-4 py-2 text-sm font-medium text-text-dark-secondary sm:w-auto"
          />
        </div>
      </div>
    </div>
  );

  if (isLoading && empresas.length === 0) {
    return (
      <div className="flex h-96 flex-col items-center justify-center rounded-xl bg-dark-surface p-8 shadow-card-dark">
        <MoonLoader size={50} color="#00E0FF" />
        <p className="mt-4 text-text-dark-secondary">Cargando empresas...</p>
      </div>
    );
  }

  if (error && empresas.length === 0 && !isLoading) {
    return (
      <div className="flex h-96 flex-col items-center justify-center rounded-xl bg-dark-surface p-8 text-center shadow-card-dark">
        <FontAwesomeIcon icon={faTimesCircle} className="text-accent-red mb-4 text-5xl" />
        <h2 className="mb-2 text-xl font-semibold text-text-dark-primary">
          Error al Cargar Empresas
        </h2>
        <p className="mb-4 text-text-dark-secondary">{error}</p>
        <Button
          type="button"
          content={
            <>
              <FontAwesomeIcon icon={faRedo} className="mr-2" />
              Reintentar
            </>
          }
          callback={() => fetchEmpresas(activeFilters, currentPage)}
          className="bg-accent-cyan px-4 py-2 text-sm text-dark-primary hover:bg-accent-cyan-hover"
        />
      </div>
    );
  }

  return (
    <div className="font-body min-h-screen bg-dark-primary p-4 md:p-8 lg:p-12">
      <ToastAlert />
      <div className="mx-auto max-w-screen-xl">
        <div className="mb-6 flex items-center justify-between md:mb-8">
          <h1 className="flex items-center font-display text-2xl font-bold text-text-dark-primary lg:text-3xl">
            <FontAwesomeIcon icon={faBuilding} className="mr-3 text-accent-cyan" /> Gestión de
            Empresas
          </h1>
          <Button
            type="button"
            content={
              <>
                <FontAwesomeIcon icon={faPlus} className="mr-2" />
                Nueva Empresa
              </>
            }
            callback={handleAddEmpresa}
            className="bg-accent-green hover:bg-accent-green-hover rounded-lg px-4 py-2 text-dark-primary shadow-sm"
          />
        </div>

        {renderFilters()}

        {isLoading && (
          <div className="my-4 flex justify-center">
            <MoonLoader size={30} color="#00E0FF" />
            <p className="ml-2 text-text-dark-secondary">Actualizando...</p>
          </div>
        )}

        {!isLoading && empresas.length === 0 && !error && (
          <div className="rounded-xl bg-dark-surface py-12 text-center shadow-card-dark">
            <img
              src="/no-results.svg"
              alt="No hay empresas"
              className="mx-auto mb-6 h-32 w-32 opacity-60"
            />
            <h3 className="mb-2 font-display text-xl text-text-dark-primary">
              No se encontraron Empresas
            </h3>
            <p className="mx-auto mb-6 max-w-md text-text-dark-secondary">
              No hay empresas que coincidan con los filtros o no hay empresas registradas.
            </p>
            <Button
              type="button"
              content={
                <>
                  <FontAwesomeIcon icon={faPlus} className="mr-2" />
                  Crear Primera Empresa
                </>
              }
              callback={handleAddEmpresa}
              className="rounded-lg bg-accent-cyan px-4 py-2 text-dark-primary hover:bg-accent-cyan-hover"
            />
          </div>
        )}

        {empresas.length > 0 && (
          <div className="overflow-hidden rounded-xl bg-dark-surface shadow-card-dark">
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm text-text-dark-secondary">
                <thead className="bg-dark-primary/50 font-semibold uppercase">
                  <tr className="border-b border-border-dark-subtle">
                    <th className="px-4 py-3">Empresa</th>
                    <th className="px-4 py-3">Razón Social</th>
                    <th className="px-4 py-3">CUIL</th>
                    <th className="px-4 py-3">Contacto</th>
                    <th className="px-4 py-3 text-center">Sucursales</th>
                    <th className="px-4 py-3 text-center">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-dark-subtle">
                  {empresas.map((empresa) => {
                    console.log(
                      `🏢 Empresa ${empresa.nombre} - cantidadSucursales:`,
                      empresa.cantidadSucursales,
                      typeof empresa.cantidadSucursales
                    );
                    return (
                      <tr key={empresa.id} className="transition-colors hover:bg-dark-primary/30">
                        <td className="whitespace-nowrap px-4 py-3 font-medium text-text-dark-primary">
                          <div className="flex items-center">
                            {empresa.logoUrl ? (
                              <img
                                src={empresa.logoUrl}
                                alt={`Logo ${empresa.nombre}`}
                                className="mr-3 h-8 w-8 rounded object-cover"
                                onError={(e) => {
                                  (e.target as HTMLImageElement).style.display = 'none';
                                }}
                              />
                            ) : (
                              <FontAwesomeIcon
                                icon={faBuilding}
                                className="mr-3 text-accent-cyan"
                              />
                            )}
                            {empresa.nombre}
                          </div>
                        </td>
                        <td className="max-w-xs whitespace-normal px-4 py-3">
                          <div className="text-sm">{empresa.razonSocial}</div>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <div className="flex items-center text-sm">
                            <FontAwesomeIcon icon={faIdCard} className="mr-2 text-accent-cyan" />
                            {empresa.cuil}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="space-y-1">
                            {empresa.email && (
                              <div className="flex items-center text-xs">
                                <FontAwesomeIcon
                                  icon={faEnvelope}
                                  className="mr-1 text-accent-cyan"
                                />
                                <span className="truncate">{empresa.email}</span>
                              </div>
                            )}
                            {empresa.telefono && (
                              <div className="flex items-center text-xs">
                                <FontAwesomeIcon icon={faPhone} className="mr-1 text-accent-cyan" />
                                <span>{empresa.telefono}</span>
                              </div>
                            )}
                            {empresa.sitioWeb && (
                              <div className="flex items-center text-xs">
                                <FontAwesomeIcon icon={faGlobe} className="mr-1 text-accent-cyan" />
                                <a
                                  href={empresa.sitioWeb}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-accent-cyan hover:text-accent-cyan-hover"
                                >
                                  Sitio Web
                                </a>
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span className="flex items-center justify-center rounded-full bg-accent-cyan/20 px-2 py-1 text-xs font-semibold text-accent-cyan">
                            <FontAwesomeIcon icon={faStore} className="mr-1" />
                            {empresa.cantidadSucursales || 0}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <div className="flex items-center justify-center gap-1">
                            <Button
                              type="button"
                              callback={() => handleViewEmpresa(empresa.id)}
                              content={<FontAwesomeIcon icon={faEye} />}
                              className="rounded-md p-1.5 text-blue-400 transition-colors hover:bg-dark-primary/50 hover:text-blue-300"
                              title="Ver Detalle"
                            />
                            <Button
                              type="button"
                              callback={() => handleEditEmpresa(empresa.id)}
                              content={<FontAwesomeIcon icon={faEdit} />}
                              className="rounded-md p-1.5 text-accent-cyan transition-colors hover:bg-dark-primary/50 hover:text-accent-cyan-hover"
                              title="Editar"
                            />
                            <Button
                              type="button"
                              callback={() => handleDeleteEmpresa(empresa)}
                              content={<FontAwesomeIcon icon={faTrash} />}
                              className="rounded-md p-1.5 text-red-400 transition-colors hover:bg-dark-primary/50 hover:text-red-300"
                              title="Eliminar"
                            />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {totalPages > 1 && (
              <PaginationControls
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={handlePageChange}
                itemsPerPage={ITEMS_PER_PAGE_EMPRESAS}
                totalItems={totalItems}
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default ABMEmpresas;
