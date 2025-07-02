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
  faMinus,
} from '@fortawesome/free-solid-svg-icons';

import {
  CreatePromocionDto,
  UpdatePromocionDto,
  PromocionDto,
} from '../../../Interfaces/ABM/Promocion';
import { SucursalDto } from '../../../Interfaces/ABM/Sucursal';
import { ArticuloManufacturadoDto } from '../../../Interfaces/ABM/ArticuloManufacturado';
import PromocionService from '../../../API/Requests/PromocionRequests/PromocionService';
import SucursalService from '../../../API/Requests/SucursalRequests/SucursalService';
import { articuloManufacturadoService } from '../../../API/Services/ArticuloManufacturadoService';
import { Button } from '../../Botones/Button';
import { notify } from '../../Toast/ToastAlert';
import { MoonLoader } from 'react-spinners';
import { formatDateToInputTypeDate, formatDateForBackend } from '../../../Utils/DateUtils';
import { SucursalMultiSelector } from '../../Promociones/SucursalMultiSelector';
import { PromocionSummaryPanel } from '../../Promociones/PromocionSummaryPanel';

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

interface FormData extends Omit<CreatePromocionDto, 'urlImagen' | 'sucursalId'> {
  imagen?: File | null;
  urlImagen?: string;
  selectedSucursales: string[]; // Cambio para manejar múltiples sucursales
  sucursalId?: string; // Mantener para compatibilidad con backend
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
  selectedSucursales: [], // Nueva estructura para múltiples sucursales
  sucursalId: undefined, // Mantener para retrocompatibilidad
  detalles: [],
  articulosIds: [], // Mantener para retrocompatibilidad
  imagen: null,
  urlImagen: '',
};

