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
import EmpresaService from '../../../API/Requests/EmpresaRequests/EmpresaService';
import {
  CreateSucursalDto,
  UpdateSucursalDto,
} from '../../../Interfaces/ABM/Sucursal';
import { Button } from '../../Botones/Button';
import { notify } from '../../Toast/ToastAlert';
import { MoonLoader } from 'react-spinners';

interface FormData {
  // Sucursal data
  nombre: string;
  horarioApertura: string;
  horarioCierre: string;
  activa: boolean;
  empresaId: string;
  // Domicilio data
  calle: string;
  numero: number | string;
  codigoPostal: string;
  localidad: string;
  numeroDpto?: number | string;
  pisoDpto?: number | string;
}

const initialFormData: FormData = {
  nombre: '',
  horarioApertura: '08:00',
  horarioCierre: '22:00',
  activa: true,
  empresaId: '',
  calle: '',
  numero: '',
  codigoPostal: '5500',
  localidad: 'Mendoza',
  numeroDpto: '',
  pisoDpto: '',
};

const SucursalAddOrUpdate = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [formData, setFormData] = useState<FormData>(initialFormData);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [empresaInfo, setEmpresaInfo] = useState<{ id: string; nombre: string } | null>(null);


  // Cargar datos iniciales
  useEffect(() => {
    const fetchInitialData = async () => {
      setIsLoadingData(true);
      try {
        console.log('🔄 Cargando datos iniciales...');

        // Cargar información de la empresa
        const empresa = await EmpresaService.getEmpresaInfo();
        console.log('✅ Empresa cargada:', empresa);

        setEmpresaInfo(empresa);
        setFormData((prev) => ({ ...prev, empresaId: empresa.id }));

        // Si es edición, cargar datos de la sucursal
        if (id) {
          const sucursalData = await SucursalService.getSucursalById(id);
          console.log('🔍 Sucursal cargada para editar:', sucursalData);

          // Los datos se cargan directamente en el formulario
          setFormData({
            nombre: sucursalData.nombre || '',
            horarioApertura: sucursalData.horarioApertura?.substring(0, 5) || '08:00',
            horarioCierre: sucursalData.horarioCierre?.substring(0, 5) || '22:00',
            activa: sucursalData.activa ?? true,
            empresaId: empresa.id,
            // Datos del domicilio
            calle: sucursalData.domicilio?.calle || '',
            numero: sucursalData.domicilio?.numero || '',
            codigoPostal: sucursalData.domicilio?.codigoPostal || '5500',
            localidad: sucursalData.domicilio?.localidad || 'Mendoza',
            numeroDpto: sucursalData.domicilio?.numeroDpto || '',
            pisoDpto: sucursalData.domicilio?.pisoDpto || '',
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
    } else if (name === 'numero' || name === 'numeroDpto' || name === 'pisoDpto') {
      // Manejar campos numéricos
      const numericValue = value === '' ? '' : parseInt(value, 10);
      setFormData((prev) => ({ ...prev, [name]: numericValue }));
    } else if (name === 'codigoPostal') {
      // Validación especial para código postal: solo números y máximo 4 caracteres
      const sanitizedValue = value.replace(/[^0-9]/g, '').slice(0, 4);
      setFormData((prev) => ({ ...prev, [name]: sanitizedValue }));

      // Mostrar advertencia visual si excede el límite
      if (value.length > 4) {
        console.warn('⚠️ Código postal truncado a 4 dígitos:', sanitizedValue);
      }
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const validateForm = (): boolean => {
    // Validar campos de sucursal
    if (!formData.nombre.trim()) {
      notify('⚠️ El nombre de la sucursal es requerido', 'error');
      return false;
    }

    if (formData.nombre.trim().length < 3) {
      notify('⚠️ El nombre de la sucursal debe tener al menos 3 caracteres', 'error');
      return false;
    }

    if (!formData.horarioApertura) {
      notify('⚠️ El horario de apertura es requerido', 'error');
      return false;
    }

    if (!formData.horarioCierre) {
      notify('⚠️ El horario de cierre es requerido', 'error');
      return false;
    }

    if (formData.horarioApertura >= formData.horarioCierre) {
      notify('⚠️ El horario de apertura debe ser anterior al de cierre', 'error');
      return false;
    }

    // Validar campos de domicilio
    if (!formData.calle.trim()) {
      notify('⚠️ La calle es requerida', 'error');
      return false;
    }

    if (formData.calle.trim().length < 3) {
      notify('⚠️ La calle debe tener al menos 3 caracteres', 'error');
      return false;
    }

    if (!formData.numero || formData.numero === '') {
      notify('⚠️ El número de la dirección es requerido', 'error');
      return false;
    }

    // Validar que el número solo contenga caracteres válidos
    const numeroStr = formData.numero.toString();
    if (!/^[0-9]+[a-zA-Z]?$/.test(numeroStr)) {
      notify('⚠️ El número debe ser numérico, opcionalmente seguido de una letra (ej: 123, 123A)', 'error');
      return false;
    }

    if (!formData.codigoPostal.trim()) {
      notify('⚠️ El código postal es requerido', 'error');
      return false;
    }

    // VALIDACIÓN CRÍTICA: Código postal debe ser exactamente 4 dígitos
    const codigoPostalTrimmed = formData.codigoPostal.trim();
    if (!/^\d{4}$/.test(codigoPostalTrimmed)) {
      notify('⚠️ CRITICAL: El código postal debe ser exactamente 4 dígitos numéricos (ej: 5500)', 'error');
      return false;
    }

    if (!formData.localidad.trim()) {
      notify('⚠️ La localidad es requerida', 'error');
      return false;
    }

    if (formData.localidad.trim().length < 2) {
      notify('⚠️ La localidad debe tener al menos 2 caracteres', 'error');
      return false;
    }

    // Validar campos opcionales si están presentes
    if (formData.numeroDpto !== undefined && formData.numeroDpto !== '' && formData.numeroDpto !== null) {
      const dpto = typeof formData.numeroDpto === 'string' ? parseInt(formData.numeroDpto, 10) : formData.numeroDpto;
      if (isNaN(dpto) || dpto < 1 || dpto > 9999) {
        notify('⚠️ El número de departamento debe ser un número entre 1 y 9999', 'error');
        return false;
      }
    }

    if (formData.pisoDpto !== undefined && formData.pisoDpto !== '' && formData.pisoDpto !== null) {
      const piso = typeof formData.pisoDpto === 'string' ? parseInt(formData.pisoDpto, 10) : formData.pisoDpto;
      if (isNaN(piso) || piso < 1 || piso > 100) {
        notify('⚠️ El número de piso debe ser un número entre 1 y 100', 'error');
        return false;
      }
    }

    // Validación final de datos antes del envío
    console.log('✅ Validación exitosa - Datos a enviar:', {
      nombre: formData.nombre.trim(),
      codigoPostal: formData.codigoPostal.trim(),
      codigoPostalLength: formData.codigoPostal.trim().length,
      numero: formData.numero.toString(),
      calle: formData.calle.trim(),
      localidad: formData.localidad.trim()
    });

    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) return;

    setIsLoading(true);
    try {
      // Preparar datos del domicilio embebido
      const domicilioData = {
        calle: formData.calle.trim(),
        numero: formData.numero.toString(),
        codigoPostal: formData.codigoPostal.trim(),
        localidad: formData.localidad.trim(),
        numeroDpto:
          formData.numeroDpto && formData.numeroDpto !== ''
            ? typeof formData.numeroDpto === 'string'
              ? parseInt(formData.numeroDpto, 10)
              : formData.numeroDpto
            : undefined,
        pisoDpto:
          formData.pisoDpto && formData.pisoDpto !== ''
            ? typeof formData.pisoDpto === 'string'
              ? parseInt(formData.pisoDpto, 10)
              : formData.pisoDpto
            : undefined,
      };

      const sucursalData: CreateSucursalDto | UpdateSucursalDto = {
        nombre: formData.nombre.trim(),
        horarioApertura: formData.horarioApertura + ':00', // Add seconds
        horarioCierre: formData.horarioCierre + ':00', // Add seconds
        activa: formData.activa,
        empresaId: formData.empresaId,
        domicilio: domicilioData,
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

      navigate('/employee/ABM/Sucursales', {
        state: { refresh: true, timestamp: Date.now() },
      });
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
                    minLength={3}
                    maxLength={100}
                    title="El nombre debe tener entre 3 y 100 caracteres"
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

            {/* Dirección de la sucursal */}
            <div>
              <h2 className="mb-4 flex items-center text-xl font-semibold text-text-dark-primary">
                <FontAwesomeIcon icon={faMapMarkerAlt} className="mr-2 text-accent-cyan" />
                Dirección de la Sucursal
              </h2>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                {/* Calle */}
                <div>
                  <label
                    htmlFor="calle"
                    className="mb-2 block text-sm font-medium text-text-dark-secondary"
                  >
                    <FontAwesomeIcon icon={faMapMarkerAlt} className="mr-2 text-accent-cyan" />
                    Calle *
                  </label>
                  <input
                    type="text"
                    id="calle"
                    name="calle"
                    value={formData.calle}
                    onChange={handleInputChange}
                    className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-3 text-text-dark-primary outline-none transition-all focus:ring-2 focus:ring-accent-cyan"
                    placeholder="Ej: Av. San Martín"
                    required
                    minLength={3}
                    maxLength={200}
                    title="La calle debe tener entre 3 y 200 caracteres"
                  />
                </div>

                {/* Número */}
                <div>
                  <label
                    htmlFor="numero"
                    className="mb-2 block text-sm font-medium text-text-dark-secondary"
                  >
                    <FontAwesomeIcon icon={faMapMarkerAlt} className="mr-2 text-accent-cyan" />
                    Número *
                  </label>
                  <input
                    type="number"
                    id="numero"
                    name="numero"
                    value={formData.numero}
                    onChange={handleInputChange}
                    className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-3 text-text-dark-primary outline-none transition-all focus:ring-2 focus:ring-accent-cyan"
                    placeholder="1234"
                    required
                    min="1"
                  />
                </div>

                {/* Código Postal */}
                <div>
                  <label
                    htmlFor="codigoPostal"
                    className="mb-2 block text-sm font-medium text-text-dark-secondary"
                  >
                    <FontAwesomeIcon icon={faMapMarkerAlt} className="mr-2 text-accent-cyan" />
                    Código Postal *
                  </label>
                  <input
                    type="text"
                    id="codigoPostal"
                    name="codigoPostal"
                    value={formData.codigoPostal}
                    onChange={handleInputChange}
                    className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-3 text-text-dark-primary outline-none transition-all focus:ring-2 focus:ring-accent-cyan"
                    placeholder="5500"
                    required
                    maxLength={4}
                    minLength={4}
                    pattern="[0-9]{4}"
                    title="El código postal debe ser exactamente 4 dígitos numéricos"
                  />
                  <p className="mt-1 text-xs text-text-dark-secondary">
                    ⚠️ IMPORTANTE: Debe ser exactamente 4 dígitos (ej: 5500)
                  </p>
                </div>

                {/* Localidad */}
                <div>
                  <label
                    htmlFor="localidad"
                    className="mb-2 block text-sm font-medium text-text-dark-secondary"
                  >
                    <FontAwesomeIcon icon={faMapMarkerAlt} className="mr-2 text-accent-cyan" />
                    Localidad *
                  </label>
                  <input
                    type="text"
                    id="localidad"
                    name="localidad"
                    value={formData.localidad}
                    onChange={handleInputChange}
                    className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-3 text-text-dark-primary outline-none transition-all focus:ring-2 focus:ring-accent-cyan"
                    placeholder="Mendoza"
                    required
                    minLength={2}
                    maxLength={100}
                    title="La localidad debe tener entre 2 y 100 caracteres"
                  />
                </div>

                {/* Piso (opcional) */}
                <div>
                  <label
                    htmlFor="pisoDpto"
                    className="mb-2 block text-sm font-medium text-text-dark-secondary"
                  >
                    <FontAwesomeIcon icon={faMapMarkerAlt} className="mr-2 text-accent-cyan" />
                    Piso (opcional)
                  </label>
                  <input
                    type="number"
                    id="pisoDpto"
                    name="pisoDpto"
                    value={formData.pisoDpto}
                    onChange={handleInputChange}
                    className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-3 text-text-dark-primary outline-none transition-all focus:ring-2 focus:ring-accent-cyan"
                    placeholder="1"
                    min="1"
                    max="100"
                    title="El piso debe ser un número entre 1 y 100"
                  />
                </div>

                {/* Departamento (opcional) */}
                <div>
                  <label
                    htmlFor="numeroDpto"
                    className="mb-2 block text-sm font-medium text-text-dark-secondary"
                  >
                    <FontAwesomeIcon icon={faMapMarkerAlt} className="mr-2 text-accent-cyan" />
                    Departamento (opcional)
                  </label>
                  <input
                    type="number"
                    id="numeroDpto"
                    name="numeroDpto"
                    value={formData.numeroDpto}
                    onChange={handleInputChange}
                    className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-3 text-text-dark-primary outline-none transition-all focus:ring-2 focus:ring-accent-cyan"
                    placeholder="101"
                    min="1"
                    max="9999"
                    title="El número de departamento debe ser un número entre 1 y 9999"
                  />
                </div>
              </div>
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
