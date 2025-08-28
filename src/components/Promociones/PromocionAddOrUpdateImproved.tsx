import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faSave, faArrowLeft, faTimes, faTag, faCalendarAlt, faClock, faDollarSign, faInfoCircle, faUtensils, faPlus, faMinus, faSearch, faPercent } from '@fortawesome/free-solid-svg-icons';

import { CreatePromocionDto } from '../../Interfaces/ABM/Promocion';
import { ArticuloManufacturadoDto } from '../../Interfaces/ABM/ArticuloManufacturado';
import { InsumosVendiblesService, InsumoVendibleParaProducto } from '../../API/Services/InsumosVendiblesService';
import PromocionService from '../../API/Requests/PromocionRequests/PromocionService';
import { articuloManufacturadoService } from '../../API/Services/ArticuloManufacturadoService';
import { Button } from '../Botones/Button';
import { notify } from '../Toast/ToastAlert';
import { MoonLoader } from 'react-spinners';
import { formatDateToInputTypeDate, formatDateForBackend } from '../../Utils/DateUtils';
import { PromocionSummaryPanel } from './PromocionSummaryPanel';
import { useSucursal } from '../../context/SucursalProvider';

// Función auxiliar para convertir formato de hora de HH:mm:ss a HH:mm para inputs
const formatHourForInput = (hora: string): string => {
  if (!hora) return '';
  if (hora.includes(':') && hora.split(':').length === 3) {
    return hora.substring(0, 5);
  }
  return hora;
};

// Función auxiliar para convertir formato de hora de HH:mm a HH:mm:ss
const formatHourForBackend = (hora: string): string => {
  if (!hora) return '';
  if (hora.includes(':') && hora.split(':').length === 3) {
    return hora;
  }
  return hora + ':00';
};

interface DetallePromocion {
  articuloManufacturadoId: string;
  cantidad: number;
}
interface DetalleInsumoPromocion {
  insumoId: string;
  cantidad: number;
}

interface FormData extends Omit<CreatePromocionDto, 'urlImagen' | 'sucursalId' | 'detalles'> {
  imagen?: File | null;
  urlImagen?: string;
  sucursalId?: string; // Se obtendrá automáticamente de la sucursal activa
  detalles: DetallePromocion[]; // solo manufacturados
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
  sucursalId: undefined,
  detalles: [],
  articulosIds: [],
  imagen: null,
  urlImagen: '',
};

