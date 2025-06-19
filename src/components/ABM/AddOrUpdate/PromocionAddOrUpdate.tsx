import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faSave,
  faArrowLeft,
  faImage,
  faTimes,
  faTag,
  faCalendarAlt,
  faClock,
  faDollarSign,
  faMapMarkerAlt,
  faList,
  faInfoCircle,
  faToggleOn,
  faCheck,
  faSearch,
  faUtensils,
  faEye,
  faPlus,
  faMinus
} from '@fortawesome/free-solid-svg-icons';

import { CreatePromocionDto, UpdatePromocionDto, PromocionDto } from '../../../Interfaces/ABM/Promocion';
import { SucursalDto } from '../../../Interfaces/ABM/Sucursal';
import { ArticuloManufacturadoDto } from '../../../Interfaces/ABM/ArticuloManufacturado';
import PromocionService from '../../../API/Requests/PromocionRequests/PromocionService';
import SucursalService from '../../../API/Requests/SucursalRequests/SucursalService';
import { articuloManufacturadoService } from '../../../API/Services/ArticuloManufacturadoService';
import { Button } from '../../Botones/Button';
import { notify } from '../../Toast/ToastAlert';
import { MoonLoader } from 'react-spinners';
import { formatDateToInputTypeDate } from '../../../Utils/DateUtils';

// Función auxiliar para convertir formato de hora de HH:mm:ss a HH:mm para inputs
const formatHourForInput = (hora: string): string => {
  if (!hora) return '';
  // Si tiene segundos (HH:mm:ss), remover los segundos
  if (hora.includes(':') && hora.split(':').length === 3) {
    return hora.substring(0, 5); // Retorna solo HH:mm
  }
  // Si ya está en formato HH:mm, devolver tal como está
  return hora;
};

// Función auxiliar para convertir formato de hora de HH:mm a HH:mm:ss
const formatHourForBackend = (hora: string): string => {
  if (!hora) return '';
  // Si ya tiene segundos, devolver tal como está
  if (hora.includes(':') && hora.split(':').length === 3) {
    return hora;
  }
  // Si solo tiene HH:mm, agregar :00 para los segundos
  return hora + ':00';
};

interface FormData extends Omit<CreatePromocionDto, 'urlImagen'> {
  imagen?: File | null;
  urlImagen?: string;
}

const initialFormData: FormData = {
  denominacion: '',
  fechaDesde: '',
  fechaHasta: '',
  horaDesde: '00:00',
  horaHasta: '23:59',
  descripcion: '',
  precioPromocional: undefined,
  tipoPromocion: 'PRECIO_FIJO',
  sucursalId: '',
  detalles: [],
  articulosIds: [], // Mantener para retrocompatibilidad
  imagen: null,
  urlImagen: ''
};

