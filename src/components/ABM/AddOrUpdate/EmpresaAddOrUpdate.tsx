import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faSave,
  faArrowLeft,
  faBuilding,
  faEnvelope,
  faPhone,
  faGlobe,
  faIdCard,
  faTag,
  faImage,
  faAlignLeft,
} from '@fortawesome/free-solid-svg-icons';

import EmpresaService from '../../../API/Requests/EmpresaRequests/EmpresaService';
import { CreateEmpresaDto, UpdateEmpresaDto, EmpresaDto } from '../../../Interfaces/ABM/Empresa';
import { Button } from '../../Botones/Button';
import { notify } from '../../Toast/ToastAlert';
import { MoonLoader } from 'react-spinners';

interface FormData {
  nombre: string;
  razonSocial: string;
  cuil: string;
  email: string;
  telefono: string;
  sitioWeb: string;
  descripcion: string;
  logoUrl: string;
}

const initialFormData: FormData = {
  nombre: '',
  razonSocial: '',
  cuil: '',
  email: '',
  telefono: '',
  sitioWeb: '',
  descripcion: '',
  logoUrl: '',
};

const EmpresaAddOrUpdate = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [formData, setFormData] = useState<FormData>(initialFormData);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(true);

  // Cargar datos iniciales para edición
  useEffect(() => {
    const fetchInitialData = async () => {
      if (!id) {
        setIsLoadingData(false);
        return;
      }

      setIsLoadingData(true);
      try {
        console.log('🔄 Cargando datos de empresa para editar...');
        const empresaData = await EmpresaService.getEmpresaById(id);
        console.log('✅ Empresa cargada para editar:', empresaData);

        setFormData({
          nombre: empresaData.nombre || '',
          razonSocial: empresaData.razonSocial || '',
          cuil: empresaData.cuil || '',
          email: empresaData.email || '',
          telefono: empresaData.telefono || '',
          sitioWeb: empresaData.sitioWeb || '',
          descripcion: empresaData.descripcion || '',
          logoUrl: empresaData.logoUrl || '',
        });
      } catch (error: any) {
        console.error('❌ Error cargando datos de empresa:', error);
        const errorMessage =
          error?.response?.data?.message || error?.message || 'Error al cargar datos de empresa';
        notify(`Error al cargar los datos: ${errorMessage}`, 'error');
      } finally {
        setIsLoadingData(false);
      }
    };

    fetchInitialData();
  }, [id]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const validateForm = (): boolean => {
    // Validar campos requeridos
    if (!formData.nombre.trim()) {
      notify('El nombre de la empresa es requerido', 'error');
      return false;
    }
    if (!formData.razonSocial.trim()) {
      notify('La razón social es requerida', 'error');
      return false;
    }
    if (!formData.cuil.trim()) {
      notify('El CUIL es requerido', 'error');
      return false;
    }

    // Validar formato de CUIL (11 dígitos)
    const cuilPattern = /^\d{11}$/;
    if (!cuilPattern.test(formData.cuil.replace(/[-\s]/g, ''))) {
      notify('El CUIL debe tener 11 dígitos', 'error');
      return false;
    }

    // Validar email si se proporciona
    if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      notify('El formato del email no es válido', 'error');
      return false;
    }

    // Validar URL del sitio web si se proporciona
    if (formData.sitioWeb && !isValidUrl(formData.sitioWeb)) {
      notify('El formato del sitio web no es válido', 'error');
      return false;
    }

    // Validar URL del logo si se proporciona
    if (formData.logoUrl && !isValidUrl(formData.logoUrl)) {
      notify('El formato de la URL del logo no es válido', 'error');
      return false;
    }

    return true;
  };

  const isValidUrl = (string: string): boolean => {
    try {
      new URL(string);
      return true;
    } catch (_) {
      return false;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) return;

    setIsLoading(true);
    try {
      // Preparar datos para el backend - limpiar CUIL de guiones y espacios
      const empresaData: CreateEmpresaDto | UpdateEmpresaDto = {
        nombre: formData.nombre.trim(),
        razonSocial: formData.razonSocial.trim(),
        cuil: formData.cuil.replace(/[-\s]/g, ''), // Limpiar formato
        email: formData.email.trim() || undefined,
        telefono: formData.telefono.trim() || undefined,
        sitioWeb: formData.sitioWeb.trim() || undefined,
        descripcion: formData.descripcion.trim() || undefined,
        logoUrl: formData.logoUrl.trim() || undefined,
      };

      console.log('🚀 Datos preparados para envío:', {
        empresaData,
        isEditing: !!id,
      });

      if (id) {
        // Actualizar
        await EmpresaService.updateEmpresa(id, empresaData);
        notify('Empresa actualizada exitosamente', 'success');
      } else {
        // Crear
        await EmpresaService.createEmpresa(empresaData as CreateEmpresaDto);
        notify('Empresa creada exitosamente', 'success');
      }

      navigate('/employee/ABM/Empresas');
    } catch (error: any) {
      console.error('❌ Error al guardar empresa:', error);

      let errorMessage = 'Error desconocido al guardar empresa';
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

      notify(`Error al guardar empresa: ${errorMessage}`, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoBack = () => {
    navigate('/employee/ABM/Empresas');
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
              {id ? 'Editar Empresa' : 'Nueva Empresa'}
            </h1>
            <p className="text-text-dark-secondary">
              Complete los datos para {id ? 'actualizar la' : 'crear una nueva'} empresa.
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
            {/* Información básica */}
            <div>
              <h2 className="mb-4 flex items-center text-xl font-semibold text-text-dark-primary">
                <FontAwesomeIcon icon={faBuilding} className="mr-2 text-accent-cyan" />
                Información Básica
              </h2>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                {/* Nombre */}
                <div>
                  <label
                    htmlFor="nombre"
                    className="mb-2 block text-sm font-medium text-text-dark-secondary"
                  >
                    <FontAwesomeIcon icon={faTag} className="mr-2 text-accent-cyan" />
                    Nombre de la Empresa *
                  </label>
                  <input
                    type="text"
                    id="nombre"
                    name="nombre"
                    value={formData.nombre}
                    onChange={handleInputChange}
                    className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-3 text-text-dark-primary outline-none transition-all focus:ring-2 focus:ring-accent-cyan"
                    placeholder="Ej: El Buen Sabor"
                    required
                  />
                </div>

                {/* Razón Social */}
                <div>
                  <label
                    htmlFor="razonSocial"
                    className="mb-2 block text-sm font-medium text-text-dark-secondary"
                  >
                    <FontAwesomeIcon icon={faBuilding} className="mr-2 text-accent-cyan" />
                    Razón Social *
                  </label>
                  <input
                    type="text"
                    id="razonSocial"
                    name="razonSocial"
                    value={formData.razonSocial}
                    onChange={handleInputChange}
                    className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-3 text-text-dark-primary outline-none transition-all focus:ring-2 focus:ring-accent-cyan"
                    placeholder="Ej: El Buen Sabor S.A."
                    required
                  />
                </div>

                {/* CUIL */}
                <div>
                  <label
                    htmlFor="cuil"
                    className="mb-2 block text-sm font-medium text-text-dark-secondary"
                  >
                    <FontAwesomeIcon icon={faIdCard} className="mr-2 text-accent-cyan" />
                    CUIL *
                  </label>
                  <input
                    type="text"
                    id="cuil"
                    name="cuil"
                    value={formData.cuil}
                    onChange={handleInputChange}
                    className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-3 text-text-dark-primary outline-none transition-all focus:ring-2 focus:ring-accent-cyan"
                    placeholder="Ej: 30123456789"
                    required
                  />
                </div>

                {/* Email */}
                <div>
                  <label
                    htmlFor="email"
                    className="mb-2 block text-sm font-medium text-text-dark-secondary"
                  >
                    <FontAwesomeIcon icon={faEnvelope} className="mr-2 text-accent-cyan" />
                    Email
                  </label>
                  <input
                    type="email"
                    id="email"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-3 text-text-dark-primary outline-none transition-all focus:ring-2 focus:ring-accent-cyan"
                    placeholder="info@empresa.com"
                  />
                </div>

                {/* Teléfono */}
                <div>
                  <label
                    htmlFor="telefono"
                    className="mb-2 block text-sm font-medium text-text-dark-secondary"
                  >
                    <FontAwesomeIcon icon={faPhone} className="mr-2 text-accent-cyan" />
                    Teléfono
                  </label>
                  <input
                    type="tel"
                    id="telefono"
                    name="telefono"
                    value={formData.telefono}
                    onChange={handleInputChange}
                    className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-3 text-text-dark-primary outline-none transition-all focus:ring-2 focus:ring-accent-cyan"
                    placeholder="Ej: +54 261 123-4567"
                  />
                </div>

                {/* Sitio Web */}
                <div>
                  <label
                    htmlFor="sitioWeb"
                    className="mb-2 block text-sm font-medium text-text-dark-secondary"
                  >
                    <FontAwesomeIcon icon={faGlobe} className="mr-2 text-accent-cyan" />
                    Sitio Web
                  </label>
                  <input
                    type="url"
                    id="sitioWeb"
                    name="sitioWeb"
                    value={formData.sitioWeb}
                    onChange={handleInputChange}
                    className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-3 text-text-dark-primary outline-none transition-all focus:ring-2 focus:ring-accent-cyan"
                    placeholder="https://www.empresa.com"
                  />
                </div>

                {/* Logo URL */}
                <div className="lg:col-span-2">
                  <label
                    htmlFor="logoUrl"
                    className="mb-2 block text-sm font-medium text-text-dark-secondary"
                  >
                    <FontAwesomeIcon icon={faImage} className="mr-2 text-accent-cyan" />
                    URL del Logo
                  </label>
                  <input
                    type="url"
                    id="logoUrl"
                    name="logoUrl"
                    value={formData.logoUrl}
                    onChange={handleInputChange}
                    className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-3 text-text-dark-primary outline-none transition-all focus:ring-2 focus:ring-accent-cyan"
                    placeholder="https://ejemplo.com/logo.png"
                  />
                </div>

                {/* Descripción */}
                <div className="lg:col-span-2">
                  <label
                    htmlFor="descripcion"
                    className="mb-2 block text-sm font-medium text-text-dark-secondary"
                  >
                    <FontAwesomeIcon icon={faAlignLeft} className="mr-2 text-accent-cyan" />
                    Descripción
                  </label>
                  <textarea
                    id="descripcion"
                    name="descripcion"
                    rows={4}
                    value={formData.descripcion}
                    onChange={handleInputChange}
                    className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-3 text-text-dark-primary outline-none transition-all focus:ring-2 focus:ring-accent-cyan"
                    placeholder="Descripción de la empresa..."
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
                      {id ? 'Actualizar Empresa' : 'Crear Empresa'}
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

export default EmpresaAddOrUpdate;
