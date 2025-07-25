import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUser } from '../../context/UserProvider';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faBuilding,
  faEdit,
  faPlus,
  faEnvelope,
  faPhone,
  faGlobe,
  faIdCard,
  faStore,
  faExclamationTriangle,
} from '@fortawesome/free-solid-svg-icons';
import { MoonLoader } from 'react-spinners';
import EmpresaService from '../../API/Requests/EmpresaRequests/EmpresaService';
import { EmpresaDto } from '../../Interfaces/ABM/Empresa';
import { Button } from '../Botones/Button';
import { notify } from '../Toast/ToastAlert';

const DashboardEmpresaInfo: React.FC = () => {
  const navigate = useNavigate();
  const { userRole } = useUser();
  const [empresa, setEmpresa] = useState<EmpresaDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Verificar si el usuario puede editar empresa (solo admin)
  const canEditEmpresa = userRole === 'administrador';

  useEffect(() => {
    fetchEmpresaInfo();
  }, []);

  const fetchEmpresaInfo = async () => {
    setIsLoading(true);
    setError(null);
    try {
      console.log('🔍 Intentando cargar empresa principal...');
      const empresaData = await EmpresaService.getEmpresaPrincipal();
      console.log('✅ Empresa principal cargada:', empresaData);
      setEmpresa(empresaData);
    } catch (err: any) {
      console.error('❌ Error completo al cargar empresa:', {
        error: err,
        response: err?.response,
        data: err?.response?.data,
        status: err?.response?.status,
        message: err?.message,
      });

      let errorMessage = 'Error al cargar empresa';

      // Verificar si es un error de conexión con el backend
      if (err?.code === 'ERR_NETWORK' || err?.message?.includes('Network Error') || !err?.response) {
        errorMessage = 'Backend no disponible. Asegúrate de que el servidor esté ejecutándose en http://localhost:3000';
      } else if (err?.response?.status === 404) {
        errorMessage = 'No se encontró ninguna empresa registrada en el sistema';
      } else if (err?.response?.data?.message) {
        errorMessage = err.response.data.message;
      } else if (err?.message) {
        errorMessage = err.message;
      }

      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const handleEditEmpresa = () => {
    if (empresa) {
      navigate(`/employee/ABM/Empresas/edit/${empresa.id}`);
    }
  };

  const handleViewEmpresas = () => {
    navigate('/employee/ABM/Empresas');
  };

  const handleCreateEmpresa = () => {
    navigate('/employee/ABM/Empresas/newRegister');
  };

  if (isLoading) {
    return (
      <div className="rounded-xl bg-dark-surface p-6 shadow-card-dark">
        <div className="flex items-center justify-center py-8">
          <MoonLoader size={40} color="#00E0FF" />
          <p className="ml-3 text-text-dark-secondary">Cargando información...</p>
        </div>
      </div>
    );
  }

  if (error || !empresa) {
    return (
      <div className="rounded-xl bg-dark-surface p-6 shadow-card-dark">
        <div className="mb-4 flex items-center">
          <FontAwesomeIcon icon={faBuilding} className="mr-3 text-2xl text-accent-cyan" />
          <h2 className="text-xl font-bold text-text-dark-primary">Información de Empresa</h2>
        </div>

        {error && (
          <div className="mb-4 rounded-lg bg-red-500/20 p-4 text-center">
            <FontAwesomeIcon icon={faExclamationTriangle} className="mb-2 text-2xl text-red-400" />
            <p className="text-sm text-red-300">{error}</p>
          </div>
        )}

        {!empresa && !error && (
          <div className="mb-4 rounded-lg bg-amber-500/20 p-4 text-center">
            <FontAwesomeIcon
              icon={faExclamationTriangle}
              className="mb-2 text-2xl text-amber-400"
            />
            <p className="text-sm text-amber-300">No se encontró información de empresa</p>
          </div>
        )}

        {canEditEmpresa && (
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              type="button"
              content={
                <>
                  <FontAwesomeIcon icon={faPlus} className="mr-2" />
                  Crear Empresa
                </>
              }
              callback={handleCreateEmpresa}
              className="bg-accent-green hover:bg-accent-green-hover flex-1 px-3 py-2 text-sm text-dark-primary"
            />
            <Button
              type="button"
              content={
                <>
                  <FontAwesomeIcon icon={faBuilding} className="mr-2" />
                  Ver Todas
                </>
              }
              callback={handleViewEmpresas}
              className="bg-dark-hover hover:bg-dark-hover-strong flex-1 px-3 py-2 text-sm text-text-dark-secondary"
            />
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="rounded-xl bg-dark-surface p-6 shadow-card-dark">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center">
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
            <FontAwesomeIcon icon={faBuilding} className="mr-3 text-2xl text-accent-cyan" />
          )}
          <h2 className="text-xl font-bold text-text-dark-primary">Información de Empresa</h2>
        </div>
        <Button
          type="button"
          content={<FontAwesomeIcon icon={faEdit} />}
          callback={handleEditEmpresa}
          className="rounded-lg p-2 text-accent-cyan hover:bg-dark-primary/50"
          title="Editar Empresa"
        />
      </div>

      <div className="space-y-4">
        {/* Información principal */}
        <div>
          <h3 className="text-lg font-semibold text-text-dark-primary">{empresa.nombre}</h3>
          <p className="text-sm text-text-dark-secondary">{empresa.razonSocial}</p>
        </div>

        {/* CUIL */}
        <div className="flex items-center text-sm">
          <FontAwesomeIcon icon={faIdCard} className="mr-2 text-accent-cyan" />
          <span className="text-text-dark-secondary">CUIL:</span>
          <span className="ml-1 text-text-dark-primary">{empresa.cuil}</span>
        </div>

        {/* Contacto */}
        <div className="space-y-2">
          {empresa.email && (
            <div className="flex items-center text-sm">
              <FontAwesomeIcon icon={faEnvelope} className="mr-2 text-accent-cyan" />
              <a
                href={`mailto:${empresa.email}`}
                className="text-accent-cyan hover:text-accent-cyan-hover"
              >
                {empresa.email}
              </a>
            </div>
          )}
          {empresa.telefono && (
            <div className="flex items-center text-sm">
              <FontAwesomeIcon icon={faPhone} className="mr-2 text-accent-cyan" />
              <a
                href={`tel:${empresa.telefono}`}
                className="text-accent-cyan hover:text-accent-cyan-hover"
              >
                {empresa.telefono}
              </a>
            </div>
          )}
          {empresa.sitioWeb && (
            <div className="flex items-center text-sm">
              <FontAwesomeIcon icon={faGlobe} className="mr-2 text-accent-cyan" />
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

        {/* Sucursales */}
        <div className="flex items-center justify-between rounded-lg bg-dark-primary/30 p-3">
          <div className="flex items-center">
            <FontAwesomeIcon icon={faStore} className="mr-2 text-accent-cyan" />
            <span className="text-sm text-text-dark-secondary">Sucursales:</span>
          </div>
          <span className="text-lg font-semibold text-text-dark-primary">
            {empresa.cantidadSucursales || 0}
          </span>
        </div>

        {/* Descripción si existe */}
        {empresa.descripcion && (
          <div>
            <p className="text-sm text-text-dark-secondary">{empresa.descripcion}</p>
          </div>
        )}

        {/* Botones de acción - Solo para administradores */}
        {canEditEmpresa && (
          <div className="flex flex-col gap-2 pt-2 sm:flex-row">
            <Button
              type="button"
              content={
                <>
                  <FontAwesomeIcon icon={faEdit} className="mr-2" />
                  Editar
                </>
              }
              callback={handleEditEmpresa}
              className="flex-1 bg-accent-cyan px-3 py-2 text-sm text-dark-primary hover:bg-accent-cyan-hover"
            />
            <Button
              type="button"
              content={
                <>
                  <FontAwesomeIcon icon={faBuilding} className="mr-2" />
                  Gestionar
                </>
              }
              callback={handleViewEmpresas}
              className="bg-dark-hover hover:bg-dark-hover-strong flex-1 px-3 py-2 text-sm text-text-dark-secondary"
            />
          </div>
        )}

        {/* Mensaje informativo para empleados */}
        {!canEditEmpresa && (
          <div className="rounded-lg bg-blue-500/20 p-3 text-center">
            <FontAwesomeIcon icon={faBuilding} className="mb-2 text-blue-400" />
            <p className="text-xs text-blue-300">Solo tienes permisos de lectura para la información de empresa</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default DashboardEmpresaInfo;