export const PromocionAddOrUpdate = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [formData, setFormData] = useState<FormData>(initialFormData);
  const [sucursales, setSucursales] = useState<SucursalDto[]>([]);
  const [articulosManufacturados, setArticulosManufacturados] = useState<ArticuloManufacturadoDto[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [searchArticulos, setSearchArticulos] = useState('');
  const [showAllArticulos, setShowAllArticulos] = useState(false);

  // Cargar datos iniciales
  useEffect(() => {
    const fetchInitialData = async () => {
      setIsLoadingData(true);
      try {
        // Cargar sucursales y artículos en paralelo
        const [articulosResponse, sucursalesResponse] = await Promise.all([
          articuloManufacturadoService.getArticulos({ limit: 500, activo: true }),
          SucursalService.getSucursales({ limit: 500, activa: true })
        ]);

        // Configurar sucursales
        if (sucursalesResponse && sucursalesResponse.data && Array.isArray(sucursalesResponse.data)) {
          setSucursales(sucursalesResponse.data);
        } else if (Array.isArray(sucursalesResponse)) {
          setSucursales(sucursalesResponse);
        } else {
          setSucursales([]);
          console.warn('No se pudieron cargar las sucursales');
        }
        
        // Configurar artículos manufacturados
        if (articulosResponse && articulosResponse.data && Array.isArray(articulosResponse.data)) {
          setArticulosManufacturados(articulosResponse.data);
        } else if (Array.isArray(articulosResponse)) {
          setArticulosManufacturados(articulosResponse);
        } else {
          setArticulosManufacturados([]);
        }

        // Si es edición, cargar datos de la promoción
        if (id) {
          const promocion = await PromocionService.getPromocionById(id);
          setFormData({
            denominacion: promocion.denominacion,
            fechaDesde: formatDateToInputTypeDate(promocion.fechaDesde),
            fechaHasta: formatDateToInputTypeDate(promocion.fechaHasta),
            horaDesde: formatHourForInput(promocion.horaDesde),
            horaHasta: formatHourForInput(promocion.horaHasta),
            descripcion: promocion.descripcion || '',
            precioPromocional: promocion.precioPromocional,
            tipoPromocion: promocion.tipoPromocion,
            sucursalId: promocion.sucursal.id,
            detalles: promocion.detalles ? promocion.detalles.map(d => ({
              articuloManufacturadoId: d.articulo.id,
              cantidad: d.cantidad
            })) : [],
            articulosIds: promocion.articulos ? promocion.articulos.map(a => a.id) : [],
            imagen: null,
            urlImagen: promocion.urlImagen || ''
          });

          if (promocion.urlImagen) {
            setImagePreview(promocion.urlImagen);
          }
        }
      } catch (error) {
        console.error('Error cargando datos iniciales:', error);
        notify('Error al cargar los datos necesarios', 'error');
      } finally {
        setIsLoadingData(false);
      }
    };

    fetchInitialData();
  }, [id]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handlePrecioChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setFormData(prev => ({
      ...prev,
      precioPromocional: value === '' ? undefined : parseFloat(value)
    }));
  };

  // Nueva función para manejar detalles con cantidad
  const handleDetalleToggle = (articuloId: string) => {
    setFormData(prev => {
      const currentDetalles = prev.detalles || [];
      const existingDetalle = currentDetalles.find(d => d.articuloManufacturadoId === articuloId);
      
      if (existingDetalle) {
        // Si ya existe, lo eliminamos
        return {
          ...prev,
          detalles: currentDetalles.filter(d => d.articuloManufacturadoId !== articuloId)
        };
      } else {
        // Si no existe, lo agregamos con cantidad 1
        return {
          ...prev,
          detalles: [...currentDetalles, { articuloManufacturadoId: articuloId, cantidad: 1 }]
        };
      }
    });
  };

  // Función para actualizar la cantidad de un detalle
  const handleCantidadChange = (articuloId: string, cantidad: number) => {
    if (cantidad <= 0) {
      // Si la cantidad es 0 o menos, eliminar el detalle
      handleDetalleToggle(articuloId);
      return;
    }

    setFormData(prev => {
      const currentDetalles = prev.detalles || [];
      return {
        ...prev,
        detalles: currentDetalles.map(d => 
          d.articuloManufacturadoId === articuloId 
            ? { ...d, cantidad }
            : d
        )
      };
    });
  };

  // Función legacy para retrocompatibilidad
  const handleArticuloToggle = (articuloId: string) => {
    setFormData(prev => {
      const currentIds = prev.articulosIds || [];
      const isSelected = currentIds.includes(articuloId);
      
      return {
        ...prev,
        articulosIds: isSelected
          ? currentIds.filter(id => id !== articuloId)
          : [...currentIds, articuloId]
      };
    });
  };

  const filteredArticulos = articulosManufacturados.filter(articulo =>
    articulo.denominacion.toLowerCase().includes(searchArticulos.toLowerCase()) ||
    articulo.descripcion?.toLowerCase().includes(searchArticulos.toLowerCase())
  );

  const displayedArticulos = showAllArticulos ? filteredArticulos : filteredArticulos.slice(0, 6);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setFormData(prev => ({
        ...prev,
        imagen: file,
        urlImagen: ''
      }));

      // Crear preview
      const reader = new FileReader();
      reader.onload = (e) => {
        setImagePreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUrlImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const url = e.target.value;
    setFormData(prev => ({
      ...prev,
      urlImagen: url,
      imagen: null
    }));

    if (url) {
      setImagePreview(url);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const removeImage = () => {
    setFormData(prev => ({
      ...prev,
      imagen: null,
      urlImagen: ''
    }));
    setImagePreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const validateForm = (): boolean => {
    if (!formData.denominacion.trim()) {
      notify('La denominación es requerida', 'error');
      return false;
    }
    if (!formData.fechaDesde) {
      notify('La fecha desde es requerida', 'error');
      return false;
    }
    if (!formData.fechaHasta) {
      notify('La fecha hasta es requerida', 'error');
      return false;
    }
    if (!formData.horaDesde) {
      notify('La hora desde es requerida', 'error');
      return false;
    }
    if (!formData.horaHasta) {
      notify('La hora hasta es requerida', 'error');
      return false;
    }
    if (!formData.sucursalId || formData.sucursalId === '00000000-0000-0000-0000-000000000000') {
      notify('Debe seleccionar una sucursal válida', 'error');
      return false;
    }
    if (new Date(formData.fechaDesde) > new Date(formData.fechaHasta)) {
      notify('La fecha desde no puede ser posterior a la fecha hasta', 'error');
      return false;
    }
    if (formData.fechaDesde === formData.fechaHasta && formData.horaDesde >= formData.horaHasta) {
      notify('En el mismo día, la hora desde debe ser anterior a la hora hasta', 'error');
      return false;
    }
    return true;
  };



  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) return;

    setIsLoading(true);
    try {
      const submitData: CreatePromocionDto | UpdatePromocionDto = {
        denominacion: formData.denominacion.trim(),
        fechaDesde: formData.fechaDesde,
        fechaHasta: formData.fechaHasta,
        horaDesde: formatHourForBackend(formData.horaDesde),
        horaHasta: formatHourForBackend(formData.horaHasta),
        descripcion: formData.descripcion?.trim() || undefined,
        precioPromocional: formData.precioPromocional,
        tipoPromocion: formData.tipoPromocion,
        sucursalId: formData.sucursalId,
        detalles: formData.detalles && formData.detalles.length > 0 ? formData.detalles : undefined,
        articulosIds: formData.articulosIds && formData.articulosIds.length > 0 ? formData.articulosIds : undefined, // Mantener para retrocompatibilidad
        urlImagen: formData.urlImagen?.trim() || undefined
      };

      console.log('🚀 Frontend - Datos preparados para envío:', {
        ...submitData,
        detalles: submitData.detalles?.map(d => `${d.articuloManufacturadoId} x${d.cantidad}`),
        articulosIds: submitData.articulosIds
      });

      if (id) {
        // Actualizar
        if (formData.imagen) {
          await PromocionService.updatePromocionWithImage(id, submitData, formData.imagen);
        } else {
          await PromocionService.updatePromocion(id, submitData);
        }
        notify('Promoción actualizada exitosamente', 'success');
      } else {
        // Crear
        if (formData.imagen) {
          await PromocionService.createPromocionWithImage(submitData as CreatePromocionDto, formData.imagen);
        } else {
          await PromocionService.createPromocion(submitData as CreatePromocionDto);
        }
        notify('Promoción creada exitosamente', 'success');
      }

      navigate('/employee/ABM/Promociones');
    } catch (error) {
      console.error('Error al guardar promoción:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoBack = () => {
    navigate('/employee/ABM/Promociones');
  };

  if (isLoadingData) {
    return (
      <div className="flex flex-col items-center justify-center h-96 bg-dark-surface rounded-xl shadow-card-dark p-8">
        <MoonLoader size={50} color="#00E0FF" />
        <p className="mt-4 text-text-dark-secondary">Cargando datos...</p>
      </div>
    );
  }

  return (
    <div className="bg-dark-primary py-8 sm:py-12 lg:py-16 min-h-screen font-body">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-4xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-text-dark-primary mb-2 flex items-center">
              <FontAwesomeIcon icon={faTag} className="mr-3 text-accent-cyan" />
              {id ? 'Editar Promoción' : 'Nueva Promoción'}
            </h1>
            <p className="text-text-dark-secondary">
              Complete los datos para {id ? 'actualizar la' : 'crear una nueva'} promoción.
            </p>
          </div>
          <Button
            type="button"
            content={<><FontAwesomeIcon icon={faArrowLeft} className="mr-2" />Volver</>}
            callback={handleGoBack}
            className="bg-dark-hover text-text-dark-secondary hover:bg-dark-hover-strong"
          />
        </div>

        {/* Formulario */}
        <div className="bg-dark-surface rounded-xl shadow-card-dark p-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Información básica */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Denominación */}
              <div className="lg:col-span-2">
                <label htmlFor="denominacion" className="block text-sm font-medium text-text-dark-secondary mb-2">
                  <FontAwesomeIcon icon={faTag} className="mr-2 text-accent-cyan" />
                  Denominación *
                </label>
                <input
                  type="text"
                  id="denominacion"
                  name="denominacion"
                  value={formData.denominacion}
                  onChange={handleInputChange}
                  className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-3 text-text-dark-primary outline-none focus:ring-2 focus:ring-accent-cyan transition-all"
                  placeholder="Ej: Combo 2x1 en Hamburguesas"
                  required
                />
              </div>

              {/* Fecha desde */}
              <div>
                <label htmlFor="fechaDesde" className="block text-sm font-medium text-text-dark-secondary mb-2">
                  <FontAwesomeIcon icon={faCalendarAlt} className="mr-2 text-accent-cyan" />
                  Fecha Desde *
                </label>
                <input
                  type="date"
                  id="fechaDesde"
                  name="fechaDesde"
                  value={formData.fechaDesde}
                  onChange={handleInputChange}
                  className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-3 text-text-dark-primary outline-none focus:ring-2 focus:ring-accent-cyan transition-all"
                  required
                />
              </div>

              {/* Fecha hasta */}
              <div>
                <label htmlFor="fechaHasta" className="block text-sm font-medium text-text-dark-secondary mb-2">
                  <FontAwesomeIcon icon={faCalendarAlt} className="mr-2 text-accent-cyan" />
                  Fecha Hasta *
                </label>
                <input
                  type="date"
                  id="fechaHasta"
                  name="fechaHasta"
                  value={formData.fechaHasta}
                  onChange={handleInputChange}
                  className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-3 text-text-dark-primary outline-none focus:ring-2 focus:ring-accent-cyan transition-all"
                  required
                />
              </div>

              {/* Hora desde */}
              <div>
                <label htmlFor="horaDesde" className="block text-sm font-medium text-text-dark-secondary mb-2">
                  <FontAwesomeIcon icon={faClock} className="mr-2 text-accent-cyan" />
                  Hora Desde *
                </label>
                <input
                  type="time"
                  id="horaDesde"
                  name="horaDesde"
                  value={formData.horaDesde}
                  onChange={handleInputChange}
                  className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-3 text-text-dark-primary outline-none focus:ring-2 focus:ring-accent-cyan transition-all"
                  required
                />
              </div>

              {/* Hora hasta */}
              <div>
                <label htmlFor="horaHasta" className="block text-sm font-medium text-text-dark-secondary mb-2">
                  <FontAwesomeIcon icon={faClock} className="mr-2 text-accent-cyan" />
                  Hora Hasta *
                </label>
                <input
                  type="time"
                  id="horaHasta"
                  name="horaHasta"
                  value={formData.horaHasta}
                  onChange={handleInputChange}
                  className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-3 text-text-dark-primary outline-none focus:ring-2 focus:ring-accent-cyan transition-all"
                  required
                />
              </div>

              {/* Tipo de promoción */}
              <div>
                <label htmlFor="tipoPromocion" className="block text-sm font-medium text-text-dark-secondary mb-2">
                  <FontAwesomeIcon icon={faToggleOn} className="mr-2 text-accent-cyan" />
                  Tipo de Promoción *
                </label>
                <select
                  id="tipoPromocion"
                  name="tipoPromocion"
                  value={formData.tipoPromocion}
                  onChange={handleInputChange}
                  className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-3 text-text-dark-primary outline-none focus:ring-2 focus:ring-accent-cyan transition-all"
                  required
                >
                  <option value="DESCUENTO">Descuento</option>
                  <option value="PRECIO_FIJO">Precio Fijo</option>
                </select>
              </div>

              {/* Precio promocional */}
              <div>
                <label htmlFor="precioPromocional" className="block text-sm font-medium text-text-dark-secondary mb-2">
                  <FontAwesomeIcon icon={faDollarSign} className="mr-2 text-accent-cyan" />
                  Precio Promocional
                </label>
                <input
                  type="number"
                  id="precioPromocional"
                  name="precioPromocional"
                  value={formData.precioPromocional || ''}
                  onChange={handlePrecioChange}
                  step="0.01"
                  min="0"
                  className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-3 text-text-dark-primary outline-none focus:ring-2 focus:ring-accent-cyan transition-all"
                  placeholder="0.00"
                />
              </div>

              {/* Sucursal */}
              <div className="lg:col-span-2">
                <label htmlFor="sucursalId" className="block text-sm font-medium text-text-dark-secondary mb-2">
                  <FontAwesomeIcon icon={faMapMarkerAlt} className="mr-2 text-accent-cyan" />
                  Sucursal *
                </label>
                <select
                  id="sucursalId"
                  name="sucursalId"
                  value={formData.sucursalId}
                  onChange={handleInputChange}
                  className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-3 text-text-dark-primary outline-none focus:ring-2 focus:ring-accent-cyan transition-all"
                  required
                >
                  <option value="">Seleccione una sucursal</option>
                  {sucursales.map((sucursal) => (
                    <option key={sucursal.id} value={sucursal.id}>
                      {sucursal.nombre}
                    </option>
                  ))}
                </select>
                {sucursales.length === 0 && (
                  <p className="text-xs text-accent-red mt-1">
                    No hay sucursales disponibles. Verifique que existan sucursales activas.
                  </p>
                )}
              </div>
            </div>

            {/* Descripción */}
            <div>
              <label htmlFor="descripcion" className="block text-sm font-medium text-text-dark-secondary mb-2">
                <FontAwesomeIcon icon={faInfoCircle} className="mr-2 text-accent-cyan" />
                Descripción
              </label>
              <textarea
                id="descripcion"
                name="descripcion"
                value={formData.descripcion}
                onChange={handleInputChange}
                rows={3}
                className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-3 text-text-dark-primary outline-none focus:ring-2 focus:ring-accent-cyan transition-all resize-none"
                placeholder="Descripción detallada de la promoción..."
              />
            </div>

            {/* Artículos */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <label className="block text-sm font-medium text-text-dark-secondary">
                  <FontAwesomeIcon icon={faUtensils} className="mr-2 text-accent-cyan" />
                  Artículos Manufacturados ({formData.detalles?.length || 0} productos, {formData.detalles?.reduce((total, detalle) => total + detalle.cantidad, 0) || 0} unidades)
                </label>
                <div className="flex items-center gap-2">
                  <div className="relative">
                    <FontAwesomeIcon 
                      icon={faSearch} 
                      className="absolute left-3 top-1/2 transform -translate-y-1/2 text-text-dark-secondary text-sm" 
                    />
                    <input
                      type="text"
                      placeholder="Buscar productos..."
                      value={searchArticulos}
                      onChange={(e) => setSearchArticulos(e.target.value)}
                      className="w-64 pl-10 pr-4 py-2 rounded-lg border border-border-dark-subtle bg-dark-primary text-text-dark-primary text-sm outline-none focus:ring-2 focus:ring-accent-cyan transition-all"
                    />
                  </div>
                </div>
              </div>

              {/* Grid de productos */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
                {displayedArticulos.map((articulo) => {
                  const detalleExistente = formData.detalles?.find(d => d.articuloManufacturadoId === articulo.id);
                  const isSelected = !!detalleExistente;
                  const cantidad = detalleExistente?.cantidad || 0;
                  
                  return (
                    <div
                      key={articulo.id}
                      className={`relative rounded-xl border-2 transition-all duration-300 hover:shadow-xl hover:-translate-y-1 ${
                        isSelected
                          ? 'border-accent-cyan bg-accent-cyan/10 shadow-xl shadow-accent-cyan/20 scale-105'
                          : 'border-border-dark-subtle bg-dark-surface hover:border-accent-cyan/50 hover:shadow-lg'
                      }`}
                    >
                      {/* Controles de cantidad */}
                      <div className="absolute top-3 right-3 flex items-center gap-2">
                        {isSelected ? (
                          <div className="flex items-center gap-1 bg-accent-cyan/20 backdrop-blur-sm rounded-lg px-2 py-1">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleCantidadChange(articulo.id, cantidad - 1);
                              }}
                              className="w-6 h-6 rounded-full bg-red-500 hover:bg-red-600 text-white text-xs flex items-center justify-center transition-colors"
                            >
                              <FontAwesomeIcon icon={faMinus} />
                            </button>
                            <span className="text-sm font-semibold text-text-dark-primary px-2 min-w-[24px] text-center">
                              {cantidad}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleCantidadChange(articulo.id, cantidad + 1);
                              }}
                              className="w-6 h-6 rounded-full bg-green-500 hover:bg-green-600 text-white text-xs flex items-center justify-center transition-colors"
                            >
                              <FontAwesomeIcon icon={faPlus} />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDetalleToggle(articulo.id);
                            }}
                            className="w-8 h-8 rounded-full border-2 border-border-dark-subtle hover:border-accent-cyan hover:bg-accent-cyan/10 flex items-center justify-center transition-all"
                          >
                            <FontAwesomeIcon icon={faPlus} className="text-text-dark-secondary hover:text-accent-cyan text-sm" />
                          </button>
                        )}
                      </div>

                      <div className="p-4">
                        {/* Imagen del producto */}
                        <div className="aspect-video mb-3 rounded-lg overflow-hidden bg-dark-surface border border-border-dark-subtle">
                          {articulo.urlImagen ? (
                            <img
                              src={articulo.urlImagen}
                              alt={articulo.denominacion}
                              className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                              onError={(e) => {
                                // Si la imagen falla al cargar, mostrar el ícono por defecto
                                (e.target as HTMLImageElement).style.display = 'none';
                                (e.target as HTMLImageElement).nextElementSibling?.classList.remove('hidden');
                              }}
                            />
                          ) : null}
                          <div className={`w-full h-full flex flex-col items-center justify-center ${articulo.urlImagen ? 'hidden' : ''}`}>
                            <FontAwesomeIcon 
                              icon={faUtensils} 
                              className="text-3xl text-text-dark-secondary/30 mb-2" 
                            />
                            <span className="text-xs text-text-dark-secondary/50 text-center px-2">
                              Sin imagen
                            </span>
                          </div>
                        </div>

                        {/* Información del producto */}
                        <div className="space-y-2">
                          <h3 className="font-semibold text-text-dark-primary text-sm line-clamp-2">
                            {articulo.denominacion}
                          </h3>
                          
                          {articulo.descripcion && (
                            <p className="text-xs text-text-dark-secondary line-clamp-2">
                              {articulo.descripcion}
                            </p>
                          )}

                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-1">
                              <FontAwesomeIcon icon={faDollarSign} className="text-green-400 text-xs" />
                              <span className="font-mono text-sm font-medium text-text-dark-primary">
                                {(() => {
                                  const precio = Number(articulo.precioVenta || 0);
                                  return isNaN(precio) ? '0.00' : precio.toFixed(2);
                                })()}
                              </span>
                            </div>
                            
                            {articulo.tiempoEstimadoCocina && (
                              <div className="flex items-center gap-1">
                                <FontAwesomeIcon icon={faClock} className="text-accent-cyan text-xs" />
                                <span className="text-xs text-text-dark-secondary">
                                  {articulo.tiempoEstimadoCocina}min
                                </span>
                              </div>
                            )}
                          </div>

                          {/* Costo (opcional, para información interna) */}
                          {articulo.costo && (
                            <div className="text-xs text-text-dark-secondary">
                              Costo: ${(() => {
                                const costo = Number(articulo.costo || 0);
                                return isNaN(costo) ? '0.00' : costo.toFixed(2);
                              })()}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Mostrar más/menos productos */}
              {filteredArticulos.length > 6 && (
                <div className="text-center">
                  <button
                    type="button"
                    onClick={() => setShowAllArticulos(!showAllArticulos)}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-dark-hover text-text-dark-secondary hover:bg-dark-hover-strong transition-colors text-sm"
                  >
                    <FontAwesomeIcon icon={faEye} />
                    {showAllArticulos 
                      ? `Mostrar menos (6 de ${filteredArticulos.length})` 
                      : `Ver todos (${filteredArticulos.length} productos)`
                    }
                  </button>
                </div>
              )}

              {/* Resumen de productos seleccionados */}
              {formData.detalles && formData.detalles.length > 0 && (
                <div className="mt-4 p-4 rounded-lg bg-accent-cyan/10 border border-accent-cyan/20">
                  <h4 className="text-sm font-medium text-text-dark-primary mb-2">
                    Productos en la promoción ({formData.detalles.length}):
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {formData.detalles.map(detalle => {
                      const articulo = articulosManufacturados.find(a => a.id === detalle.articuloManufacturadoId);
                      return articulo ? (
                        <span
                          key={detalle.articuloManufacturadoId}
                          className="inline-flex items-center gap-2 px-3 py-2 rounded-full bg-accent-cyan/20 text-xs text-text-dark-primary"
                        >
                          <span className="font-medium">{articulo.denominacion}</span>
                          <span className="bg-accent-cyan/30 px-2 py-1 rounded-full text-xs font-bold">
                            x{detalle.cantidad}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDetalleToggle(detalle.articuloManufacturadoId);
                            }}
                            className="ml-1 hover:text-red-400 transition-colors"
                          >
                            <FontAwesomeIcon icon={faTimes} />
                          </button>
                        </span>
                      ) : null;
                    })}
                  </div>
                  
                  {/* Total de artículos */}
                  <div className="mt-2 text-xs text-text-dark-secondary">
                    Total de artículos: {formData.detalles.reduce((total, detalle) => total + detalle.cantidad, 0)} unidades
                  </div>
                </div>
              )}

              {filteredArticulos.length === 0 && searchArticulos && (
                <div className="text-center py-8 text-text-dark-secondary">
                  <FontAwesomeIcon icon={faSearch} className="text-2xl mb-2 opacity-50" />
                  <p>No se encontraron productos que coincidan con "{searchArticulos}"</p>
                </div>
              )}

              {/* Mensaje si no hay artículos en absoluto */}
              {articulosManufacturados.length === 0 && !searchArticulos && (
                <div className="text-center py-8 text-text-dark-secondary">
                  <FontAwesomeIcon icon={faUtensils} className="text-2xl mb-2 opacity-50" />
                  <p>No hay artículos manufacturados disponibles</p>
                  <p className="text-sm mt-1">Verifique que el servidor backend esté funcionando en el puerto 3000</p>
                </div>
              )}
            </div>

            {/* Imagen */}
            <div>
              <label className="block text-sm font-medium text-text-dark-secondary mb-2">
                <FontAwesomeIcon icon={faImage} className="mr-2 text-accent-cyan" />
                Imagen de la Promoción
              </label>
              
              {/* Upload de archivo */}
              <div className="mb-4">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-3 text-text-dark-primary outline-none focus:ring-2 focus:ring-accent-cyan transition-all file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-accent-cyan file:text-dark-primary hover:file:bg-accent-cyan-hover"
                />
              </div>

              {/* O URL de imagen */}
              <div className="mb-4">
                <input
                  type="url"
                  value={formData.urlImagen}
                  onChange={handleUrlImageChange}
                  className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-3 text-text-dark-primary outline-none focus:ring-2 focus:ring-accent-cyan transition-all"
                  placeholder="O pega una URL de imagen..."
                />
              </div>

              {/* Preview de imagen */}
              {imagePreview && (
                <div className="relative inline-block">
                  <img
                    src={imagePreview}
                    alt="Preview"
                    className="max-w-xs max-h-48 rounded-lg border border-border-dark-subtle"
                  />
                  <button
                    type="button"
                    onClick={removeImage}
                    className="absolute -top-2 -right-2 bg-red-500 hover:bg-red-600 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs transition-colors"
                  >
                    <FontAwesomeIcon icon={faTimes} />
                  </button>
                </div>
              )}
            </div>

            {/* Botones */}
            <div className="flex flex-col sm:flex-row gap-4 pt-6 border-t border-border-dark-subtle">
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
                      {id ? 'Actualizar Promoción' : 'Crear Promoción'}
                    </>
                  )
                }
                disabled={isLoading}
                className="bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover disabled:opacity-50 disabled:cursor-not-allowed flex-1 sm:flex-none"
              />
              <Button
                type="button"
                content={<><FontAwesomeIcon icon={faArrowLeft} className="mr-2" />Cancelar</>}
                callback={handleGoBack}
                disabled={isLoading}
                className="bg-dark-hover text-text-dark-secondary hover:bg-dark-hover-strong disabled:opacity-50 disabled:cursor-not-allowed flex-1 sm:flex-none"
              />
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
