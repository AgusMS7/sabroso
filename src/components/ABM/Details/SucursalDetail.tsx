import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faArrowLeft,
  faEdit,
  faBuilding,
  faClock,
  faMapMarkerAlt,
  faToggleOn,
  faToggleOff,
} from '@fortawesome/free-solid-svg-icons';

import { SucursalDto } from '../../../Interfaces/ABM/Sucursal';
import SucursalService from '../../../API/Requests/SucursalRequests/SucursalService';
import { Button } from '../../Botones/Button';
import { notify } from '../../Toast/ToastAlert';
import { MoonLoader } from 'react-spinners';

const SucursalDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [sucursal, setSucursal] = useState<SucursalDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (id) {
      fetchSucursal(id);
    }
  }, [id]);

  const fetchSucursal = async (sucursalId: string) => {
    setIsLoading(true);
    try {
      const data = await SucursalService.getSucursalById(sucursalId);
      setSucursal(data);
    } catch (error) {
      console.error('Error al cargar sucursal:', error);
      notify('Error al cargar la sucursal', 'error');
      navigate('/employee/ABM/Sucursales');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoBack = () => {
    navigate('/employee/ABM/Sucursales');
  };

  const handleEdit = () => {
    navigate(`/employee/ABM/Sucursales/edit/${id}`);
  };

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-dark-primary">
        <MoonLoader color="#00d4ff" size={60} />
      </div>
    );
  }

  if (!sucursal) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-dark-primary text-text-dark-primary">
        <h2 className="mb-4 text-2xl font-bold">Sucursal no encontrada</h2>
        <Button
          type="button"
          content={
            <>
              <FontAwesomeIcon icon={faArrowLeft} className="mr-2" />
              Volver
            </>
          }
          callback={handleGoBack}
          className="bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover"
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-dark-primary p-6">
      <div className="mx-auto max-w-4xl">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Button
              type="button"
              content={<FontAwesomeIcon icon={faArrowLeft} />}
              callback={handleGoBack}
              className="hover:bg-dark-hover bg-dark-surface p-3 text-text-dark-secondary"
            />
            <div>
              <h1 className="flex items-center text-3xl font-bold text-text-dark-primary">
                <FontAwesomeIcon icon={faBuilding} className="mr-3 text-accent-cyan" />
                {sucursal.nombre}
              </h1>
              <div className="mt-2 flex items-center space-x-4">
                <span
                  className={`rounded-full px-3 py-1 text-sm font-medium ${
                    sucursal.activa
                      ? 'bg-green-500/20 text-green-400'
                      : 'bg-red-500/20 text-red-400'
                  }`}
                >
                  <FontAwesomeIcon
                    icon={sucursal.activa ? faToggleOn : faToggleOff}
                    className="mr-1"
                  />
                  {sucursal.activa ? 'Activa' : 'Inactiva'}
                </span>
              </div>
            </div>
          </div>

          <Button
            type="button"
            content={
              <>
                <FontAwesomeIcon icon={faEdit} className="mr-2" />
                Editar
              </>
            }
            callback={handleEdit}
            className="bg-blue-600 text-white hover:bg-blue-700"
          />
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Información de la sucursal */}
          <div className="rounded-lg bg-dark-surface p-6 shadow-card-dark">
            <h2 className="mb-4 flex items-center text-xl font-semibold text-text-dark-primary">
              <FontAwesomeIcon icon={faBuilding} className="mr-2 text-accent-cyan" />
              Información de la Sucursal
            </h2>

            <div className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-text-dark-secondary">
                  Nombre
                </label>
                <p className="rounded border border-border-dark-subtle bg-dark-primary px-3 py-2 text-text-dark-primary">
                  {sucursal.nombre}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-1 block text-sm font-medium text-text-dark-secondary">
                    Horario Apertura
                  </label>
                  <p className="rounded border border-border-dark-subtle bg-dark-primary px-3 py-2 text-text-dark-primary">
                    <FontAwesomeIcon icon={faClock} className="mr-2 text-accent-cyan" />
                    {sucursal.horarioApertura?.substring(0, 5) || 'N/A'}
                  </p>
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-text-dark-secondary">
                    Horario Cierre
                  </label>
                  <p className="rounded border border-border-dark-subtle bg-dark-primary px-3 py-2 text-text-dark-primary">
                    <FontAwesomeIcon icon={faClock} className="mr-2 text-accent-cyan" />
                    {sucursal.horarioCierre?.substring(0, 5) || 'N/A'}
                  </p>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-text-dark-secondary">
                  Empresa
                </label>
                <p className="rounded border border-border-dark-subtle bg-dark-primary px-3 py-2 text-text-dark-primary">
                  {sucursal.empresa?.nombre || 'N/A'}
                </p>
              </div>
            </div>
          </div>

          {/* Información del domicilio */}
          <div className="rounded-lg bg-dark-surface p-6 shadow-card-dark">
            <h2 className="mb-4 flex items-center text-xl font-semibold text-text-dark-primary">
              <FontAwesomeIcon icon={faMapMarkerAlt} className="mr-2 text-accent-cyan" />
              Dirección
            </h2>

            {sucursal.domicilio ? (
              <div className="space-y-4">
                <div>
                  <label className="mb-1 block text-sm font-medium text-text-dark-secondary">
                    Dirección
                  </label>
                  <p className="rounded border border-border-dark-subtle bg-dark-primary px-3 py-2 text-text-dark-primary">
                    {sucursal.domicilio.calle} {sucursal.domicilio.numero}
                    {sucursal.domicilio.numeroVivienda && ` - ${sucursal.domicilio.numeroVivienda}`}
                    {sucursal.domicilio.pisoVivienda && ` Piso ${sucursal.domicilio.pisoVivienda}`}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="mb-1 block text-sm font-medium text-text-dark-secondary">
                      Localidad
                    </label>
                    <p className="rounded border border-border-dark-subtle bg-dark-primary px-3 py-2 text-text-dark-primary">
                      {sucursal.domicilio.localidad}
                    </p>
                  </div>

                  <div>
                    <label className="mb-1 block text-sm font-medium text-text-dark-secondary">
                      Código Postal
                    </label>
                    <p className="rounded border border-border-dark-subtle bg-dark-primary px-3 py-2 text-text-dark-primary">
                      {sucursal.domicilio.codigoPostal}
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <p className="py-8 text-center text-text-dark-secondary">
                No hay información de dirección disponible
              </p>
            )}
          </div>
        </div>

        {/* Metadatos */}
        <div className="mt-6 rounded-lg bg-dark-surface p-6 shadow-card-dark">
          <h2 className="mb-4 text-xl font-semibold text-text-dark-primary">
            Información Adicional
          </h2>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-text-dark-secondary">
                Creado
              </label>
              <p className="text-sm text-text-dark-primary">
                {new Date(sucursal.createdAt).toLocaleString('es-AR')}
              </p>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-text-dark-secondary">
                Actualizado
              </label>
              <p className="text-sm text-text-dark-primary">
                {new Date(sucursal.updatedAt).toLocaleString('es-AR')}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SucursalDetail;