export const PromocionAddOrUpdate = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [formData, setFormData] = useState<FormData>(initialFormData);
  const [originalPromocion, setOriginalPromocion] = useState<PromocionDto | null>(null);
  const [sucursales, setSucursales] = useState<SucursalDto[]>([]);
  const [articulosManufacturados, setArticulosManufacturados] = useState<
    ArticuloManufacturadoDto[]
  >([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [searchArticulos, setSearchArticulos] = useState('');
  const [showAllArticulos, setShowAllArticulos] = useState(false);

  // Get today's date in YYYY-MM-DD format for min attribute
  const today = new Date().toISOString().split('T')[0];

  // Cargar datos iniciales
  useEffect(() => {
    const fetchInitialData = async () => {
      setIsLoadingData(true);
      try {
        console.log('🔄 Iniciando carga de datos iniciales...');

        // Cargar sucursales y artículos en paralelo
        const [articulosResponse, sucursalesResponse] = await Promise.all([
          articuloManufacturadoService.getArticulos({ limit: 100 }).catch((error) => {
            console.error('❌ Error al cargar artículos:', error);
            throw error;
          }),
          SucursalService.getSucursales({ limit: 100, activa: true }).catch((error) => {
            console.error('❌ Error al cargar sucursales:', error);
            throw error;
          }),
        ]);

        console.log('✅ Respuestas recibidas:', { articulosResponse, sucursalesResponse });

        // Configurar sucursales
        if (
          sucursalesResponse &&
          sucursalesResponse.data &&
          Array.isArray(sucursalesResponse.data)
        ) {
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
          console.log('🔍 Promoción cargada para editar:', promocion);
          console.log('🔍 Detalles de promoción:', promocion.detalles);
          console.log('🔍 Artículos de promoción:', promocion.articulos);

          // Store original data for validation
          setOriginalPromocion(promocion);

          // Mapear detalles correctamente - prioritize detalles over articulos
          let detallesFormateados = [];
          if (promocion.detalles && promocion.detalles.length > 0) {
            detallesFormateados = promocion.detalles
              .map((d) => ({
                articuloManufacturadoId:
                  d.articuloManufacturadoId ||
                  d.articuloId ||
                  d.articulo?.id ||
                  d.articuloManufacturado?.id,
                cantidad: d.cantidad || 1,
              }))
              .filter((d) => d.articuloManufacturadoId); // Filter out invalid entries
          } else if (promocion.articulos && promocion.articulos.length > 0) {
            // Fallback: convertir artículos a detalles con cantidad 1
            detallesFormateados = promocion.articulos
              .map((a) => ({
                articuloManufacturadoId: a.id,
                cantidad: 1,
              }))
              .filter((d) => d.articuloManufacturadoId); // Filter out invalid entries
          }

          console.log('🔍 Detalles formateados:', detallesFormateados);

          // Determinar sucursales seleccionadas
          const selectedSucursales = promocion.sucursal?.id ? [promocion.sucursal.id] : []; // Por ahora, convertir sucursal única a array

          setFormData({
            denominacion: promocion.denominacion || '',
            fechaDesde: formatDateToInputTypeDate(promocion.fechaDesde),
            fechaHasta: formatDateToInputTypeDate(promocion.fechaHasta),
            horaDesde: formatHourForInput(promocion.horaDesde),
            horaHasta: formatHourForInput(promocion.horaHasta),
            descripcion: promocion.descripcion || '',
            precioPromocional: promocion.precioPromocional,
            tipoPromocion: promocion.tipoPromocion || 'PRECIO_FIJO',
            selectedSucursales,
            sucursalId: promocion.sucursal?.id || promocion.idSucursal || undefined,
            detalles: detallesFormateados,
            articulosIds: promocion.articulos ? promocion.articulos.map((a) => a.id) : [],
            imagen: null,
            urlImagen: promocion.urlImagen || '',
          });

          if (promocion.urlImagen) {
            setImagePreview(promocion.urlImagen);
          }

          console.log('✅ FormData configurado para edición:', {
            denominacion: promocion.denominacion,
            sucursalId: promocion.sucursal?.id || promocion.idSucursal,
            detallesCount: detallesFormateados.length,
            articulosIdsCount: promocion.articulos?.length || 0,
            formDataDetalles: detallesFormateados,
          });
        }
      } catch (error: any) {
        console.error('❌ Error cargando datos iniciales:', error);
        const errorMessage =
          error?.response?.data?.message || error?.message || 'Error desconocido al cargar datos';
        console.error('❌ Detalles del error:', {
          status: error?.response?.status,
          statusText: error?.response?.statusText,
          data: error?.response?.data,
          config: error?.config,
        });
        notify(`Error al cargar los datos necesarios: ${errorMessage}`, 'error');
      } finally {
        setIsLoadingData(false);
      }
    };

    fetchInitialData();
  }, [id]);

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;

    // Special handling for dates
    if (name === 'fechaDesde') {
      setFormData((prev) => {
        // If changing fechaDesde and fechaHasta is before the new fechaDesde, update fechaHasta
        const newData = { ...prev, [name]: value };
        if (prev.fechaHasta && value && prev.fechaHasta < value) {
          newData.fechaHasta = value; // Set fechaHasta to the same as fechaDesde
        }
        return newData;
      });
    } else {
      setFormData((prev) => ({
        ...prev,
        [name]: value,
      }));
    }
  };

  const handlePrecioChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setFormData((prev) => ({
      ...prev,
      precioPromocional: value === '' ? undefined : parseFloat(value),
    }));
  };

  // Nueva función para manejar detalles con cantidad
  const handleDetalleToggle = (articuloId: string) => {
    setFormData((prev) => {
      const currentDetalles = prev.detalles || [];
      const existingDetalle = currentDetalles.find((d) => d.articuloManufacturadoId === articuloId);

      if (existingDetalle) {
        // Si ya existe, lo eliminamos
        return {
          ...prev,
          detalles: currentDetalles.filter((d) => d.articuloManufacturadoId !== articuloId),
        };
      } else {
        // Si no existe, lo agregamos con cantidad 1
        return {
          ...prev,
          detalles: [...currentDetalles, { articuloManufacturadoId: articuloId, cantidad: 1 }],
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

    setFormData((prev) => {
      const currentDetalles = prev.detalles || [];
      return {
        ...prev,
        detalles: currentDetalles.map((d) =>
          d.articuloManufacturadoId === articuloId ? { ...d, cantidad } : d
        ),
      };
    });
  };

  // Función legacy para retrocompatibilidad
  const handleArticuloToggle = (articuloId: string) => {
    setFormData((prev) => {
      const currentIds = prev.articulosIds || [];
      const isSelected = currentIds.includes(articuloId);

      return {
        ...prev,
        articulosIds: isSelected
          ? currentIds.filter((id) => id !== articuloId)
          : [...currentIds, articuloId],
      };
    });
  };

  const filteredArticulos = articulosManufacturados.filter(
    (articulo) =>
      articulo.denominacion.toLowerCase().includes(searchArticulos.toLowerCase()) ||
      articulo.descripcion?.toLowerCase().includes(searchArticulos.toLowerCase())
  );

  const displayedArticulos = showAllArticulos ? filteredArticulos : filteredArticulos.slice(0, 6);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setFormData((prev) => ({
        ...prev,
        imagen: file,
        urlImagen: '',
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
    setFormData((prev) => ({
      ...prev,
      urlImagen: url,
      imagen: null,
    }));

    if (url) {
      setImagePreview(url);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const removeImage = () => {
    setFormData((prev) => ({
      ...prev,
      imagen: null,
      urlImagen: '',
    }));
    setImagePreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSucursalesChange = (selectedIds: string[]) => {
    setFormData((prev) => ({
      ...prev,
      selectedSucursales: selectedIds,
      // Actualizar sucursalId para compatibilidad (primera seleccionada o undefined si es general)
      sucursalId: selectedIds.length === sucursales.length ? undefined : selectedIds[0],
    }));
  };

  const validateForm = (): boolean => {
    // Basic required fields validation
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
    if (!formData.horaDesde) {
      notify('La hora desde es requerida', 'error');
      return false;
    }
    if (!formData.horaHasta) {
      notify('La hora hasta es requerida', 'error');
      return false;
    }

    // Date and time validation
    const fechaDesde = new Date(formData.fechaDesde + 'T00:00:00');
    const fechaHasta = new Date(formData.fechaHasta + 'T23:59:59');
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);

    if (fechaDesde > fechaHasta) {
      notify('La fecha desde no puede ser posterior a la fecha hasta', 'error');
      return false;
    }

    // Strict date validation - no past dates allowed
    if (fechaDesde < hoy) {
      notify('La fecha desde no puede ser anterior a hoy', 'error');
      return false;
    }

    // Also check that end date is not in the past
    if (fechaHasta < hoy) {
      notify('La fecha hasta no puede ser anterior a hoy', 'error');
      return false;
    }

    // Time validation for same day
    if (formData.fechaDesde === formData.fechaHasta && formData.horaDesde >= formData.horaHasta) {
      notify('En el mismo día, la hora desde debe ser anterior a la hora hasta', 'error');
      return false;
    }

    // Products validation
    if (!formData.detalles || formData.detalles.length === 0) {
      notify('Debe agregar al menos un producto a la promoción', 'error');
      return false;
    }

    // Validate products have valid IDs and quantities
    const validDetalles = formData.detalles.filter(
      (d) => d.articuloManufacturadoId && d.articuloManufacturadoId.trim() !== '' && d.cantidad > 0
    );

    if (validDetalles.length === 0) {
      notify('Debe agregar al menos un producto válido con cantidad mayor a 0', 'error');
      return false;
    }

    // Price validation for PRECIO_FIJO type
    if (formData.tipoPromocion === 'PRECIO_FIJO' && !formData.precioPromocional) {
      notify('El precio promocional es requerido para promociones de precio fijo', 'error');
      return false;
    }

    // Price should be positive
    if (formData.precioPromocional && formData.precioPromocional <= 0) {
      notify('El precio promocional debe ser mayor a 0', 'error');
      return false;
    }

    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) return;

    setIsLoading(true);
    try {
      // Validar que hay productos seleccionados
      if (!formData.detalles || formData.detalles.length === 0) {
        notify('Debe agregar al menos un producto a la promoción', 'error');
        setIsLoading(false);
        return;
      }

      // Debug: verificar detalles antes de filtrar
      console.log('🔍 formData.detalles antes de filtrar:', formData.detalles);
      formData.detalles.forEach((detalle, index) => {
        console.log(`🔍 Detalle ${index}:`, {
          articuloManufacturadoId: detalle.articuloManufacturadoId,
          cantidad: detalle.cantidad,
          keys: Object.keys(detalle),
          completo: detalle,
        });
      });

      // Filtrar detalles válidos
      const detallesValidos = formData.detalles.filter(
        (d) =>
          d.articuloManufacturadoId && d.articuloManufacturadoId.trim() !== '' && d.cantidad > 0
      );

      console.log('✅ Detalles válidos después de filtrar:', detallesValidos);

      if (detallesValidos.length === 0) {
        notify('No hay productos válidos en la promoción', 'error');
        setIsLoading(false);
        return;
      }

      // Build submitData dynamically, only including valid fields
      const submitData: any = {
        denominacion: formData.denominacion.trim(),
        fechaDesde: formatDateForBackend(formData.fechaDesde),
        fechaHasta: formatDateForBackend(formData.fechaHasta),
        horaDesde: formatHourForBackend(formData.horaDesde),
        horaHasta: formatHourForBackend(formData.horaHasta),
        tipoPromocion: formData.tipoPromocion,
        detalles: detallesValidos,
      };

      // Only add optional fields if they have valid values
      if (formData.descripcion?.trim()) {
        submitData.descripcion = formData.descripcion.trim();
      }

      if (formData.precioPromocional && formData.precioPromocional > 0) {
        submitData.precioPromocional = formData.precioPromocional;
      }

      if (formData.urlImagen?.trim()) {
        submitData.urlImagen = formData.urlImagen.trim();
      }

      // Handle sucursalId from selectedSucursales - Por ahora tomar la primera para mantener compatibilidad con backend
      console.log('🔍 Evaluating selectedSucursales:', {
        selectedSucursales: formData.selectedSucursales,
        count: formData.selectedSucursales.length,
        firstSelected: formData.selectedSucursales[0],
      });

      // Validar que se haya seleccionado al menos una sucursal
      if (!formData.selectedSucursales || formData.selectedSucursales.length === 0) {
        notify('Debe seleccionar al menos una sucursal', 'error');
        setIsLoading(false);
        return;
      }

      // Tomar la primera sucursal seleccionada para enviar al backend (compatibilidad)
      const firstSucursalId = formData.selectedSucursales[0];
      if (
        firstSucursalId &&
        typeof firstSucursalId === 'string' &&
        firstSucursalId.trim() !== '' &&
        firstSucursalId !== 'null' &&
        firstSucursalId !== '00000000-0000-0000-0000-000000000000' &&
        firstSucursalId !== '11111111-1111-1111-1111-111111111111' &&
        firstSucursalId.length === 36 &&
        firstSucursalId.includes('-')
      ) {
        const cleanId = firstSucursalId.trim();
        console.log('✅ Including sucursalId (from selectedSucursales):', cleanId);
        submitData.sucursalId = cleanId;
      } else {
        console.log('❌ No valid sucursal selected from selectedSucursales');
        // Si hay múltiples sucursales seleccionadas (todas), enviar como promoción general
        if (formData.selectedSucursales.length === sucursales.length) {
          console.log('✅ All sucursales selected - sending as general promotion');
          // No incluir sucursalId para promoción general
        } else {
          notify('Error: Sucursal seleccionada no válida', 'error');
          setIsLoading(false);
          return;
        }
      }

      // Handle backward compatibility
      if (
        detallesValidos.length === 0 &&
        formData.articulosIds &&
        formData.articulosIds.length > 0
      ) {
        submitData.articulosIds = formData.articulosIds;
      }

      console.log('🚀 Frontend - Datos preparados para envío:', {
        ...submitData,
        detalles: submitData.detalles?.map((d) => `${d.articuloManufacturadoId} x${d.cantidad}`),
        articulosIds: submitData.articulosIds,
        totalDetalles: submitData.detalles?.length,
        detallesCompletos: submitData.detalles,
        sucursalId: submitData.sucursalId,
        sucursalIdType: typeof submitData.sucursalId,
        sucursalIdOriginal: formData.sucursalId,
        fechasOriginales: {
          fechaDesde: formData.fechaDesde,
          fechaHasta: formData.fechaHasta,
        },
        fechasFormateadas: {
          fechaDesde: submitData.fechaDesde,
          fechaHasta: submitData.fechaHasta,
        },
      });

      // Validación final de detalles antes del envío
      if (!submitData.detalles || submitData.detalles.length === 0) {
        console.error('❌ No hay detalles válidos para enviar');
        notify('Error: No se pueden enviar promociones sin productos', 'error');
        setIsLoading(false);
        return;
      }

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
          await PromocionService.createPromocionWithImage(
            submitData as CreatePromocionDto,
            formData.imagen
          );
        } else {
          await PromocionService.createPromocion(submitData as CreatePromocionDto);
        }
        notify('Promoción creada exitosamente', 'success');
      }

      navigate('/employee/ABM/Promociones');
    } catch (error: any) {
      console.error('❌ Error al guardar promoción:', error);
      console.error('❌ Detalles del error:', {
        status: error?.response?.status,
        statusText: error?.response?.statusText,
        data: error?.response?.data,
        message: error?.message,
        fullError: error,
      });

      // Extraer mensaje de error específico
      let errorMessage = 'Error desconocido al guardar promoción';

      if (error?.response?.status === 500) {
        errorMessage =
          'Error interno del servidor. Verifique que todos los datos sean válidos y que los productos seleccionados existan.';
      } else if (error?.response?.data) {
        const errorData = error.response.data;

        // Check different possible error formats
        if (typeof errorData === 'string') {
          errorMessage = errorData;
        } else if (errorData.message) {
          // Single message
          if (errorData.message === 'Internal server error') {
            errorMessage =
              'Error interno del servidor. Verifique que todos los datos sean válidos.';
          } else {
            errorMessage = errorData.message;
          }
        } else if (errorData.error && typeof errorData.error === 'string') {
          errorMessage = errorData.error;
        } else if (Array.isArray(errorData.message)) {
          // Multiple validation messages
          errorMessage = errorData.message.join(', ');
        } else if (errorData.errors && Array.isArray(errorData.errors)) {
          // Array of error objects
          errorMessage = errorData.errors.map((err: any) => err.message || err).join(', ');
        } else {
          // Fallback to stringify only as last resort
          try {
            errorMessage = JSON.stringify(errorData);
          } catch {
            errorMessage = 'Error de formato no reconocido';
          }
        }
      } else if (error?.message) {
        errorMessage = error.message;
      }

      notify(`Error: ${errorMessage}`, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoBack = () => {
    navigate('/employee/ABM/Promociones');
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
      <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="mb-2 flex items-center text-3xl font-bold text-text-dark-primary">
              <FontAwesomeIcon icon={faTag} className="mr-3 text-accent-cyan" />
              {id ? 'Editar Promoción' : 'Nueva Promoción'}
            </h1>
            <p className="text-text-dark-secondary">
              Complete los datos para {id ? 'actualizar la' : 'crear una nueva'} promoción.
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
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Información básica */}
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
                  placeholder="Ej: Combo 2x1 en Hamburguesas"
                  required
                />
              </div>

              {/* Fecha desde */}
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
                  min={today}
                  onChange={handleInputChange}
                  className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-3 text-text-dark-primary outline-none transition-all focus:ring-2 focus:ring-accent-cyan"
                  required
                />
                <p className="mt-1 text-xs text-text-dark-secondary">
                  No se pueden seleccionar fechas anteriores a hoy
                </p>
              </div>

              {/* Fecha hasta */}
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
                  min={formData.fechaDesde || today}
                  onChange={handleInputChange}
                  className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-3 text-text-dark-primary outline-none transition-all focus:ring-2 focus:ring-accent-cyan"
                  required
                />
                <p className="mt-1 text-xs text-text-dark-secondary">
                  Debe ser igual o posterior a la fecha desde
                </p>
              </div>

              {/* Hora desde */}
              <div>
                <label
                  htmlFor="horaDesde"
                  className="mb-2 block text-sm font-medium text-text-dark-secondary"
                >
                  <FontAwesomeIcon icon={faClock} className="mr-2 text-accent-cyan" />
                  Hora Desde *
                </label>
                <input
                  type="time"
                  id="horaDesde"
                  name="horaDesde"
                  value={formData.horaDesde}
                  onChange={handleInputChange}
                  className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-3 text-text-dark-primary outline-none transition-all focus:ring-2 focus:ring-accent-cyan"
                  required
                />
              </div>

              {/* Hora hasta */}
              <div>
                <label
                  htmlFor="horaHasta"
                  className="mb-2 block text-sm font-medium text-text-dark-secondary"
                >
                  <FontAwesomeIcon icon={faClock} className="mr-2 text-accent-cyan" />
                  Hora Hasta *
                </label>
                <input
                  type="time"
                  id="horaHasta"
                  name="horaHasta"
                  value={formData.horaHasta}
                  onChange={handleInputChange}
                  className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-3 text-text-dark-primary outline-none transition-all focus:ring-2 focus:ring-accent-cyan"
                  required
                />
              </div>

              {/* Tipo de promoción */}
              <div>
                <label
                  htmlFor="tipoPromocion"
                  className="mb-2 block text-sm font-medium text-text-dark-secondary"
                >
                  <FontAwesomeIcon icon={faToggleOn} className="mr-2 text-accent-cyan" />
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
                  <option value="DESCUENTO">Descuento</option>
                  <option value="PRECIO_FIJO">Precio Fijo</option>
                </select>
              </div>

              {/* Precio promocional */}
              <div>
                <label
                  htmlFor="precioPromocional"
                  className="mb-2 block text-sm font-medium text-text-dark-secondary"
                >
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
                  className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-3 text-text-dark-primary outline-none transition-all focus:ring-2 focus:ring-accent-cyan"
                  placeholder="0.00"
                />
              </div>

              {/* Sucursal (Opcional) */}
              <div className="lg:col-span-2">
                <label
                  htmlFor="sucursalId"
                  className="mb-2 block text-sm font-medium text-text-dark-secondary"
                >
                  <FontAwesomeIcon icon={faMapMarkerAlt} className="mr-2 text-accent-cyan" />
                  Sucursal (Opcional)
                </label>
                <select
                  id="sucursalId"
                  name="sucursalId"
                  value={formData.sucursalId || ''}
                  onChange={handleInputChange}
                  className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-3 text-text-dark-primary outline-none transition-all focus:ring-2 focus:ring-accent-cyan"
                >
                  <option value="">🌍 Promoción general (todas las sucursales)</option>
                  {sucursales.map((sucursal) => (
                    <option key={sucursal.id} value={sucursal.id}>
                      🏢 {sucursal.nombre}
                    </option>
                  ))}
                </select>
                <div className="mt-2 flex items-start gap-2">
                  <div className="rounded-lg border border-blue-500/20 bg-blue-500/10 p-3">
                    <p className="text-xs text-blue-400">
                      💡 <strong>Consejo:</strong> Las promociones generales aplican a todas las
                      sucursales. Si seleccionas una sucursal específica, la promoción solo será
                      válida en esa ubicación.
                    </p>
                  </div>
                </div>
                {sucursales.length === 0 && (
                  <div className="mt-2 rounded-lg border border-yellow-500/20 bg-yellow-500/10 p-3">
                    <p className="text-xs text-yellow-400">
                      ⚠️ No hay sucursales disponibles. La promoción se creará como general.
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Descripción */}
            <div>
              <label
                htmlFor="descripcion"
                className="mb-2 block text-sm font-medium text-text-dark-secondary"
              >
                <FontAwesomeIcon icon={faInfoCircle} className="mr-2 text-accent-cyan" />
                Descripci��n
              </label>
              <textarea
                id="descripcion"
                name="descripcion"
                value={formData.descripcion}
                onChange={handleInputChange}
                rows={3}
                className="w-full resize-none rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-3 text-text-dark-primary outline-none transition-all focus:ring-2 focus:ring-accent-cyan"
                placeholder="Descripción detallada de la promoción..."
              />
            </div>

            {/* Artículos */}
            <div>
              <div className="mb-4 flex items-center justify-between">
                <label className="block text-sm font-medium text-text-dark-secondary">
                  <FontAwesomeIcon icon={faUtensils} className="mr-2 text-accent-cyan" />
                  Artículos Manufacturados ({formData.detalles?.length || 0} productos,{' '}
                  {formData.detalles?.reduce((total, detalle) => total + detalle.cantidad, 0) || 0}{' '}
                  unidades)
                </label>
                <div className="flex items-center gap-2">
                  <div className="relative">
                    <FontAwesomeIcon
                      icon={faSearch}
                      className="absolute left-3 top-1/2 -translate-y-1/2 transform text-sm text-text-dark-secondary"
                    />
                    <input
                      type="text"
                      placeholder="Buscar productos..."
                      value={searchArticulos}
                      onChange={(e) => setSearchArticulos(e.target.value)}
                      className="w-64 rounded-lg border border-border-dark-subtle bg-dark-primary py-2 pl-10 pr-4 text-sm text-text-dark-primary outline-none transition-all focus:ring-2 focus:ring-accent-cyan"
                    />
                  </div>
                </div>
              </div>

              {/* Grid de productos */}
              <div className="mb-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {displayedArticulos.map((articulo) => {
                  const detalleExistente = formData.detalles?.find(
                    (d) => d.articuloManufacturadoId === articulo.id
                  );
                  const isSelected = !!detalleExistente;
                  const cantidad = detalleExistente?.cantidad || 0;

                  return (
                    <div
                      key={articulo.id}
                      className={`relative rounded-xl border-2 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl ${
                        isSelected
                          ? 'scale-105 border-accent-cyan bg-accent-cyan/10 shadow-xl shadow-accent-cyan/20'
                          : 'border-border-dark-subtle bg-dark-surface hover:border-accent-cyan/50 hover:shadow-lg'
                      }`}
                    >
                      {/* Controles de cantidad */}
                      <div className="absolute right-3 top-3 flex items-center gap-2">
                        {isSelected ? (
                          <div className="flex items-center gap-1 rounded-lg bg-accent-cyan/20 px-2 py-1 backdrop-blur-sm">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleCantidadChange(articulo.id, cantidad - 1);
                              }}
                              className="flex h-6 w-6 items-center justify-center rounded-full bg-red-500 text-xs text-white transition-colors hover:bg-red-600"
                            >
                              <FontAwesomeIcon icon={faMinus} />
                            </button>
                            <span className="min-w-[24px] px-2 text-center text-sm font-semibold text-text-dark-primary">
                              {cantidad}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleCantidadChange(articulo.id, cantidad + 1);
                              }}
                              className="flex h-6 w-6 items-center justify-center rounded-full bg-green-500 text-xs text-white transition-colors hover:bg-green-600"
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
                            className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-border-dark-subtle transition-all hover:border-accent-cyan hover:bg-accent-cyan/10"
                          >
                            <FontAwesomeIcon
                              icon={faPlus}
                              className="text-sm text-text-dark-secondary hover:text-accent-cyan"
                            />
                          </button>
                        )}
                      </div>

                      <div className="p-4">
                        {/* Imagen del producto */}
                        <div className="mb-3 aspect-video overflow-hidden rounded-lg border border-border-dark-subtle bg-dark-surface">
                          {articulo.urlImagen ? (
                            <img
                              src={articulo.urlImagen}
                              alt={articulo.denominacion}
                              className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
                              onError={(e) => {
                                // Si la imagen falla al cargar, mostrar el ícono por defecto
                                (e.target as HTMLImageElement).style.display = 'none';
                                (e.target as HTMLImageElement).nextElementSibling?.classList.remove(
                                  'hidden'
                                );
                              }}
                            />
                          ) : null}
                          <div
                            className={`flex h-full w-full flex-col items-center justify-center ${
                              articulo.urlImagen ? 'hidden' : ''
                            }`}
                          >
                            <FontAwesomeIcon
                              icon={faUtensils}
                              className="mb-2 text-3xl text-text-dark-secondary/30"
                            />
                            <span className="px-2 text-center text-xs text-text-dark-secondary/50">
                              Sin imagen
                            </span>
                          </div>
                        </div>

                        {/* Información del producto */}
                        <div className="space-y-2">
                          <h3 className="line-clamp-2 text-sm font-semibold text-text-dark-primary">
                            {articulo.denominacion}
                          </h3>

                          {articulo.descripcion && (
                            <p className="line-clamp-2 text-xs text-text-dark-secondary">
                              {articulo.descripcion}
                            </p>
                          )}

                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-1">
                              <FontAwesomeIcon
                                icon={faDollarSign}
                                className="text-xs text-green-400"
                              />
                              <span className="font-mono text-sm font-medium text-text-dark-primary">
                                {(() => {
                                  const precio = Number(articulo.precioVenta || 0);
                                  return isNaN(precio) ? '0.00' : precio.toFixed(2);
                                })()}
                              </span>
                            </div>

                            {articulo.tiempoEstimadoCocina && (
                              <div className="flex items-center gap-1">
                                <FontAwesomeIcon
                                  icon={faClock}
                                  className="text-xs text-accent-cyan"
                                />
                                <span className="text-xs text-text-dark-secondary">
                                  {articulo.tiempoEstimadoCocina}min
                                </span>
                              </div>
                            )}
                          </div>

                          {/* Costo (opcional, para información interna) */}
                          {articulo.costo && (
                            <div className="text-xs text-text-dark-secondary">
                              Costo: $
                              {(() => {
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
                    className="bg-dark-hover hover:bg-dark-hover-strong inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm text-text-dark-secondary transition-colors"
                  >
                    <FontAwesomeIcon icon={faEye} />
                    {showAllArticulos
                      ? `Mostrar menos (6 de ${filteredArticulos.length})`
                      : `Ver todos (${filteredArticulos.length} productos)`}
                  </button>
                </div>
              )}

              {/* Resumen de productos seleccionados */}
              {formData.detalles && formData.detalles.length > 0 && (
                <div className="mt-4 rounded-lg border border-accent-cyan/20 bg-accent-cyan/10 p-4">
                  <h4 className="mb-2 text-sm font-medium text-text-dark-primary">
                    Productos en la promoción ({formData.detalles.length}):
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {formData.detalles.map((detalle) => {
                      const articulo = articulosManufacturados.find(
                        (a) => a.id === detalle.articuloManufacturadoId
                      );
                      return articulo ? (
                        <span
                          key={detalle.articuloManufacturadoId}
                          className="inline-flex items-center gap-2 rounded-full bg-accent-cyan/20 px-3 py-2 text-xs text-text-dark-primary"
                        >
                          <span className="font-medium">{articulo.denominacion}</span>
                          <span className="rounded-full bg-accent-cyan/30 px-2 py-1 text-xs font-bold">
                            x{detalle.cantidad}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDetalleToggle(detalle.articuloManufacturadoId);
                            }}
                            className="ml-1 transition-colors hover:text-red-400"
                          >
                            <FontAwesomeIcon icon={faTimes} />
                          </button>
                        </span>
                      ) : null;
                    })}
                  </div>

                  {/* Total de artículos */}
                  <div className="mt-2 text-xs text-text-dark-secondary">
                    Total de artículos:{' '}
                    {formData.detalles.reduce((total, detalle) => total + detalle.cantidad, 0)}{' '}
                    unidades
                  </div>
                </div>
              )}

              {filteredArticulos.length === 0 && searchArticulos && (
                <div className="py-8 text-center text-text-dark-secondary">
                  <FontAwesomeIcon icon={faSearch} className="mb-2 text-2xl opacity-50" />
                  <p>No se encontraron productos que coincidan con "{searchArticulos}"</p>
                </div>
              )}

              {/* Mensaje si no hay artículos en absoluto */}
              {articulosManufacturados.length === 0 && !searchArticulos && (
                <div className="py-8 text-center text-text-dark-secondary">
                  <FontAwesomeIcon icon={faUtensils} className="mb-2 text-2xl opacity-50" />
                  <p>No hay artículos manufacturados disponibles</p>
                  <p className="mt-1 text-sm">
                    Verifique que el servidor backend esté funcionando en el puerto 3000
                  </p>
                </div>
              )}
            </div>

            {/* Imagen */}
            <div>
              <label className="mb-2 block text-sm font-medium text-text-dark-secondary">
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
                  className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-3 text-text-dark-primary outline-none transition-all file:mr-4 file:rounded-lg file:border-0 file:bg-accent-cyan file:px-4 file:py-2 file:text-sm file:font-medium file:text-dark-primary hover:file:bg-accent-cyan-hover focus:ring-2 focus:ring-accent-cyan"
                />
              </div>

              {/* O URL de imagen */}
              <div className="mb-4">
                <input
                  type="url"
                  value={formData.urlImagen}
                  onChange={handleUrlImageChange}
                  className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-3 text-text-dark-primary outline-none transition-all focus:ring-2 focus:ring-accent-cyan"
                  placeholder="O pega una URL de imagen..."
                />
              </div>

              {/* Preview de imagen */}
              {imagePreview && (
                <div className="relative inline-block">
                  <img
                    src={imagePreview}
                    alt="Preview"
                    className="max-h-48 max-w-xs rounded-lg border border-border-dark-subtle"
                  />
                  <button
                    type="button"
                    onClick={removeImage}
                    className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-red-500 text-xs text-white transition-colors hover:bg-red-600"
                  >
                    <FontAwesomeIcon icon={faTimes} />
                  </button>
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
                      {id ? 'Actualizar Promoción' : 'Crear Promoción'}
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
