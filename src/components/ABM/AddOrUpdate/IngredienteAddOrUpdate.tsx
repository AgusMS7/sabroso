import { useParams, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { useAuth0 } from '@auth0/auth0-react';
import { useSucursal } from '../../../context/SucursalProvider';
import {
  // base_category, // Podría ser innecesario si InsumoDto maneja bien los nulos
  // base_ingredient, // Reemplazado por InsumoDto o CreateInsumoDto
  // base_unidad, // Podría ser innecesario
} from '../../../Interfaces/ABM/InterfaceDelivery'; // Revisar si aún se usan
// import { ArticuloInsumo } from '../../../Interfaces/ABM/ArticuloInsumo'; // Reemplazado por InsumoDto
import { RubroArticulo } from '../../../Interfaces/ABM/RubroArticulo'; // Mantener para el estado local de categoría seleccionada
import { UnidadDeMedidaModal } from './Modal/UnidadDeMedidaModal';
import { UnidadDeMedida } from '../../../Interfaces/ABM/UnidadDeMedida'; // Mantener para el estado local de unidad seleccionada
import { CategoryModal } from './Modal/CategoriaModal';
// import {
// createIngredienteThrottled,
// updateIngredienteThrottled,
// } from '../../../API/Requests/IngredienteRequests/IngredienteRequests'; // Eliminado
import { insumoService } from '../../../API/Services/InsumoService'; // Importado - servicio migrado
import { CreateInsumoDto, InsumoDto } from '../../../Interfaces/ABM/Insumo'; // Importado
import { handleChange, handleImageChange } from '../../../Utils/FormUtils';
import { Button } from '../../Botones/Button';
import { ClipLoader, MoonLoader } from 'react-spinners';
import { ToastAlert, notify } from '../../Toast/ToastAlert';
import { AxiosError } from 'axios';
import { ABMFormHeader } from '../Common/ABMFormHeader';
import { useRef } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faImage, faTrash, faTags, faRuler } from '@fortawesome/free-solid-svg-icons';
// import { getOne } from '../../../API/Requests/BaseRequests'; // Eliminado
import { DELAYED_REDIRECT_COMMON_TIME } from '../../../Utils/NavigationUtils';

// Estado inicial para el formulario, basado en CreateInsumoDto pero con campos opcionales para el form.
// Y también para RubroArticulo y UnidadDeMedida que son objetos completos en el form.
interface IngredienteFormData {
  denominacion: string;
  precioCompra?: number | string; // Permitir string para input, convertir a number antes de enviar
  stockActual?: number | string;
  stockMinimo?: number | string;
  stockMaximo?: number | string; // Asegúrate que este campo existe en tu CreateInsumoDto si lo necesitas
  esParaElaborar: boolean;
  precioVenta?: number | string; // Precio de venta para insumos vendibles
  urlImagen?: string;
  rubroArticuloId?: string; // Se usará para enviar
  unidadMedidaId?: string; // Se usará para enviar
  // Campos para manejar los objetos completos en el formulario
  rubroArticulo?: RubroArticulo | null; 
  unidadMedida?: UnidadDeMedida | null;
}

const initialIngredienteFormData: IngredienteFormData = {
  denominacion: '',
  precioCompra: '',
  stockActual: '',
  stockMinimo: '',
  stockMaximo: '',
  esParaElaborar: true, // Por defecto los insumos son para elaborar
  urlImagen: '',
  rubroArticulo: null,
  unidadMedida: null,
};


