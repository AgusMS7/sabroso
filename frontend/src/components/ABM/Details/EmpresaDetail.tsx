import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faArrowLeft,
  faEdit,
  faBuilding,
  faEnvelope,
  faPhone,
  faGlobe,
  faIdCard,
  faAlignLeft,
  faImage,
  faStore,
  faCalendarAlt,
  faMapMarkerAlt,
  faClock,
  faCheckCircle,
  faTimesCircle,
} from '@fortawesome/free-solid-svg-icons';
import { MoonLoader } from 'react-spinners';
import EmpresaService from '../../../API/Requests/EmpresaRequests/EmpresaService';
import { EmpresaDto } from '../../../Interfaces/ABM/Empresa';
import { Button } from '../../Botones/Button';
import { notify } from '../../Toast/ToastAlert';

const EmpresaDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [empresa, setEmpresa] = useState<EmpresaDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (id) {
      fetchEmpresaDetail();
    }
  }, [id]);

  const fetchEmpresaDetail = async () => {
    if (!id) return;

    setIsLoading(true);
    setError(null);
    try {
      const empresaData = await EmpresaService.getEmpresaWithSucursales(id);
      setEmpresa(empresaData);
    } catch (err: any) {
      const errorMessage =
        err?.response?.data?.message || err?.message || 'Error al cargar empresa';
      setError(errorMessage);
      notify(errorMessage, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoBack = () => {
    navigate('/employee/ABM/Empresas');
  };

  const handleEdit = () => {
    if (empresa) {
      navigate(`/employee/ABM/Empresas/edit/${empresa.id}`);
    }
  };

  const handleViewSucursales = () => {
    navigate('/employee/ABM/Sucursales');
  };

  if (isLoading) {
    return (
      <div className="flex h-96 flex-col items-center justify-center rounded-xl bg-dark-surface p-8 shadow-card-dark">
        <MoonLoader size={50} color="#00E0FF" />
        <p className="mt-4 text-text-dark-secondary">Cargando detalle de empresa...</p>
      </div>
    );
  }

  if (error || !empresa) {
    return (
      <div className="font-body min-h-screen bg-dark-primary py-8 sm:py-12 lg:py-16">
        <div className="container mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-96 flex-col items-center justify-center rounded-xl bg-dark-surface p-8 text-center shadow-card-dark">
            <FontAwesomeIcon icon={faTimesCircle} className="text-accent-red mb-4 text-5xl" />
            <h2 className="mb-2 text-xl font-semibold text-text-dark-primary">
              Error al Cargar Empresa
            </h2>
            <p className="mb-4 text-text-dark-secondary">{error || 'Empresa no encontrada'}</p>
            <Button
              type="button"
              content={
                <>
                  <FontAwesomeIcon icon={faArrowLeft} className="mr-2" />
                  Volver
                </>
              }
              callback={handleGoBack}
              className="bg-accent-cyan px-4 py-2 text-sm text-dark-primary hover:bg-accent-cyan-hover"
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="font-body min-h-screen bg-dark-primary py-8 sm:py-12 lg:py-16">
      <div className="container mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="mb-2 flex items-center text-3xl font-bold text-text-dark-primary">
              {empresa.logoUrl ? (
                <img
                  src={empresa.logoUrl}
                  alt={`Logo ${empresa.nombre}`}
                  className="mr-3 h-10 w-10 rounded object-cover"
                  onError={(e) => {
                    (e.target as HTMLImageElement).style.display = 'none';
                  }}
                />
              ) : (
                <FontAwesomeIcon icon={faBuilding} className="mr-3 text-accent-cyan" />
              )}
              {empresa.nombre}
            </h1>
            <p className="text-text-dark-secondary">{empresa.razonSocial}</p>
          </div>
          <div className="flex gap-2">
            <Button
              type="button"
              content={
                <>
                  <FontAwesomeIcon icon={faEdit} className="mr-2" />
                  Editar
                </>
              }
              callback={handleEdit}
              className="bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover"
            />
            <Button
              type="button"
              content={
                <>
                  <FontAwesomeIcon icon={faArrowLeft} className="mr-2" />
                  Volver
                </>
              }
              callback={handleGoBack}
              className="bg-dark-hover hover:bg-dark-hover-strong text-text-dark-secondary"
            />
          </div>
        </div>

        {/* Contenido principal */}
        <div className="grid gap-8 lg:grid-cols-3">
          {/* Información principal */}
          <div className="lg:col-span-2">
            <div className="rounded-xl bg-dark-surface p-6 shadow-card-dark">
              <h2 className="mb-6 flex items-center text-xl font-semibold text-text-dark-primary">
                <FontAwesomeIcon icon={faBuilding} className="mr-2 text-accent-cyan" />
                Información de la Empresa
              </h2>

              <div className="space-y-6">
                {/* Información básica */}
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-sm font-medium text-text-dark-secondary">
                      <FontAwesomeIcon icon={faBuilding} className="mr-2 text-accent-cyan" />
                      Nombre
                    </label>
                    <p className="rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-3 text-text-dark-primary">
                      {empresa.nombre}
                    </p>
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-text-dark-secondary">
                      <FontAwesomeIcon icon={faIdCard} className="mr-2 text-accent-cyan" />
                      CUIL
                    </label>
                    <p className="rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-3 text-text-dark-primary">
                      {empresa.cuil}
                    </p>
                  </div>
                </div>

                {/* Razón Social */}
                <div>
                  <label className="mb-1 block text-sm font-medium text-text-dark-secondary">
                    <FontAwesomeIcon icon={faBuilding} className="mr-2 text-accent-cyan" />
                    Razón Social
                  </label>
                  <p className="rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-3 text-text-dark-primary">
                    {empresa.razonSocial}
                  </p>
                </div>

                {/* Información de contacto */}
                <div className="grid gap-4 sm:grid-cols-2">
                  {empresa.email && (
                    <div>
                      <label className="mb-1 block text-sm font-medium text-text-dark-secondary">
                        <FontAwesomeIcon icon={faEnvelope} className="mr-2 text-accent-cyan" />
                        Email
                      </label>
                      <p className="rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-3 text-text-dark-primary">
                        <a
                          href={`mailto:${empresa.email}`}
                          className="text-accent-cyan hover:text-accent-cyan-hover"
                        >
                          {empresa.email}
                        </a>
                      </p>
                    </div>
                  )}
                  {empresa.telefono && (
                    <div>
                      <label className="mb-1 block text-sm font-medium text-text-dark-secondary">
                        <FontAwesomeIcon icon={faPhone} className="mr-2 text-accent-cyan" />
                        Teléfono
                      </label>
                      <p className="rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-3 text-text-dark-primary">
                        <a
                          href={`tel:${empresa.telefono}`}
                          className="text-accent-cyan hover:text-accent-cyan-hover"
                        >
                          {empresa.telefono}
                        </a>
                      </p>
                    </div>
                  )}
                </div>

                {/* Sitio Web */}
                {empresa.sitioWeb && (
                  <div>
                    <label className="mb-1 block text-sm font-medium text-text-dark-secondary">
                      <FontAwesomeIcon icon={faGlobe} className="mr-2 text-accent-cyan" />
                      Sitio Web
                    </label>
                    <p className="rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-3 text-text-dark-primary">
                      <a
                        href={empresa.sitioWeb}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-accent-cyan hover:text-accent-cyan-hover"
                      >
                        {empresa.sitioWeb}
                      </a>
                    </p>
                  </div>
                )}

                {/* Logo URL */}
                {empresa.logoUrl && (
                  <div>
                    <label className="mb-1 block text-sm font-medium text-text-dark-secondary">
                      <FontAwesomeIcon icon={faImage} className="mr-2 text-accent-cyan" />
                      Logo
                    </label>
                    <div className="flex items-center gap-4 rounded-lg border border-border-dark-subtle bg-dark-primary p-4">
                      <img
                        src={empresa.logoUrl}
                        alt={`Logo ${empresa.nombre}`}
                        className="h-16 w-16 rounded object-cover"
                        onError={(e) => {
                          (e.target as HTMLImageElement).style.display = 'none';
                        }}
                      />
                      <a
                        href={empresa.logoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-accent-cyan hover:text-accent-cyan-hover"
                      >
                        Ver imagen completa
                      </a>
                    </div>
                  </div>
                )}

                {/* Descripción */}
                {empresa.descripcion && (
                  <div>
                    <label className="mb-1 block text-sm font-medium text-text-dark-secondary">
                      <FontAwesomeIcon icon={faAlignLeft} className="mr-2 text-accent-cyan" />
                      Descripción
                    </label>
                    <p className="rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-3 text-text-dark-primary">
                      {empresa.descripcion}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Panel lateral */}
          <div className="space-y-6">
            {/* Estadísticas */}
            <div className="rounded-xl bg-dark-surface p-6 shadow-card-dark">
              <h3 className="mb-4 flex items-center text-lg font-semibold text-text-dark-primary">
                <FontAwesomeIcon icon={faStore} className="mr-2 text-accent-cyan" />
                Sucursales
              </h3>
              <div className="text-center">
                <div className="text-3xl font-bold text-accent-cyan">
                  {empresa.cantidadSucursales || 0}
                </div>
                <p className="text-sm text-text-dark-secondary">Sucursales registradas</p>
                <Button
                  type="button"
                  content={
                    <>
                      <FontAwesomeIcon icon={faStore} className="mr-2" />
                      Ver Sucursales
                    </>
                  }
                  callback={handleViewSucursales}
                  className="mt-3 w-full bg-accent-cyan px-3 py-2 text-sm text-dark-primary hover:bg-accent-cyan-hover"
                />
              </div>
            </div>

            {/* Información del sistema */}
            <div className="rounded-xl bg-dark-surface p-6 shadow-card-dark">
              <h3 className="mb-4 flex items-center text-lg font-semibold text-text-dark-primary">
                <FontAwesomeIcon icon={faCalendarAlt} className="mr-2 text-accent-cyan" />
                Información del Sistema
              </h3>
              <div className="space-y-3">
                <div>
                  <p className="text-xs text-text-dark-secondary">Fecha de registro</p>
                  <p className="text-sm text-text-dark-primary">
                    {new Date(empresa.createdAt).toLocaleDateString('es-ES', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                    })}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-text-dark-secondary">Última actualización</p>
                  <p className="text-sm text-text-dark-primary">
                    {new Date(empresa.updatedAt).toLocaleDateString('es-ES', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                    })}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EmpresaDetail;