export const PromocionAddOrUpdateImproved = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const copyId = searchParams.get('copy');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [formData, setFormData] = useState<FormData>(initialFormData);
  // Estado previo de promoción (eliminado por no usarse actualmente)
  const { sucursalActiva } = useSucursal();
  const [articulosManufacturados, setArticulosManufacturados] = useState<ArticuloManufacturadoDto[]>([]);
  const [insumosVendibles, setInsumosVendibles] = useState<InsumoVendibleParaProducto[]>([]);
  const [insumosSeleccionados, setInsumosSeleccionados] = useState<DetalleInsumoPromocion[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [searchArticulos, setSearchArticulos] = useState('');
  const [activeTab, setActiveTab] = useState<'MANUFACTURADOS' | 'INSUMOS'>('MANUFACTURADOS');

  // Get today's date for min attribute
  const today = new Date().toISOString().split('T')[0];

  // Cargar datos iniciales
  useEffect(() => {
    const fetchInitialData = async () => {
      setIsLoadingData(true);
      try {
        const articulosResponse = await articuloManufacturadoService.getArticulos({ limit: 100 });
        // Cargar insumos vendibles
        try {
          const insumosService = InsumosVendiblesService.getInstance();
            // toPromise deprecated en RxJS 7+, usar lastValueFrom si existiese; fallback simple
          const obs: any = insumosService.getInsumosVendiblesParaProductos();
          const insumosArray = (obs.toPromise ? await obs.toPromise() : []) as InsumoVendibleParaProducto[];
          setInsumosVendibles(insumosArray);
        } catch (err) {
          console.warn('No se pudieron cargar insumos vendibles:', err);
          setInsumosVendibles([]);
        }

        // Verificar que haya una sucursal activa
        if (!sucursalActiva) {
          notify('Debe seleccionar una sucursal antes de crear una promoción', 'error');
          navigate('/employee/ABM/Promociones');
          return;
        }

        // Configurar artículos manufacturados
        if (articulosResponse?.data && Array.isArray(articulosResponse.data)) {
          setArticulosManufacturados(articulosResponse.data);
        } else if (Array.isArray(articulosResponse)) {
          setArticulosManufacturados(articulosResponse);
        } else {
          setArticulosManufacturados([]);
        }

        // Si es edición o copia, cargar datos de la promoción
        const promocionId = id || copyId;
        if (promocionId) {
          const promocion = await PromocionService.getPromocionById(promocionId);
          // Nota: estado originalPromocion eliminado; si se requiere comparar cambios, reintroducir.

          // Formatear detalles
          const detallesManufacturados: DetallePromocion[] = (promocion.detalles || [])
            .filter(d => d.articuloManufacturado?.id)
            .map(d => ({ articuloManufacturadoId: d.articuloManufacturado!.id, cantidad: d.cantidad || 1 }));
          // Mapear insumos vendibles incluidos en la promoción (backend envía articuloInsumo)
          const detallesInsumos: DetalleInsumoPromocion[] = (promocion.detalles || [])
            .filter(d => (d as any).articuloInsumo?.id)
            .map(d => ({
              insumoId: (d as any).articuloInsumo.id as string,
              cantidad: (d as any).cantidad || 1
            }));
          setInsumosSeleccionados(detallesInsumos);

          // Verificar compatibilidad de sucursal al editar
          if (promocion.sucursal?.id && promocion.sucursal.id !== sucursalActiva.id) {
            notify(`Esta promoción pertenece a otra sucursal (${promocion.sucursal.nombre}). Solo puede editarse desde esa sucursal.`, 'error');
            navigate('/employee/ABM/Promociones');
            return;
          }

          const fechaDesdeFormatted = formatDateToInputTypeDate(promocion.fechaDesde);
          const fechaHastaFormatted = formatDateToInputTypeDate(promocion.fechaHasta);

          setFormData({
            denominacion: copyId
              ? `Copia de ${promocion.denominacion || ''}`
              : promocion.denominacion || '',
            fechaDesde: fechaDesdeFormatted,
            fechaHasta: fechaHastaFormatted,
            horaDesde: formatHourForInput(promocion.horaDesde),
            horaHasta: formatHourForInput(promocion.horaHasta),
            descripcion: promocion.descripcion || '',
            precioPromocional: promocion.precioPromocional,
            tipoPromocion: promocion.tipoPromocion || 'PRECIO_FIJO',
            sucursalId: sucursalActiva.id, // Usar siempre la sucursal activa
            detalles: detallesManufacturados,
            articulosIds: promocion.articulos ? promocion.articulos.map((a) => a.id) : [],
            imagen: null,
            urlImagen: promocion.urlImagen || '',
          });
        } else {
          // Para nuevas promociones, usar la sucursal activa
          setFormData(prev => ({
            ...prev,
            sucursalId: sucursalActiva.id
          }));
        }
      } catch (error: any) {
        console.error('Error cargando datos iniciales:', error);
        notify(`Error al cargar datos: ${error.message}`, 'error');
      } finally {
        setIsLoadingData(false);
      }
    };

    fetchInitialData();
  }, [id]);

  // Efecto para establecer la sucursal activa cuando cambie
  useEffect(() => {
    if (sucursalActiva && !id) {
      // Solo para nuevas promociones, establecer la sucursal activa
      setFormData(prev => ({
        ...prev,
        sucursalId: sucursalActiva.id
      }));
    }
  }, [sucursalActiva, id]);

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // Función removida - ya no manejamos selección manual de sucursales

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setFormData((prev) => ({ ...prev, imagen: file, urlImagen: '' }));
      const reader = new FileReader();
      reader.onload = () => setImagePreview(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const removeImage = () => {
    setFormData((prev) => ({ ...prev, imagen: null, urlImagen: '' }));
    setImagePreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleAddArticulo = (articulo: ArticuloManufacturadoDto) => {
  const existingIndex = formData.detalles.findIndex(d => d.articuloManufacturadoId === articulo.id);
    if (existingIndex >= 0) {
      const newDetalles = [...formData.detalles];
      newDetalles[existingIndex].cantidad += 1;
      setFormData(prev => ({ ...prev, detalles: newDetalles }));
    } else {
      setFormData(prev => ({ ...prev, detalles: [...prev.detalles, { articuloManufacturadoId: articulo.id, cantidad: 1, tipo: 'MANUFACTURADO' }] }));
    }
    notify(`${articulo.denominacion} agregado a la promoción`, 'success');
  };

  const handleAddInsumo = (insumo: InsumoVendibleParaProducto) => {
    const idx = insumosSeleccionados.findIndex(i => i.insumoId === insumo.id);
    if (idx >= 0) {
      const copia = [...insumosSeleccionados];
      copia[idx].cantidad += 1;
      setInsumosSeleccionados(copia);
    } else {
      setInsumosSeleccionados(prev => [...prev, { insumoId: insumo.id, cantidad: 1 }]);
    }
    notify(`${insumo.denominacion} agregado a la promoción`, 'success');
  };

  const handleRemoveArticulo = (articuloId: string) => {
    setFormData((prev) => ({
      ...prev,
      detalles: prev.detalles.filter((d) => d.articuloManufacturadoId !== articuloId),
    }));
  };

  // --- Insumos: gestión de cantidades ---
  const handleRemoveInsumo = (insumoId: string) => {
    setInsumosSeleccionados(prev => prev.filter(i => i.insumoId !== insumoId));
  };

  const handleInsumoQuantityChange = (insumoId: string, newQuantity: number) => {
    if (newQuantity <= 0) {
      handleRemoveInsumo(insumoId);
      return;
    }
    setInsumosSeleccionados(prev => prev.map(i => i.insumoId === insumoId ? { ...i, cantidad: newQuantity } : i));
  };

  const handleQuantityChange = (articuloId: string, newQuantity: number) => {
    if (newQuantity <= 0) {
      handleRemoveArticulo(articuloId);
      return;
    }

    setFormData((prev) => ({
      ...prev,
      detalles: prev.detalles.map((d) =>
        d.articuloManufacturadoId === articuloId ? { ...d, cantidad: newQuantity } : d
      ),
    }));
  };

  const validateForm = (): boolean => {
    if (!formData.denominacion?.trim()) {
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
    if (!sucursalActiva) {
      notify('No hay una sucursal activa seleccionada', 'error');
      return false;
    }
    if (formData.detalles.length === 0 && insumosSeleccionados.length === 0) {
      notify('Debe agregar al menos un artículo o insumo vendible a la promoción', 'error');
      return false;
    }
    if (!formData.precioPromocional || formData.precioPromocional <= 0) {
      notify('Debe establecer un precio promocional válido', 'error');
      return false;
    }
    if (
      formData.tipoPromocion === 'DESCUENTO' &&
      (formData.precioPromocional < 1 || formData.precioPromocional > 100)
    ) {
      notify('El descuento debe estar entre 1% y 100%', 'error');
      return false;
    }
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsLoading(true);
    try {
      // Combinar manufacturados e insumos para backend
      const detallesBackend = [
        ...formData.detalles.map(d => ({ articuloManufacturadoId: d.articuloManufacturadoId, cantidad: d.cantidad })),
        ...insumosSeleccionados.map(i => ({ articuloInsumoId: i.insumoId, cantidad: i.cantidad }))
      ];

      const submitData: any = {
        denominacion: formData.denominacion,
        fechaDesde: formatDateForBackend(formData.fechaDesde),
        fechaHasta: formatDateForBackend(formData.fechaHasta),
        horaDesde: formatHourForBackend(formData.horaDesde),
        horaHasta: formatHourForBackend(formData.horaHasta),
        descripcion: formData.descripcion,
        precioPromocional: formData.precioPromocional,
        tipoPromocion: formData.tipoPromocion,
        detalles: detallesBackend,
      };

      // Asignar la sucursal activa
      submitData.sucursalId = sucursalActiva!.id; // validado previamente en validateForm
      console.log('✅ SUBMIT - Usando sucursal activa:', submitData.sucursalId);
      if (id) {
        await PromocionService.updatePromocionWithImage(
          id,
          submitData,
          formData.imagen || undefined
        );
      } else {
        await PromocionService.createPromocionWithImage(
          submitData,
          formData.imagen || undefined
        );
      }

      notify(`Promoción ${id ? 'actualizada' : 'creada'} exitosamente`, 'success');
      navigate('/employee/ABM/Promociones');
    } catch (error: any) {
      console.error('Error:', error);
      notify(`Error: ${error.message}`, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoBack = () => {
    navigate('/employee/ABM/Promociones');
  };

  const filteredArticulos = articulosManufacturados.filter((articulo) =>
    articulo.denominacion?.toLowerCase().includes(searchArticulos.toLowerCase())
  );
  const filteredInsumos = insumosVendibles.filter(i => i.denominacion?.toLowerCase().includes(searchArticulos.toLowerCase()));

  if (isLoadingData) {
    return (
      <div className="flex h-96 flex-col items-center justify-center rounded-xl bg-dark-surface p-8">
        <MoonLoader color="#00D2FF" size={40} />
        <p className="mt-4 text-text-dark-secondary">Cargando datos...</p>
      </div>
    );
  }

  return (
    <div className="font-body min-h-screen bg-dark-primary py-8">
      <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex gap-8">
          {/* Panel lateral fijo con resumen */}
          <div className="w-80 flex-shrink-0">
            {(() => { /* construir sucursales dto mínimas */
              const sucursalesDto = sucursalActiva ? [{
                id: sucursalActiva.id,
                nombre: sucursalActiva.nombre,
                horarioApertura: sucursalActiva.horarioApertura,
                horarioCierre: sucursalActiva.horarioCierre,
                activa: sucursalActiva.activa,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
              }] : [] as any;
              return (
            <PromocionSummaryPanel
              detalles={formData.detalles}
              articulosDisponibles={articulosManufacturados}
              insumosSeleccionados={insumosSeleccionados.map(i=>({insumoId:i.insumoId,cantidad:i.cantidad}))}
              insumosDisponibles={insumosVendibles.map(i=>({id:i.id,denominacion:i.denominacion,precioVenta:i.precioVenta}))}
              tipoPromocion={formData.tipoPromocion}
              precioPromocional={formData.precioPromocional}
              selectedSucursales={sucursalActiva ? [sucursalActiva.id] : []}
              sucursales={sucursalesDto}
              denominacion={formData.denominacion}
              fechaDesde={formData.fechaDesde}
              fechaHasta={formData.fechaHasta}
            />
              ); })()}
          </div>

          {/* Contenido principal */}
          <div className="flex-1">
            {/* Header */}
            <div className="mb-8 flex items-center justify-between">
              <div>
                <h1 className="mb-2 flex items-center text-3xl font-bold text-text-dark-primary">
                  <FontAwesomeIcon icon={faTag} className="mr-3 text-accent-cyan" />
                  {copyId ? 'Copiar Promoción' : id ? 'Editar Promoción' : 'Nueva Promoción'}
                </h1>
                <p className="text-text-dark-secondary">
                  Complete los datos para{' '}
                  {copyId ? 'crear una copia de la' : id ? 'actualizar la' : 'crear una nueva'}{' '}
                  promoción.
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
            <form onSubmit={handleSubmit} className="space-y-8">
              {/* Información básica */}
              <div className="rounded-xl bg-dark-surface p-6 shadow-card-dark">
                <h3 className="mb-6 text-lg font-semibold text-text-dark-primary">
                  Información Básica
                </h3>
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                  {/* Denominación */}
                  <div className="lg:col-span-2">
                    <label
                      htmlFor="denominacion"
                      className="mb-2 block text-sm font-medium text-text-dark-secondary"
                    >
                      <FontAwesomeIcon icon={faTag} className="mr-2 text-accent-cyan" />
                      Denominación *
                    </label>
                    <input
                      type="text"
                      id="denominacion"
                      name="denominacion"
                      value={formData.denominacion}
                      onChange={handleInputChange}
                      className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-3 text-text-dark-primary outline-none transition-all focus:ring-2 focus:ring-accent-cyan"
                      placeholder="Nombre de la promoción..."
                      required
                    />
                  </div>

                  {/* Fechas */}
                  <div>
                    <label
                      htmlFor="fechaDesde"
                      className="mb-2 block text-sm font-medium text-text-dark-secondary"
                    >
                      <FontAwesomeIcon icon={faCalendarAlt} className="mr-2 text-accent-cyan" />
                      Fecha Desde *
                    </label>
                    <input
                      type="date"
                      id="fechaDesde"
                      name="fechaDesde"
                      value={formData.fechaDesde}
                      onChange={handleInputChange}
                      min={id ? undefined : today}
                      className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-3 text-text-dark-primary outline-none transition-all focus:ring-2 focus:ring-accent-cyan"
                      required
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="fechaHasta"
                      className="mb-2 block text-sm font-medium text-text-dark-secondary"
                    >
                      <FontAwesomeIcon icon={faCalendarAlt} className="mr-2 text-accent-cyan" />
                      Fecha Hasta *
                    </label>
                    <input
                      type="date"
                      id="fechaHasta"
                      name="fechaHasta"
                      value={formData.fechaHasta}
                      onChange={handleInputChange}
                      min={formData.fechaDesde || (id ? undefined : today)}
                      className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-3 text-text-dark-primary outline-none transition-all focus:ring-2 focus:ring-accent-cyan"
                      required
                    />
                  </div>

                  {/* Horas */}
                  <div>
                    <label
                      htmlFor="horaDesde"
                      className="mb-2 block text-sm font-medium text-text-dark-secondary"
                    >
                      <FontAwesomeIcon icon={faClock} className="mr-2 text-accent-cyan" />
                      Hora Desde
                    </label>
                    <input
                      type="time"
                      id="horaDesde"
                      name="horaDesde"
                      value={formData.horaDesde}
                      onChange={handleInputChange}
                      className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-3 text-text-dark-primary outline-none transition-all focus:ring-2 focus:ring-accent-cyan"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="horaHasta"
                      className="mb-2 block text-sm font-medium text-text-dark-secondary"
                    >
                      <FontAwesomeIcon icon={faClock} className="mr-2 text-accent-cyan" />
                      Hora Hasta
                    </label>
                    <input
                      type="time"
                      id="horaHasta"
                      name="horaHasta"
                      value={formData.horaHasta}
                      onChange={handleInputChange}
                      className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-3 text-text-dark-primary outline-none transition-all focus:ring-2 focus:ring-accent-cyan"
                    />
                  </div>

                  {/* Descripción */}
                  <div className="lg:col-span-2">
                    <label
                      htmlFor="descripcion"
                      className="mb-2 block text-sm font-medium text-text-dark-secondary"
                    >
                      <FontAwesomeIcon icon={faInfoCircle} className="mr-2 text-accent-cyan" />
                      Descripción
                    </label>
                    <textarea
                      id="descripcion"
                      name="descripcion"
                      value={formData.descripcion}
                      onChange={handleInputChange}
                      rows={3}
                      className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-3 text-text-dark-primary outline-none transition-all focus:ring-2 focus:ring-accent-cyan"
                      placeholder="Descripción de la promoción..."
                    />
                  </div>
                </div>
              </div>

              {/* Configuración de precio */}
              <div className="rounded-xl bg-dark-surface p-6 shadow-card-dark">
                <h3 className="mb-6 text-lg font-semibold text-text-dark-primary">
                  Configuración de Precio
                </h3>
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                  {/* Tipo de promoción */}
                  <div>
                    <label
                      htmlFor="tipoPromocion"
                      className="mb-2 block text-sm font-medium text-text-dark-secondary"
                    >
                      <FontAwesomeIcon icon={faPercent} className="mr-2 text-accent-cyan" />
                      Tipo de Promoción *
                    </label>
                    <select
                      id="tipoPromocion"
                      name="tipoPromocion"
                      value={formData.tipoPromocion}
                      onChange={handleInputChange}
                      className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-3 text-text-dark-primary outline-none transition-all focus:ring-2 focus:ring-accent-cyan"
                      required
                    >
                      <option value="PRECIO_FIJO">Precio Fijo (para toda la promoción)</option>
                      <option value="DESCUENTO">Descuento Porcentual (del total)</option>
                    </select>
                  </div>

                  {/* Precio promocional */}
                  <div>
                    <label
                      htmlFor="precioPromocional"
                      className="mb-2 block text-sm font-medium text-text-dark-secondary"
                    >
                      <FontAwesomeIcon icon={faDollarSign} className="mr-2 text-accent-cyan" />
                      {formData.tipoPromocion === 'PRECIO_FIJO'
                        ? 'Precio Fijo *'
                        : 'Descuento (%) *'}
                    </label>
                    <input
                      type="number"
                      id="precioPromocional"
                      name="precioPromocional"
                      value={formData.precioPromocional || ''}
                      onChange={handleInputChange}
                      step={formData.tipoPromocion === 'PRECIO_FIJO' ? '0.01' : '1'}
                      min={formData.tipoPromocion === 'DESCUENTO' ? '1' : '0'}
                      max={formData.tipoPromocion === 'DESCUENTO' ? '100' : undefined}
                      className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-3 text-text-dark-primary outline-none transition-all focus:ring-2 focus:ring-accent-cyan"
                      placeholder={
                        formData.tipoPromocion === 'PRECIO_FIJO' ? 'Ej: 15.50' : 'Ej: 20 (para 20%)'
                      }
                      required
                    />
                    <div className="mt-2 rounded-lg bg-dark-primary/30 p-3">
                      <p className="text-xs text-text-dark-secondary">
                        <FontAwesomeIcon icon={faInfoCircle} className="mr-1 text-accent-cyan" />
                        {formData.tipoPromocion === 'PRECIO_FIJO'
                          ? 'Establece un precio fijo para toda la promoción, independientemente del valor original de los artículos.'
                          : 'Establece un porcentaje de descuento (1-100%) que se aplicará al precio total de los artículos.'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Sucursal activa (solo informativa) */}
              <div className="rounded-xl bg-dark-surface p-6 shadow-card-dark">
                <h3 className="mb-6 text-lg font-semibold text-text-dark-primary">Sucursal</h3>
                <div className="rounded-lg border border-border-dark-subtle bg-dark-primary p-4">
                  <div className="flex items-center space-x-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-accent-cyan/20">
                      <FontAwesomeIcon icon={faTag} className="text-accent-cyan" />
                    </div>
                    <div>
                      <h4 className="font-semibold text-text-dark-primary">
                        {sucursalActiva?.nombre || 'Sin sucursal'}
                      </h4>
                      <p className="text-sm text-text-dark-secondary">
                        Esta promoción se creará para la sucursal actualmente seleccionada
                      </p>
                    </div>
                  </div>
                  {sucursalActiva && (
                    <div className="mt-3 text-xs text-text-dark-secondary">
                      <div>Horario: {sucursalActiva.horarioApertura} - {sucursalActiva.horarioCierre}</div>
                      <div>Estado: {sucursalActiva.activa ? 'Activa' : 'Inactiva'}</div>
                    </div>
                  )}
                  {!sucursalActiva && (
                    <div className="mt-3 rounded-lg bg-red-500/10 p-3">
                      <p className="text-sm text-red-400">
                        ⚠️ No hay sucursal activa. Seleccione una sucursal desde el menú principal.
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Imagen */}
              <div className="rounded-xl bg-dark-surface p-6 shadow-card-dark">
                <h3 className="mb-6 text-lg font-semibold text-text-dark-primary">
                  Imagen de la Promoción
                </h3>
                <div className="space-y-4">
                  {imagePreview && (
                    <div className="relative">
                      <img
                        src={imagePreview}
                        alt="Preview"
                        className="h-48 w-full rounded-lg object-cover"
                      />
                      <button
                        type="button"
                        onClick={removeImage}
                        className="absolute right-2 top-2 rounded-full bg-red-500 p-2 text-white hover:bg-red-600"
                      >
                        <FontAwesomeIcon icon={faTimes} />
                      </button>
                    </div>
                  )}
                  <div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleImageChange}
                      className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-3 text-text-dark-primary file:mr-4 file:rounded-lg file:border-0 file:bg-accent-cyan file:px-4 file:py-2 file:text-dark-primary"
                    />
                  </div>
                </div>
              </div>

              {/* Artículos / Insumos */}
              <div className="rounded-xl bg-dark-surface p-6 shadow-card-dark">
                <h3 className="mb-6 text-lg font-semibold text-text-dark-primary">
                  Artículos / Insumos de la Promoción
                </h3>
                {/* Tabs */}
                <div className="mb-4 flex gap-2">
                  <button type="button" onClick={() => setActiveTab('MANUFACTURADOS')} className={`flex-1 rounded-lg py-2 text-sm font-medium transition-colors ${activeTab==='MANUFACTURADOS' ? 'bg-accent-cyan text-dark-primary' : 'bg-dark-primary text-text-dark-secondary hover:bg-dark-primary/70'}`}>Manufacturados</button>
                  <button type="button" onClick={() => setActiveTab('INSUMOS')} className={`flex-1 rounded-lg py-2 text-sm font-medium transition-colors ${activeTab==='INSUMOS' ? 'bg-accent-cyan text-dark-primary' : 'bg-dark-primary text-text-dark-secondary hover:bg-dark-primary/70'}`}>Insumos Vendibles</button>
                </div>

        {/* Búsqueda */}
                <div className="mb-6">
                  <div className="relative">
                    <FontAwesomeIcon
                      icon={faSearch}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-text-dark-secondary"
                    />
                    <input
                      type="text"
          placeholder={activeTab==='MANUFACTURADOS' ? 'Buscar artículos...' : 'Buscar insumos...'}
                      value={searchArticulos}
                      onChange={(e) => setSearchArticulos(e.target.value)}
                      className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary py-3 pl-10 pr-4 text-text-dark-primary outline-none transition-all focus:ring-2 focus:ring-accent-cyan"
                    />
                  </div>
                </div>
        {/* Seleccionados */}
        {activeTab==='MANUFACTURADOS' && formData.detalles.length > 0 && (
                  <div className="mb-6">
                    <h4 className="mb-3 text-sm font-medium text-text-dark-secondary">
                      Artículos seleccionados ({formData.detalles.length})
                    </h4>
                    <div className="space-y-2">
                      {formData.detalles.map((detalle) => {
                        const articulo = articulosManufacturados.find(
                          (a) => a.id === detalle.articuloManufacturadoId
                        );
                        if (!articulo) return null;

                        return (
                          <div
                            key={detalle.articuloManufacturadoId}
                            className="flex items-center justify-between rounded-lg bg-dark-primary p-3"
                          >
                            <div className="flex items-center space-x-3">
                              <FontAwesomeIcon icon={faUtensils} className="text-accent-cyan" />
                              <span className="text-text-dark-primary">
                                {articulo.denominacion}
                              </span>
                            </div>
                            <div className="flex items-center space-x-2">
                              <button
                                type="button"
                                onClick={() =>
                                  handleQuantityChange(
                                    detalle.articuloManufacturadoId,
                                    detalle.cantidad - 1
                                  )
                                }
                                className="rounded-full bg-red-500 p-1 text-white hover:bg-red-600"
                              >
                                <FontAwesomeIcon icon={faMinus} className="text-xs" />
                              </button>
                              <span className="mx-3 text-text-dark-primary">
                                {detalle.cantidad}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  handleQuantityChange(
                                    detalle.articuloManufacturadoId,
                                    detalle.cantidad + 1
                                  )
                                }
                                className="rounded-full bg-green-500 p-1 text-white hover:bg-green-600"
                              >
                                <FontAwesomeIcon icon={faPlus} className="text-xs" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {activeTab==='INSUMOS' && insumosSeleccionados.length>0 && (
                  <div className="mb-6">
                    <h4 className="mb-3 text-sm font-medium text-text-dark-secondary">Insumos seleccionados ({insumosSeleccionados.length})</h4>
                    <div className="space-y-2">
                      {insumosSeleccionados.map(det => {
                        const insumo = insumosVendibles.find(i=> i.id===det.insumoId);
                        if(!insumo) return null;
                        return (
                          <div key={det.insumoId} className="flex items-center justify-between rounded-lg bg-dark-primary p-3">
                            <div className="flex items-center gap-3">
                              <span className="text-text-dark-primary">{insumo.denominacion}</span>
                            </div>
                            <div className="flex items-center space-x-2">
                              <button
                                type="button"
                                onClick={() => handleInsumoQuantityChange(det.insumoId, det.cantidad - 1)}
                                className="rounded-full bg-red-500 p-1 text-white hover:bg-red-600"
                                aria-label="Restar"
                              >
                                <FontAwesomeIcon icon={faMinus} className="text-xs" />
                              </button>
                              <span className="mx-2 text-text-dark-primary min-w-[1.5rem] text-center">{det.cantidad}</span>
                              <button
                                type="button"
                                onClick={() => handleInsumoQuantityChange(det.insumoId, det.cantidad + 1)}
                                className="rounded-full bg-green-500 p-1 text-white hover:bg-green-600"
                                aria-label="Sumar"
                              >
                                <FontAwesomeIcon icon={faPlus} className="text-xs" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Listado dinamico */}
                <div>
                  <h4 className="mb-3 text-sm font-medium text-text-dark-secondary">
                    {activeTab==='MANUFACTURADOS' ? 'Artículos disponibles' : 'Insumos vendibles disponibles'}
                  </h4>
                  <div className="max-h-64 space-y-2 overflow-y-auto">
                    {(activeTab==='MANUFACTURADOS'? filteredArticulos : filteredInsumos).map((item:any) => {
                      if(activeTab==='MANUFACTURADOS') {
                        const articulo = item as ArticuloManufacturadoDto;
                      const isSelected = formData.detalles.some(
                        (d) => d.articuloManufacturadoId === articulo.id
                      );
                      return (
                        <div
                          key={articulo.id}
                          className={`flex items-center justify-between rounded-lg p-3 transition-colors ${
                            isSelected
                              ? 'border border-accent-cyan/20 bg-accent-cyan/10'
                              : 'bg-dark-primary hover:bg-dark-primary/80'
                          }`}
                        >
                          <div className="flex items-center space-x-3">
                            <FontAwesomeIcon
                              icon={faUtensils}
                              className={
                                isSelected ? 'text-accent-cyan' : 'text-text-dark-secondary'
                              }
                            />
                            <div>
                              <span className="text-text-dark-primary">
                                {articulo.denominacion}
                              </span>
                              <div className="text-xs text-text-dark-secondary">
                                ${Number(articulo.precioVenta || 0).toFixed(2)}
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleAddArticulo(articulo)}
                            disabled={isSelected}
                            className={`rounded-lg px-3 py-1 text-sm transition-colors ${
                              isSelected
                                ? 'cursor-not-allowed bg-green-500 text-white'
                                : 'bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover'
                            }`}
                          >
                            {isSelected ? 'Agregado' : 'Agregar'}
                          </button>
                        </div>
                      );
                      } else {
                        const insumo = item as InsumoVendibleParaProducto;
                        const isSelected = insumosSeleccionados.some(i=> i.insumoId===insumo.id);
                        return (
                          <div key={insumo.id} className={`flex items-center justify-between rounded-lg p-3 transition-colors ${isSelected ? 'border border-accent-cyan/20 bg-accent-cyan/10' : 'bg-dark-primary hover:bg-dark-primary/80'}`}>
                            <div className="flex flex-col">
                              <span className="text-text-dark-primary">{insumo.denominacion}</span>
                              <span className="text-xs text-text-dark-secondary">${Number(insumo.precioVenta||0).toFixed(2)}</span>
                            </div>
                            <button type="button" onClick={()=>handleAddInsumo(insumo)} disabled={isSelected} className={`rounded-lg px-3 py-1 text-sm transition-colors ${isSelected ? 'cursor-not-allowed bg-green-500 text-white' : 'bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover'}`}>{isSelected? 'Agregado':'Agregar'}</button>
                          </div>
                        );
                      }
                    })}
                  </div>
                </div>
              </div>

              {/* Botones de acción */}
              <div className="flex justify-end space-x-4">
                <Button
                  type="button"
                  content="Cancelar"
                  callback={handleGoBack}
                  className="bg-dark-hover hover:bg-dark-hover-strong text-text-dark-secondary"
                />
                <Button
                  type="submit"
                  content={
                    isLoading ? (
                      <>
                        <MoonLoader size={16} color="#10141D" />
                        <span className="ml-2">Guardando...</span>
                      </>
                    ) : (
                      <>
                        <FontAwesomeIcon icon={faSave} className="mr-2" />
                        {copyId ? 'Crear Copia' : id ? 'Actualizar' : 'Crear'} Promoción
                      </>
                    )
                  }
                  disabled={isLoading}
                  className="bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover"
                />
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PromocionAddOrUpdateImproved;
