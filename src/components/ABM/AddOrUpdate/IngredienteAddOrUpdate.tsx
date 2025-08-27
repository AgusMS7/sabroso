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
import { HardDeleteButton } from '../../Botones/HardDeleteButton';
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

      setFormData({
        denominacion: insumoData.denominacion || '',
        // Los precios y stocks vienen como number o string, el input los manejará como string
        precioCompra: insumoData.precioCompra || '', 
        stockActual: insumoData.stockActual || '',
        stockMinimo: insumoData.stockMinimo || '',
        stockMaximo: insumoData.stockMaximo || '',
        esParaElaborar: insumoData.esParaElaborar || false,
        precioVenta: insumoData.precioVenta || '', // Cargar el precio de venta
        urlImagen: insumoData.urlImagen || '',
        rubroArticuloId: insumoData.rubroArticuloId || '',
        unidadMedidaId: insumoData.unidadMedidaId || '',
        // Los IDs se asignan al payload final, aquí guardamos los objetos completos
        rubroArticulo: insumoData.rubroArticulo || null,
        unidadMedida: insumoData.unidadMedida || null,
      });
      // También actualizamos los estados de categoría y unidadDeMedida si vienen en el insumo
      if (insumoData.rubroArticulo) {
        setCategoria(insumoData.rubroArticulo);
      }
      if (insumoData.unidadMedida) {
        setUnidadDeMedida(insumoData.unidadMedida);
      }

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
      // Opcional: mostrar preview si tienes un estado para ello
      // setFormData(prev => ({ ...prev, urlImagen: '' })); // Limpiar URL si se selecciona archivo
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
      <div className="mx-auto max-w-screen-lg px-4 md:px-8">
      <div className="mb-6 md:mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between">
      <Button
            type="button"
            content="Volver a Ingredientes"
            callback={() => navigate('/employee/ABM/Ingredientes')}
            className="bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover px-6 py-2 rounded-lg"
          />
          </div>
        <div className="bg-dark-surface shadow-card-dark rounded-xl p-6 md:p-8">
          
         
          <div className="mb-6 md:mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between">
          
            <div className="mb-4 sm:mb-0">
              <h2 className="text-center sm:text-left text-2xl lg:text-3xl font-display font-bold text-text-dark-primary">
                {id === undefined ? 'Nuevo Insumo' : 'Editar Insumo'} 
              </h2>
              <p className="text-center sm:text-left text-md text-accent-cyan font-medium">
                Gestión de Artículos Insumo
              </p>
            </div>
            {id !== undefined && 
              <HardDeleteButton 
                id={id} 
                endpoint={'articulos-insumo'} // Endpoint para hard delete si es diferente
                onDeleteSuccess={() => navigate('/employee/ABM/Ingredientes')} // Navegar tras borrado
              />}
          </div>

          <form
            encType="multipart/form-data"
            className={`grid grid-cols-1 sm:grid-cols-6 gap-x-6 gap-y-5 items-center text-text-dark-secondary`}
            onSubmit={handleSubmit} // Usar el handleSubmit refactorizado
          >
            <label htmlFor="denominacion" className="sm:col-span-2 sm:text-right text-sm font-medium">Denominación</label>
            <input
              name={'denominacion'}
              id={'denominacion'}
              type="text"
              placeholder="Ej: Harina 000"
              className="sm:col-span-4 w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-2.5 text-sm text-text-dark-primary placeholder:text-text-dark-secondary/60 outline-none focus:ring-2 focus:ring-accent-cyan focus:border-accent-cyan transition-all"
              onChange={handleFormInputChange} // Usar el nuevo handler
              value={formData.denominacion}
              required
            />

            <label htmlFor="precioCompra" className="sm:col-span-2 sm:text-right text-sm font-medium">Precio de Compra</label>
            <input
              name={'precioCompra'}
              id={'precioCompra'}
              type="number"
              placeholder="Ej: 150.50"
              className="sm:col-span-4 w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-2.5 text-sm text-text-dark-primary placeholder:text-text-dark-secondary/60 outline-none focus:ring-2 focus:ring-accent-cyan focus:border-accent-cyan transition-all"
              onChange={handleFormInputChange}
              value={formData.precioCompra || ''}
              required
              step="0.01"
            />

            <label htmlFor="stockActual" className="sm:col-span-2 sm:text-right text-sm font-medium">Stock Actual</label>
            <input
              name={'stockActual'}
              id={'stockActual'}
              type="number"
              className="sm:col-span-4 w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-2.5 text-sm text-text-dark-primary placeholder:text-text-dark-secondary/60 outline-none focus:ring-2 focus:ring-accent-cyan focus:border-accent-cyan transition-all"
              onChange={handleFormInputChange}
              placeholder="Ej: 100"
              value={formData.stockActual || ''}
              required
              step="1"
            />
            
            <label htmlFor="stockMinimo" className="sm:col-span-2 sm:text-right text-sm font-medium">Stock Mínimo</label>
            <input
              name={'stockMinimo'}
              id={'stockMinimo'}
              type="number"
              className="sm:col-span-4 w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-2.5 text-sm text-text-dark-primary placeholder:text-text-dark-secondary/60 outline-none focus:ring-2 focus:ring-accent-cyan focus:border-accent-cyan transition-all"
              onChange={handleFormInputChange}
              placeholder="Ej: 10"
              value={formData.stockMinimo || ''}
              required
              step="1"
            />
            
            <label htmlFor="stockMaximo" className="sm:col-span-2 sm:text-right text-sm font-medium">Stock Máximo</label>
            <input
              name={'stockMaximo'}
              id={'stockMaximo'}
              type="number"
              className="sm:col-span-4 w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-2.5 text-sm text-text-dark-primary placeholder:text-text-dark-secondary/60 outline-none focus:ring-2 focus:ring-accent-cyan focus:border-accent-cyan transition-all"
              onChange={handleFormInputChange}
              placeholder="Ej: 200"
              value={formData.stockMaximo || ''} // Asumiendo que stockMaximo puede ser opcional o requerido
              step="1"
            />
            
            <div className="sm:col-span-6 flex items-center">
              <input 
                type="checkbox" 
                name="esParaElaborar" 
                id="esParaElaborar"
                className="h-4 w-4 rounded border-gray-300 text-accent-cyan focus:ring-accent-cyan mr-2"
                checked={formData.esParaElaborar}
                onChange={handleFormInputChange}
              />
              <label htmlFor="esParaElaborar" className="text-sm font-medium" >¿Es para elaborar?</label>
            </div>

            {/* Campo Precio de Venta - Solo visible cuando NO es para elaborar */}
            {!formData.esParaElaborar && (
              <>
                <label htmlFor="precioVenta" className="sm:col-span-2 sm:text-right text-sm font-medium">
                  Precio de Venta <span className="text-red-500">*</span>
                </label>
                <input
                  name={'precioVenta'}
                  id={'precioVenta'}
                  type="number"
                  className="sm:col-span-4 w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-2.5 text-sm text-text-dark-primary placeholder:text-text-dark-secondary/60 outline-none focus:ring-2 focus:ring-accent-cyan focus:border-accent-cyan transition-all"
                  onChange={handleFormInputChange}
                  placeholder="Ej: 25.50"
                  value={formData.precioVenta || ''}
                  step="0.01"
                  min="0"
                />
              </>
            )}

            {/* Selector de Categoría (Rubro) */}
            <label htmlFor="idRubroArticulo" className="sm:col-span-2 sm:text-right text-sm font-medium">Categoría (Rubro)</label>
            <div className="sm:col-span-4 flex items-center gap-3">
              <span className="flex-grow rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-2.5 text-sm text-text-dark-primary min-h-[42px] flex items-center">
                {categoria ? categoria.denominacion : 'No seleccionada'}
              </span>
              <CategoryModal setRubroArticulo={setCategoria} id={id} />
            </div>

            {/* Selector de Unidad de Medida */}
            <label htmlFor="idUnidadMedida" className="sm:col-span-2 sm:text-right text-sm font-medium">Unidad de Medida</label>
            <div className="sm:col-span-4 flex items-center gap-3">
              <span className="flex-grow rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-2.5 text-sm text-text-dark-primary min-h-[42px] flex items-center">
                {unidadDeMedida ? `${unidadDeMedida.denominacion} (${unidadDeMedida.abreviatura})` : 'No seleccionada'}
              </span>
              <UnidadDeMedidaModal setUnidadDeMedida={setUnidadDeMedida} id={id} />
            </div>
            
            {/* Carga de Imagen */}
            <label htmlFor="imagenFile" className="sm:col-span-2 sm:text-right text-sm font-medium">Imagen del Insumo</label>
            <div className="sm:col-span-4 flex flex-col gap-3">
              {(formData.urlImagen && !imagen) && (
                <img
                  src={formData.urlImagen}
                  alt={'Vista previa actual'}
                  className="w-full max-w-xs h-auto rounded-lg border-2 border-border-dark-subtle object-cover shadow-md self-start"
                />
              )}
              {imagen && (
                <div className="self-start">
                  <p className="mb-1 text-xs text-text-dark-secondary">Nueva imagen seleccionada:</p>
                  <img
                    src={URL.createObjectURL(imagen)}
                    alt={'Vista previa nueva imagen'}
                    className="w-full max-w-xs h-auto rounded-lg border-2 border-accent-cyan object-cover shadow-md"
                  />
                </div>
              )}
              <input
                name="imagenFile" // Diferente de urlImagen para no sobreescribir estado del form innecesariamente
                id="imagenFile"
                type="file"
                accept="image/*"
                className="file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-accent-cyan file:text-dark-primary hover:file:bg-accent-cyan-hover w-full text-sm text-text-dark-secondary focus:outline-none focus:ring-2 focus:ring-accent-cyan focus:border-accent-cyan rounded-lg border border-border-dark-subtle bg-dark-primary cursor-pointer"
                onChange={handleImageFileChange} // Usar el handler específico
                // Quitar required si urlImagen puede ser suficiente
              />
              
           
            </div>

            {/* Botones de Acción */}
            <div className="sm:col-span-6 flex flex-col sm:flex-row justify-end items-center gap-3 pt-4 border-t border-border-dark-subtle/50 mt-4">
              <Button
                type="button"
                content="Cancelar"
                callback={() => navigate('/employee/ABM/Ingredientes')}
                className="w-full sm:w-auto bg-dark-primary text-text-dark-secondary hover:bg-dark-primary/70 px-6 py-2.5 rounded-lg shadow-sm hover:shadow-md transition-all text-sm font-medium"
              />
              <Button
                type="submit"
                content={isSubmitting ? <ClipLoader size={20} color="#121212" /> : (id ? 'Actualizar Insumo' : 'Crear Insumo')}
                disabled={isSubmitting}
                className="w-full sm:w-auto bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover px-6 py-2.5 rounded-lg shadow-md hover:shadow-lg transition-all text-sm font-semibold flex items-center justify-center"
              />
            </div>
          </form>
        </div>
      </div>
      <ToastAlert />
    </div>
  );
};