export const IngredienteAddOrUpdate = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { getAccessTokenSilently } = useAuth0();
  const { sucursalActiva } = useSucursal();

  // Usar IngredienteFormData para el estado del formulario
  const [formData, setFormData] = useState<IngredienteFormData>(initialIngredienteFormData);
  // Mantener estados separados para los objetos seleccionados en los modales si es más fácil
  const [categoria, setCategoria] = useState<RubroArticulo | null>(null);
  const [unidadDeMedida, setUnidadDeMedida] = useState<UnidadDeMedida | null>(null);
  const [imagen, setImagen] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingPage, setIsLoadingPage] = useState(false);
  const [initialSnapshot, setInitialSnapshot] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const removeImage = () => {
    setImagen(null);
    setFormData(prev => ({ ...prev, urlImagen: '' }));
  };

  // Serializa el estado relevante del form para detectar cambios
  const serializeFormState = (data: IngredienteFormData, cat: RubroArticulo | null, unidad: UnidadDeMedida | null, img: File | null) => {
    return JSON.stringify({
      denominacion: data.denominacion || '',
      precioCompra: data.precioCompra || '',
      stockActual: data.stockActual || '',
      stockMinimo: data.stockMinimo || '',
      stockMaximo: data.stockMaximo || '',
      esParaElaborar: !!data.esParaElaborar,
      precioVenta: data.precioVenta || '',
      urlImagen: data.urlImagen || '',
      rubroArticuloId: cat?.id || data.rubroArticuloId || '',
      unidadMedidaId: unidad?.id || data.unidadMedidaId || '',
      hasSelectedImageFile: !!img,
    });
  };

  // Verificar que hay sucursal activa
  useEffect(() => {
    if (!sucursalActiva) {
      notify('Debe seleccionar una sucursal antes de gestionar insumos', 'error');
      navigate('/employee/ABM/Ingredientes');
    }
  }, [sucursalActiva, navigate]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setIsSubmitting(true);

    if (!sucursalActiva) {
      notify('Debe seleccionar una sucursal antes de continuar', 'error');
      setIsSubmitting(false);
      return;
    }

    if (!categoria?.id) {
      notify('Debes seleccionar una categoría para el ingrediente', 'error');
      setIsSubmitting(false);
      return;
    }

    if (!unidadDeMedida?.id) {
      notify('Debes seleccionar una unidad de medida para el ingrediente', 'error');
      setIsSubmitting(false);
      return;
    }
    
    // Convertir campos numéricos de string a number
    const precioCompraNum = formData.precioCompra ? parseFloat(String(formData.precioCompra)) : 0;
    const stockActualNum = formData.stockActual ? parseInt(String(formData.stockActual), 10) : 0;
    const stockMinimoNum = formData.stockMinimo ? parseInt(String(formData.stockMinimo), 10) : 0;
    const stockMaximoNum = formData.stockMaximo ? parseInt(String(formData.stockMaximo), 10) : 0;
    const precioVentaNum = formData.precioVenta ? parseFloat(String(formData.precioVenta)) : undefined;

    if (isNaN(precioCompraNum) || isNaN(stockActualNum) || isNaN(stockMinimoNum) || isNaN(stockMaximoNum)) {
        notify('Verifica que los campos numéricos (precio, stocks) sean válidos.', 'error');
        setIsSubmitting(false);
        return;
    }

    if (precioVentaNum !== undefined && isNaN(precioVentaNum)) {
        notify('Verifica que el precio de venta sea un número válido.', 'error');
        setIsSubmitting(false);
        return;
    }

    const insumoPayload: CreateInsumoDto = {
      denominacion: formData.denominacion,
      precioCompra: precioCompraNum,
      stockActual: stockActualNum,
      stockMinimo: stockMinimoNum,
      stockMaximo: stockMaximoNum,
      esParaElaborar: formData.esParaElaborar,
      precioVenta: precioVentaNum, // Incluir el precio de venta
      rubroArticuloId: categoria.id,
      unidadMedidaId: unidadDeMedida.id,
      urlImagen: formData.urlImagen || undefined, // Enviar solo si hay valor
    };
    
    // Comentamos esta validación para hacer la imagen opcional
    // Si es un nuevo registro y no hay imagen seleccionada (y urlImagen no fue provista)
    // if (!id && !imagen && !insumoPayload.urlImagen) {
    //     notify('Debes seleccionar una imagen o proveer una URL para el nuevo ingrediente', 'error');
    //     setIsSubmitting(false);
    //     return;
    // }


    try {
      // Obtener token de Auth0
      const token = await getAccessTokenSilently();

      notify(`${id ? 'Actualizando' : 'Creando'} ingrediente... Por favor espera`, 'info');
      let response: InsumoDto;

      if (id) {
        // Para actualizar, solo enviamos los campos que cambiaron, o todos si es más simple
        // insumoService.updateInsumo espera Partial<CreateInsumoDto>
        // Aquí enviamos el payload completo para simplificar, el backend debería manejarlo.
        response = await insumoService.updateInsumo(id, insumoPayload, imagen || undefined, token);
      } else {
        // Crear nuevo ingrediente
        if (imagen) {
          response = await insumoService.createInsumoConImagen(insumoPayload, imagen, token);
        } else {
          // Si no hay archivo de imagen, se asume que urlImagen ya está en insumoPayload si se proveyó
          response = await insumoService.createInsumo(insumoPayload, token);
        }
      }
      
      notify(`Operación exitosa con ID: ${response.id}. Redirigiendo...`, 'success');
      
      setTimeout(() => {
        navigate('/employee/ABM/Ingredientes');
      }, DELAYED_REDIRECT_COMMON_TIME);
    } catch (err) {
      const error = err as AxiosError<any>; // Especificar 'any' o una interfaz de error esperada
      console.error('Error en el envío del formulario:', error);
      
      let errorMessage = error.message;
      if (error.response && error.response.data) {
         if (typeof error.response.data === 'string') {
            errorMessage = error.response.data;
        } else if (error.response.data.message) {
            if (Array.isArray(error.response.data.message)) {
                 errorMessage = error.response.data.message.join(', ');
            } else {
                 errorMessage = error.response.data.message;
            }
        } else {
            errorMessage = JSON.stringify(error.response.data);
        }
      }
      notify(`Error: ${errorMessage}`, 'error');
    } finally {
      setIsSubmitting(false);
    }
  }

  const setPropsOfExistentIngredient = async () => {
    if (!id) return;
    setIsLoadingPage(true);
    try {
      const token = await getAccessTokenSilently();
      const insumoData = await insumoService.getInsumoById(id, token);

      const loadedForm: IngredienteFormData = {
        denominacion: insumoData.denominacion || '',
        precioCompra: insumoData.precioCompra || '',
        stockActual: insumoData.stockActual || '',
        stockMinimo: insumoData.stockMinimo || '',
        stockMaximo: insumoData.stockMaximo || '',
        esParaElaborar: insumoData.esParaElaborar || false,
        precioVenta: insumoData.precioVenta || '',
        urlImagen: insumoData.urlImagen || '',
        rubroArticuloId: insumoData.rubroArticuloId || '',
        unidadMedidaId: insumoData.unidadMedidaId || '',
        rubroArticulo: insumoData.rubroArticulo || null,
        unidadMedida: insumoData.unidadMedida || null,
      };

      setFormData(loadedForm);

      if (insumoData.rubroArticulo) setCategoria(insumoData.rubroArticulo);
      if (insumoData.unidadMedida) setUnidadDeMedida(insumoData.unidadMedida);

      // Guardar snapshot inicial para detectar cambios
      setInitialSnapshot(serializeFormState(loadedForm, insumoData.rubroArticulo || null, insumoData.unidadMedida || null, null));

    } catch (err) {
      console.error('Error al cargar datos del ingrediente:', err);
      const error = err as AxiosError;
      notify(`Error al cargar datos: ${error.message}`, 'error');
    } finally {
      setIsLoadingPage(false);
    }
  };

  useEffect(() => {
    if (id) { // Solo llamar si hay un ID (modo edición)
      setPropsOfExistentIngredient();
    } else { // Modo creación, resetear el formulario
      setFormData(initialIngredienteFormData);
      setCategoria(null);
      setUnidadDeMedida(null);
      setImagen(null);
      // snapshot inicial para creación
      setInitialSnapshot(serializeFormState(initialIngredienteFormData, null, null, null));
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]); // Depender solo de 'id' para recargar o resetear

  // Handler genérico para los inputs del formulario principal
  const handleFormInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    
    let processedValue: string | number | boolean = value;

    if (type === 'checkbox') {
        processedValue = (e.target as HTMLInputElement).checked;
    } else if (type === 'number') {
        // Permitir que el string vacío o un número parcial se guarde en el estado como string
        // La validación y conversión a número se hará en handleSubmit
        processedValue = value;
    }

    setFormData(prev => ({
      ...prev,
      [name]: processedValue,
    }));
  };
  
  // Handler para cuando se selecciona una imagen
   const handleImageFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setImagen(file);
      // Limpiar urlImagen si se selecciona un archivo
      setFormData(prev => ({ ...prev, urlImagen: '' }));
    }
  };


  if (isLoadingPage && id) { // Mostrar loader solo si estamos cargando para editar
    return (
      <div className="flex justify-center items-center min-h-screen bg-dark-primary">
        <MoonLoader size={60} color="#00E0FF" />
        <p className="ml-4 text-text-dark-primary text-lg">Cargando datos del ingrediente...</p>
      </div>
    );
  }

  return (
    <div className="bg-dark-primary py-8 sm:py-12 lg:py-16 min-h-screen font-body">
      <div className="mx-auto max-w-screen-md px-4 md:px-8">
  {/* Determinar si hay cambios respecto al snapshot inicial */}
  {(() => {
    // current snapshot
    const currentSnapshot = serializeFormState(formData, categoria, unidadDeMedida, imagen);
    var isDirtyForm = initialSnapshot ? currentSnapshot !== initialSnapshot : false;
    return null;
  })()}
  <ABMFormHeader
    title={id === undefined ? 'Nuevo Insumo' : 'Editar Insumo'}
    backPath={'/employee/ABM/Ingredientes'}
    onSave={() => formRef.current?.requestSubmit()}
    saving={isSubmitting}
    confirmOnBack={/* prompt only when form is dirty */ initialSnapshot ? (serializeFormState(formData, categoria, unidadDeMedida, imagen) !== initialSnapshot) : false}
    confirmOnSave={!!id}
  />
  <div className="bg-dark-surface shadow-card-dark rounded-xl p-6 md:p-8">

          <form
            ref={formRef}
            id="ingrediente-form"
            encType="multipart/form-data"
            className={`grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-5 text-text-dark-secondary`}
            onSubmit={handleSubmit}
          >
            <div className="flex flex-col gap-2 md:col-span-2">
              <label htmlFor="denominacion" className="text-sm font-medium">Denominación</label>
              <input
                name={'denominacion'}
                id={'denominacion'}
                type="text"
                className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-2.5 text-sm text-text-dark-primary outline-none focus:ring-2 focus:ring-accent-cyan focus:border-accent-cyan transition-all"
                onChange={handleFormInputChange}
                value={formData.denominacion}
                required
              />
              <p className="text-xs text-text-dark-secondary/70 italic">Ej: Harina 000</p>
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor="precioCompra" className="text-sm font-medium">Precio de Compra</label>
              <input
                name={'precioCompra'}
                id={'precioCompra'}
                type="number"
                className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-2.5 text-sm text-text-dark-primary outline-none focus:ring-2 focus:ring-accent-cyan focus:border-accent-cyan transition-all"
                onChange={handleFormInputChange}
                value={formData.precioCompra || ''}
                required
                step="0.01"
              />
              <p className="text-xs text-text-dark-secondary/70 italic">Ej: 150.50</p>
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor="stockActual" className="text-sm font-medium">Stock Actual</label>
              <input
                name={'stockActual'}
                id={'stockActual'}
                type="number"
                className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-2.5 text-sm text-text-dark-primary outline-none focus:ring-2 focus:ring-accent-cyan focus:border-accent-cyan transition-all"
                onChange={handleFormInputChange}
                value={formData.stockActual || ''}
                required
                step="1"
              />
              <p className="text-xs text-text-dark-secondary/70 italic">Ej: 100</p>
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor="stockMinimo" className="text-sm font-medium">Stock Mínimo</label>
              <input
                name={'stockMinimo'}
                id={'stockMinimo'}
                type="number"
                className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-2.5 text-sm text-text-dark-primary outline-none focus:ring-2 focus:ring-accent-cyan focus:border-accent-cyan transition-all"
                onChange={handleFormInputChange}
                value={formData.stockMinimo || ''}
                required
                step="1"
              />
              <p className="text-xs text-text-dark-secondary/70 italic">Ej: 10</p>
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor="stockMaximo" className="text-sm font-medium">Stock Máximo</label>
              <input
                name={'stockMaximo'}
                id={'stockMaximo'}
                type="number"
                className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-2.5 text-sm text-text-dark-primary outline-none focus:ring-2 focus:ring-accent-cyan focus:border-accent-cyan transition-all"
                onChange={handleFormInputChange}
                value={formData.stockMaximo || ''}
                step="1"
              />
              <p className="text-xs text-text-dark-secondary/70 italic">Ej: 200</p>
            </div>

            <div className="flex items-center gap-3 md:col-span-2">
              <input
                type="checkbox"
                name="esParaElaborar"
                id="esParaElaborar"
                className="h-4 w-4 rounded border-gray-300 text-accent-cyan focus:ring-accent-cyan"
                checked={formData.esParaElaborar}
                onChange={handleFormInputChange}
              />
              <label htmlFor="esParaElaborar" className="text-sm font-medium">¿Es para elaborar?</label>
            </div>

            {!formData.esParaElaborar && (
              <div className="flex flex-col gap-2">
                <label htmlFor="precioVenta" className="text-sm font-medium">Precio de Venta <span className="text-red-500">*</span></label>
                <input
                  name={'precioVenta'}
                  id={'precioVenta'}
                  type="number"
                  className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-2.5 text-sm text-text-dark-primary outline-none focus:ring-2 focus:ring-accent-cyan focus:border-accent-cyan transition-all"
                  onChange={handleFormInputChange}
                  value={formData.precioVenta || ''}
                  step="0.01"
                  min="0"
                />
                <p className="text-xs text-text-dark-secondary/70 italic">Ej: 25.50</p>
              </div>
            )}

            <div className="flex flex-col gap-2 md:col-span-1">
              <label htmlFor="idRubroArticulo" className="text-sm font-medium">Categoría (Rubro)</label>
              <div className="flex items-center gap-3">
                <span className="flex-grow rounded-lg border border-border-dark-subtle bg-dark-primary min-h-[42px] px-4 py-2.5 text-sm text-text-dark-primary flex items-center truncate">{categoria ? categoria.denominacion : 'No seleccionada'}</span>
                <div className="flex-shrink-0">
                  <CategoryModal setRubroArticulo={setCategoria} id={id} triggerContent={<FontAwesomeIcon icon={faTags} />} iconOnly={true} triggerClassName="p-2 w-10 h-10 rounded-md bg-dark-primary text-text-dark-secondary hover:bg-dark-primary/80" />
                </div>
              </div>
              <p className="text-xs text-text-dark-secondary">Selecciona una categoría para el insumo.</p>
            </div>

            <div className="flex flex-col gap-2 md:col-span-1">
              <label htmlFor="idUnidadMedida" className="text-sm font-medium">Unidad de Medida</label>
              <div className="flex items-center gap-3">
                <span className="flex-grow rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-2.5 text-sm text-text-dark-primary min-h-[42px] flex items-center truncate">{unidadDeMedida ? `${unidadDeMedida.denominacion} (${unidadDeMedida.abreviatura})` : 'No seleccionada'}</span>
                <div className="flex-shrink-0">
                  <UnidadDeMedidaModal setUnidadDeMedida={setUnidadDeMedida} id={id} triggerContent={<FontAwesomeIcon icon={faRuler} />} iconOnly={true} triggerClassName="p-2 w-10 h-10 rounded-md bg-dark-primary text-text-dark-secondary hover:bg-dark-primary/80" />
                </div>
              </div>
              <p className="text-xs text-text-dark-secondary">Selecciona la unidad de medida.</p>
            </div>

            <div className="flex flex-col gap-2 md:col-span-2">
              <label htmlFor="imagenFile" className="text-sm font-medium">Imagen del Insumo</label>
              <div className="flex items-start gap-4">
                <div className="flex-shrink-0">
                  {(formData.urlImagen && !imagen) ? (
                    <img src={formData.urlImagen} alt={'Vista previa actual'} className="w-36 h-36 rounded-lg border-2 border-border-dark-subtle object-cover shadow-md" />
                  ) : imagen ? (
                    <img src={URL.createObjectURL(imagen)} alt={'Vista previa nueva imagen'} className="w-36 h-36 rounded-lg border-2 border-accent-cyan object-cover shadow-md" />
                  ) : (
                    <div className="w-36 h-36 rounded-lg border-2 border-border-dark-subtle bg-dark-primary flex items-center justify-center">
                      <FontAwesomeIcon icon={faImage} className="text-3xl text-text-dark-secondary/60" />
                    </div>
                  )}
                </div>

                <div className="flex flex-col items-start gap-2">
                  <input ref={fileInputRef} name="imagenFile" id="imagenFile" type="file" accept="image/*" className="hidden" onChange={handleImageFileChange} />
                  <div className="flex items-center gap-2">
                    <Button callback={() => fileInputRef.current?.click()} content={<FontAwesomeIcon icon={faImage} />} type="button" className="p-2 w-10 h-10 rounded-md bg-accent-cyan/10 text-accent-cyan hover:bg-accent-cyan hover:text-dark-primary transition-colors" title="Seleccionar imagen" />
                    {(formData.urlImagen || imagen) && (
                      <Button callback={removeImage} content={<FontAwesomeIcon icon={faTrash} />} type="button" className="p-2 w-10 h-10 rounded-md bg-accent-magenta/10 text-accent-magenta hover:bg-accent-magenta hover:text-dark-primary transition-colors" title="Eliminar imagen" />
                    )}
                  </div>
                  <p className="text-xs text-text-dark-secondary">Subí una imagen cuadrada o rectangular (opcional)</p>
                </div>
              </div>
            </div>

          </form>
        </div>
      </div>
      <ToastAlert />
    </div>
  );
};
