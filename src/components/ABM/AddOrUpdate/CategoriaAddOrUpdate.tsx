import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faTags, faSave, faArrowLeft, faImage } from '@fortawesome/free-solid-svg-icons';
import { Button } from '../../Botones/Button';
import { ToastAlert, notify } from '../../Toast/ToastAlert';
import { CategoriaDto, CreateCategoriaDto, UpdateCategoriaDto } from '../../../API/Types/categoria.types';
import { categoriaService } from '../../../API/Services/CategoriaService';
import { MoonLoader } from 'react-spinners';
import { handleImageChange } from '../../../Utils/FormUtils';

export const CategoriaAddOrUpdate = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const isEditing = Boolean(id);

  const [formData, setFormData] = useState<CreateCategoriaDto>({
    denominacion: '',
    descripcion: '',
    categoriaId: undefined,
    urlImagen: ''
  });

  const [imagen, setImagen] = useState<File | null>(null);
  const [currentImageUrl, setCurrentImageUrl] = useState<string>('');
  const [categoriasPadre, setCategoriasPadre] = useState<CategoriaDto[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(isEditing);
  const [errors, setErrors] = useState<{ [key: string]: string }>({});

  useEffect(() => {
    cargarCategoriasPadre();
    if (isEditing && id) {
      cargarCategoria(id);
    }
  }, [isEditing, id]);

  const cargarCategoriasPadre = async () => {
    try {
      const categorias = await categoriaService.getCategoriasPadre();
      setCategoriasPadre(categorias);
    } catch (error: any) {
      notify('Error al cargar categorías padre: ' + (error.message || 'Error desconocido'), 'error');
    }
  };

  const cargarCategoria = async (categoriaId: string) => {
    setIsLoadingData(true);
    try {
      const categoria = await categoriaService.getCategoriaById(categoriaId);
      setFormData({
        denominacion: categoria.denominacion,
        descripcion: categoria.descripcion || '',
        categoriaId: categoria.categoriaId || undefined,
        urlImagen: categoria.urlImagen || ''
      });
      setCurrentImageUrl(categoria.urlImagen || '');
    } catch (error: any) {
      notify('Error al cargar categoría: ' + (error.message || 'Error desconocido'), 'error');
      navigate('/employee/ABM/Categorias');
    } finally {
      setIsLoadingData(false);
    }
  };

  const validarFormulario = (): boolean => {
    const newErrors: { [key: string]: string } = {};

    if (!formData.denominacion.trim()) {
      newErrors.denominacion = 'La denominación es requerida';
    } else if (formData.denominacion.trim().length < 2) {
      newErrors.denominacion = 'La denominación debe tener al menos 2 caracteres';
    } else if (formData.denominacion.trim().length > 255) {
      newErrors.denominacion = 'La denominación no puede exceder 255 caracteres';
    }

    if (formData.descripcion && formData.descripcion.length > 500) {
      newErrors.descripcion = 'La descripción no puede exceder 500 caracteres';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validarFormulario()) {
      return;
    }

    setIsLoading(true);
    try {
      if (isEditing && id) {
        const updateData: UpdateCategoriaDto = {
          denominacion: formData.denominacion.trim(),
          descripcion: formData.descripcion?.trim() || undefined,
          categoriaId: formData.categoriaId || undefined,
          // Si no se selecciona nueva imagen, mantener la URL actual
          urlImagen: imagen ? undefined : (currentImageUrl || undefined)
        };

        console.log('🔄 Actualizando categoría:', {
          id,
          updateData,
          hasNewImage: !!imagen,
          currentImageUrl,
          imageName: imagen?.name
        });

        // Siempre usar updateCategoriaWithImage para edición (maneja con y sin imagen)
        await categoriaService.updateCategoriaWithImage(id, updateData, imagen || undefined);
        notify('Categoría actualizada exitosamente', 'success');
      } else {
        const createData = {
          denominacion: formData.denominacion.trim(),
          descripcion: formData.descripcion?.trim() || undefined,
          categoriaId: formData.categoriaId || undefined,
          urlImagen: formData.urlImagen?.trim() || undefined
        };

        if (imagen) {
          // Crear con imagen
          await categoriaService.createCategoriaWithImage(createData, imagen);
        } else {
          // Crear sin imagen
          await categoriaService.createCategoria(createData);
        }
        notify('Categoría creada exitosamente', 'success');
      }

      navigate('/employee/ABM/Categorias');
    } catch (error: any) {
      const message = error.response?.data?.message || error.message || 'Error al guardar categoría';
      notify(message, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleInputChange = (field: keyof CreateCategoriaDto, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));

    // Limpiar error del campo cuando el usuario empiece a escribir
    if (errors[field]) {
      setErrors(prev => ({
        ...prev,
        [field]: ''
      }));
    }
  };

  if (isLoadingData) {
    return (
      <div className="bg-dark-primary min-h-screen flex items-center justify-center">
        <div className="text-center">
          <MoonLoader size={50} color="#00E0FF" />
          <p className="mt-4 text-text-dark-secondary">Cargando categoría...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-dark-primary min-h-screen p-4 md:p-8 lg:p-12 font-body">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6 md:mb-8">
          <Button
            content={<><FontAwesomeIcon icon={faArrowLeft} className="mr-2" />Volver a Categorías</>}
            type="button"
            callback={() => navigate('/employee/ABM/Categorias')}
            className="bg-dark-surface text-text-dark-secondary hover:bg-dark-surface/70 hover:text-accent-cyan px-4 py-2 rounded-lg shadow-sm transition-colors text-sm"
          />
        </div>

        {/* Título */}
        <div className="flex items-center gap-3 mb-6 md:mb-8">
          <FontAwesomeIcon icon={faTags} className="text-4xl lg:text-5xl text-accent-cyan drop-shadow-lg" />
          <div>
            <h1 className="text-2xl lg:text-3xl font-display font-bold text-text-dark-primary">
              {isEditing ? 'Editar Categoría' : 'Nueva Categoría'}
            </h1>
            <p className="text-text-dark-secondary">
              {isEditing ? 'Modifica los datos de la categoría' : 'Crea una nueva categoría para organizar tus productos'}
            </p>
          </div>
        </div>

        {/* Formulario */}
        <div className="bg-dark-surface rounded-xl shadow-card-dark p-6 md:p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Denominación */}
            <div>
              <label className="block text-sm font-medium text-text-dark-primary mb-2">
                Denominación *
              </label>
              <input
                type="text"
                value={formData.denominacion}
                onChange={(e) => handleInputChange('denominacion', e.target.value)}
                placeholder="Ej: Hamburguesas, Bebidas, Postres..."
                className={`w-full px-4 py-3 bg-dark-primary border rounded-lg text-text-dark-primary placeholder-text-dark-secondary focus:outline-none focus:ring-2 transition-colors ${
                  errors.denominacion
                    ? 'border-red-500 focus:ring-red-500'
                    : 'border-border-dark-subtle focus:border-accent-cyan focus:ring-accent-cyan'
                }`}
                maxLength={255}
              />
              {errors.denominacion && (
                <p className="mt-1 text-red-400 text-sm">{errors.denominacion}</p>
              )}
              <p className="mt-1 text-text-dark-secondary text-xs">
                {formData.denominacion.length}/255 caracteres
              </p>
            </div>

            {/* Descripción */}
            <div>
              <label className="block text-sm font-medium text-text-dark-primary mb-2">
                Descripción
              </label>
              <textarea
                value={formData.descripcion}
                onChange={(e) => handleInputChange('descripcion', e.target.value)}
                placeholder="Describe brevemente esta categoría..."
                rows={3}
                className="w-full px-4 py-3 bg-dark-primary border border-border-dark-subtle rounded-lg text-text-dark-primary placeholder-text-dark-secondary focus:outline-none focus:ring-2 focus:border-accent-cyan focus:ring-accent-cyan transition-colors resize-none"
                maxLength={500}
              />
              <p className="mt-1 text-text-dark-secondary text-xs">
                {(formData.descripcion || '').length}/500 caracteres
              </p>
            </div>

            {/* Imagen */}
            <div>
              <label className="block text-sm font-medium text-text-dark-primary mb-2">
                Imagen de la categoría
              </label>

              {/* Preview de imagen actual */}
              {(currentImageUrl || imagen) && (
                <div className="mb-4 p-4 bg-dark-primary/50 rounded-lg border border-border-dark-subtle">
                  <div className="flex items-center gap-4">
                    <div className="w-20 h-20 rounded-lg overflow-hidden bg-dark-surface border border-border-dark-subtle">
                      {imagen ? (
                        <img
                          src={URL.createObjectURL(imagen)}
                          alt="Preview"
                          className="w-full h-full object-cover"
                        />
                      ) : currentImageUrl ? (
                        <img
                          src={currentImageUrl}
                          alt="Imagen actual"
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            const target = e.target as HTMLImageElement;
                            target.src = "/placeholder-category.svg";
                          }}
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <FontAwesomeIcon icon={faImage} className="text-text-dark-secondary text-xl" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1">
                      <p className="text-text-dark-primary font-medium">
                        {imagen ? 'Nueva imagen seleccionada' : 'Imagen actual'}
                      </p>
                      <p className="text-text-dark-secondary text-sm">
                        {imagen ? imagen.name : 'Imagen desde URL'}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <input
                type="file"
                accept="image/*"
                onChange={(e) => handleImageChange(e, imagen, setImagen)}
                className="w-full cursor-pointer rounded-lg border border-border-dark-subtle bg-dark-primary text-sm text-text-dark-secondary file:mr-4 file:rounded-lg file:border-0 file:bg-accent-cyan file:px-4 file:py-2 file:text-sm file:font-semibold file:text-dark-primary hover:file:bg-accent-cyan-hover focus:border-accent-cyan focus:outline-none focus:ring-2 focus:ring-accent-cyan"
              />
              <small className="text-xs text-text-dark-secondary/80 block mt-1">
                {isEditing
                  ? 'Sube una nueva imagen solo si deseas cambiar la actual.'
                  : 'Selecciona una imagen para la categoría (opcional).'}
              </small>
            </div>

            {/* Categoría Padre */}
            <div>
              <label className="block text-sm font-medium text-text-dark-primary mb-2">
                Categoría Padre (Opcional)
              </label>
              <select
                value={formData.categoriaId || ''}
                onChange={(e) => handleInputChange('categoriaId', e.target.value)}
                className="w-full px-4 py-3 bg-dark-primary border border-border-dark-subtle rounded-lg text-text-dark-primary focus:outline-none focus:ring-2 focus:border-accent-cyan focus:ring-accent-cyan transition-colors"
              >
                <option value="">Sin categoría padre (Categoría principal)</option>
                {categoriasPadre
                  .filter(cat => !isEditing || cat.id !== id) // Evitar seleccionarse a sí misma
                  .map((categoria) => (
                    <option key={categoria.id} value={categoria.id}>
                      {categoria.denominacion}
                    </option>
                  ))}
              </select>
              <p className="mt-1 text-text-dark-secondary text-xs">
                Selecciona una categoría padre si esta es una subcategoría
              </p>
            </div>

            {/* Preview */}
            {formData.denominacion && (
              <div className="bg-dark-primary/50 rounded-lg p-4 border border-border-dark-subtle">
                <h4 className="text-sm font-medium text-text-dark-primary mb-2">Vista previa:</h4>
                <div className="flex items-center gap-2">
                  <FontAwesomeIcon icon={faTags} className="text-accent-cyan" />
                  <span className="text-text-dark-primary font-medium">{formData.denominacion}</span>
                  {formData.categoriaId && (
                    <>
                      <span className="text-text-dark-secondary">→</span>
                      <span className="text-accent-cyan text-sm">
                        Subcategoría de: {categoriasPadre.find(c => c.id === formData.categoriaId)?.denominacion}
                      </span>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* Botones */}
            <div className="flex flex-col sm:flex-row gap-4 pt-6">
              <Button
                type="submit"
                disabled={isLoading}
                content={
                  isLoading ? (
                    <>
                      <MoonLoader size={16} color="#ffffff" className="mr-2" />
                      {isEditing ? 'Actualizando...' : 'Creando...'}
                    </>
                  ) : (
                    <>
                      <FontAwesomeIcon icon={faSave} className="mr-2" />
                      {isEditing ? 'Actualizar Categoría' : 'Crear Categoría'}
                    </>
                  )
                }
                className={`flex-1 px-6 py-3 rounded-lg font-semibold transition-all duration-150 ${
                  isLoading
                    ? 'bg-gray-600 cursor-not-allowed'
                    : 'bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover shadow-md hover:shadow-lg'
                }`}
              />
              <Button
                type="button"
                callback={() => navigate('/employee/ABM/Categorias')}
                content="Cancelar"
                className="flex-1 sm:flex-none px-6 py-3 bg-dark-primary border border-border-dark-subtle text-text-dark-secondary hover:bg-dark-surface hover:text-accent-cyan rounded-lg transition-colors"
              />
            </div>
          </form>
        </div>
      </div>
      <ToastAlert />
    </div>
  );
};
