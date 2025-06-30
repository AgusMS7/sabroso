import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faSave,
  faArrowLeft,
  faBuilding,
  faClock,
  faMapMarkerAlt,
  faTag,
  faToggleOn,
} from '@fortawesome/free-solid-svg-icons';

import SucursalService from '../../../API/Requests/SucursalRequests/SucursalService';
import {
  CreateSucursalDto,
  UpdateSucursalDto,
  SucursalDto,
} from '../../../Interfaces/ABM/Sucursal';
import { Button } from '../../Botones/Button';
import { notify } from '../../Toast/ToastAlert';
import { MoonLoader } from 'react-spinners';

interface FormData {
  // Sucursal data only
  nombre: string;
  horarioApertura: string;
  horarioCierre: string;
  activa: boolean;
  empresaId: string;
}

const initialFormData: FormData = {
  nombre: '',
  horarioApertura: '08:00',
  horarioCierre: '22:00',
  activa: true,
  empresaId: '',
};

const SucursalAddOrUpdate = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [formData, setFormData] = useState<FormData>(initialFormData);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [empresaInfo, setEmpresaInfo] = useState<{ id: string; nombre: string } | null>(null);
  const [sucursal, setSucursal] = useState<any>(null); // Store sucursal data for edit mode

  // Cargar datos iniciales
  useEffect(() => {
    const fetchInitialData = async () => {
      setIsLoadingData(true);
      try {
        console.log('🔄 Cargando datos iniciales...');

        // Cargar información de la empresa
        const empresaResponse = await fetch('http://localhost:3000/api/empresa/info');
        const empresa = await empresaResponse.json();
        console.log('✅ Empresa cargada:', empresa);

        setEmpresaInfo(empresa);
        setFormData((prev) => ({ ...prev, empresaId: empresa.id }));

        // Si es edición, cargar datos de la sucursal
        if (id) {
          const sucursalData = await SucursalService.getSucursalById(id);
          console.log('🔍 Sucursal cargada para editar:', sucursalData);

          setSucursal(sucursalData); // Store for later use
          setFormData({
            nombre: sucursalData.nombre || '',
            horarioApertura: sucursalData.horarioApertura?.substring(0, 5) || '08:00',
            horarioCierre: sucursalData.horarioCierre?.substring(0, 5) || '22:00',
            activa: sucursalData.activa ?? true,
            empresaId: empresa.id,
          });
        }
      } catch (error: any) {
        console.error('❌ Error cargando datos iniciales:', error);
        const errorMessage =
          error?.response?.data?.message || error?.message || 'Error al cargar datos';
        notify(`Error al cargar los datos: ${errorMessage}`, 'error');
      } finally {
        setIsLoadingData(false);
      }
    };

    fetchInitialData();
  }, [id]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;

    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked;
      setFormData((prev) => ({ ...prev, [name]: checked }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const validateForm = (): boolean => {
    // Validar campos de sucursal
    if (!formData.nombre.trim()) {
      notify('El nombre de la sucursal es requerido', 'error');
      return false;
    }
    if (!formData.horarioApertura) {
      notify('El horario de apertura es requerido', 'error');
      return false;
    }
    if (!formData.horarioCierre) {
      notify('El horario de cierre es requerido', 'error');
      return false;
    }
    if (formData.horarioApertura >= formData.horarioCierre) {
      notify('El horario de apertura debe ser anterior al de cierre', 'error');
      return false;
    }

    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) return;

    setIsLoading(true);
    try {
      // Preparar datos de sucursal - usar domicilio existente de la sucursal actual
      // En un sistema real, esto se manejaría con un formulario de domicilio separado
      let domicilioId: string;

      if (id && sucursal?.domicilio?.id) {
        // Si estamos editando y ya tiene domicilio, usar ese
        domicilioId = sucursal.domicilio.id;
      } else {
        // Para nueva sucursal, usar un domicilio por defecto (esto es temporal)
        // En un sistema real, aquí se crearía un nuevo domicilio
        domicilioId = '84c9fee3-aeff-4803-b87d-b5f27bc1fb10'; // ID de domicilio existente en la BD
      }

      const sucursalData: CreateSucursalDto | UpdateSucursalDto = {
        nombre: formData.nombre.trim(),
        horarioApertura: formData.horarioApertura + ':00', // Add seconds
        horarioCierre: formData.horarioCierre + ':00', // Add seconds
        activa: formData.activa,
        empresaId: formData.empresaId,
        domicilioId: domicilioId,
      };

      console.log('🚀 Datos preparados para envío:', {
        sucursalData,
        isEditing: !!id,
      });

      if (id) {
        // Actualizar
        await SucursalService.updateSucursal(id, sucursalData);
        notify('Sucursal actualizada exitosamente', 'success');
      } else {
        // Crear
        await SucursalService.createSucursal(sucursalData as CreateSucursalDto);
        notify('Sucursal creada exitosamente', 'success');
      }

      navigate('/employee/ABM/Sucursales');
    } catch (error: any) {
      console.error('❌ Error al guardar sucursal:', error);

      let errorMessage = 'Error desconocido al guardar sucursal';
      if (error?.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error?.response?.data) {
        errorMessage =
          typeof error.response.data === 'string'
            ? error.response.data
            : JSON.stringify(error.response.data);
      } else if (error?.message) {
        errorMessage = error.message;
      }

      notify(`Error al guardar sucursal: ${errorMessage}`, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoBack = () => {
    navigate('/employee/ABM/Sucursales');
  };

  if (isLoadingData) {
    return (
      <div className="flex h-96 flex-col items-center justify-center rounded-xl bg-dark-surface p-8 shadow-card-dark">
        <MoonLoader size={50} color="#00E0FF" />
        <p className="mt-4 text-text-dark-secondary">Cargando datos...</p>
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
              <FontAwesomeIcon icon={faBuilding} className="mr-3 text-accent-cyan" />
              {id ? 'Editar Sucursal' : 'Nueva Sucursal'}
            </h1>
            <p className="text-text-dark-secondary">
              Complete los datos para {id ? 'actualizar la' : 'crear una nueva'} sucursal.
            </p>
          </div>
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

        {/* Formulario */}
        <div className="rounded-xl bg-dark-surface p-6 shadow-card-dark">
          <form onSubmit={handleSubmit} className="space-y-8">
            {/* Información de la sucursal */}
            <div>
              <h2 className="mb-4 flex items-center text-xl font-semibold text-text-dark-primary">
                <FontAwesomeIcon icon={faBuilding} className="mr-2 text-accent-cyan" />
                Información de la Sucursal
              </h2>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                {/* Nombre */}
                <div className="lg:col-span-2">
                  <label
                    htmlFor="nombre"
                    className="mb-2 block text-sm font-medium text-text-dark-secondary"
                  >
                    <FontAwesomeIcon icon={faTag} className="mr-2 text-accent-cyan" />
                    Nombre de la Sucursal *
                  </label>
                  <input
                    type="text"
                    id="nombre"
                    name="nombre"
                    value={formData.nombre}
                    onChange={handleInputChange}
                    className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-3 text-text-dark-primary outline-none transition-all focus:ring-2 focus:ring-accent-cyan"
                    placeholder="Ej: Sucursal Centro"
                    required
                  />
                </div>

                {/* Horario apertura */}
                <div>
                  <label
                    htmlFor="horarioApertura"
                    className="mb-2 block text-sm font-medium text-text-dark-secondary"
                  >
                    <FontAwesomeIcon icon={faClock} className="mr-2 text-accent-cyan" />
                    Horario de Apertura *
                  </label>
                  <input
                    type="time"
                    id="horarioApertura"
                    name="horarioApertura"
                    value={formData.horarioApertura}
                    onChange={handleInputChange}
                    className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-3 text-text-dark-primary outline-none transition-all focus:ring-2 focus:ring-accent-cyan"
                    required
                  />
                </div>

                {/* Horario cierre */}
                <div>
                  <label
                    htmlFor="horarioCierre"
                    className="mb-2 block text-sm font-medium text-text-dark-secondary"
                  >
                    <FontAwesomeIcon icon={faClock} className="mr-2 text-accent-cyan" />
                    Horario de Cierre *
                  </label>
                  <input
                    type="time"
                    id="horarioCierre"
                    name="horarioCierre"
                    value={formData.horarioCierre}
                    onChange={handleInputChange}
                    className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-3 text-text-dark-primary outline-none transition-all focus:ring-2 focus:ring-accent-cyan"
                    required
                  />
                </div>

                {/* Estado activa */}
                <div className="lg:col-span-2">
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      name="activa"
                      checked={formData.activa}
                      onChange={handleInputChange}
                      className="mr-3 h-5 w-5 rounded border border-border-dark-subtle bg-dark-primary text-accent-cyan focus:ring-2 focus:ring-accent-cyan"
                    />
                    <FontAwesomeIcon icon={faToggleOn} className="mr-2 text-accent-cyan" />
                    <span className="text-text-dark-primary">Sucursal activa</span>
                  </label>
                </div>

                {/* Empresa info (read-only) */}
                {empresaInfo && (
                  <div className="lg:col-span-2">
                    <label className="mb-2 block text-sm font-medium text-text-dark-secondary">
                      <FontAwesomeIcon icon={faBuilding} className="mr-2 text-accent-cyan" />
                      Empresa
                    </label>
                    <div className="rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-3 text-text-dark-primary">
                      {empresaInfo.nombre}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Información sobre dirección */}
            <div className="rounded-lg border border-blue-500/20 bg-blue-500/10 p-4">
              <h3 className="mb-2 flex items-center text-sm font-medium text-blue-400">
                <FontAwesomeIcon icon={faMapMarkerAlt} className="mr-2" />
                Dirección de la Sucursal
              </h3>

              {id && sucursal?.domicilio ? (
                <div className="text-xs text-blue-300">
                  <p className="font-medium">Dirección actual:</p>
                  <p>
                    {sucursal.domicilio.calle} {sucursal.domicilio.numero}
                    {sucursal.domicilio.numeroVivienda && ` - ${sucursal.domicilio.numeroVivienda}`}
                    {sucursal.domicilio.pisoVivienda && ` Piso ${sucursal.domicilio.pisoVivienda}`}
                  </p>
                  <p>
                    {sucursal.domicilio.localidad} (CP: {sucursal.domicilio.codigoPostal})
                  </p>
                  <p className="mt-2 text-yellow-300">
                    ⚠️ La edición de direcciones estará disponible en una versión futura.
                  </p>
                </div>
              ) : (
                <div className="text-xs text-blue-300">
                  <p>
                    📍 Para nuevas sucursales se asignará automáticamente una dirección por defecto.
                  </p>
                  <p className="mt-2">
                    La gestión completa de direcciones estará disponible en una versión futura del
                    sistema.
                  </p>
                </div>
              )}
            </div>

            {/* Botones */}
            <div className="flex flex-col gap-4 border-t border-border-dark-subtle pt-6 sm:flex-row">
              <Button
                type="submit"
                content={
                  isLoading ? (
                    <>
                      <MoonLoader size={16} color="#000" className="mr-2" />
                      {id ? 'Actualizando...' : 'Creando...'}
                    </>
                  ) : (
                    <>
                      <FontAwesomeIcon icon={faSave} className="mr-2" />
                      {id ? 'Actualizar Sucursal' : 'Crear Sucursal'}
                    </>
                  )
                }
                disabled={isLoading}
                className="flex-1 bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none"
              />
              <Button
                type="button"
                content={
                  <>
                    <FontAwesomeIcon icon={faArrowLeft} className="mr-2" />
                    Cancelar
                  </>
                }
                callback={handleGoBack}
                disabled={isLoading}
                className="bg-dark-hover hover:bg-dark-hover-strong flex-1 text-text-dark-secondary disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none"
              />
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default SucursalAddOrUpdate;
