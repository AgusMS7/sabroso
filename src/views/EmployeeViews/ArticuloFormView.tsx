import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth0 } from '@auth0/auth0-react';
import { ArticulosManufacturadosService } from '../../API/Requests/ProductoRequests/ArticulosManufacturadosService';
import * as CategoriaRequests from '../../API/Requests/CategoriaRequests/CategoriaRequests';
import { ArticuloFormData, LoadingState, ImageData } from '../../Interfaces/ABM/ArticuloManufacturadoInterfaces';

import { RubroArticulo as Categoria } from '../../Interfaces/ABM/RubroArticulo';

const ArticuloFormView: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth0();
  const isEditing = Boolean(id);

  // Estados principales
  const [formData, setFormData] = useState<ArticuloFormData>({
    denominacion: '',
    descripcion: '',
    tiempoEstimadoCocina: 0,
    precioVenta: 0,
    categoriaId: '',
    urlImagen: '',
    incluirInsumos: false,
    insumos: []
  });

  const [loadingState, setLoadingState] = useState<LoadingState>({
    loading: false,
    error: null,
    success: false
  });

  const [imageData, setImageData] = useState<ImageData>({
    file: null,
    url: null,
    preview: null
  });

  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [insumos, setInsumos] = useState<any[]>([]);
  const [useImageFile, setUseImageFile] = useState(false);

  // Cargar datos iniciales
  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    loadCategorias();
    loadInsumos();

    if (isEditing && id) {
      loadArticulo(id);
    }
  }, [isAuthenticated, isEditing, id]);
  const loadCategorias = async () => {
    try {
      const response = await CategoriaRequests.getAllFathers();
      setCategorias(response);
    } catch (error) {
      console.error('Error al cargar categorías:', error);
    }
  };

  const loadInsumos = async () => {
    try {
      // Aquí asumo que existe un endpoint para insumos
      // Si no existe, se puede crear después
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/insumos`);
      if (response.ok) {
        const data = await response.json();
        setInsumos(data);
      }
    } catch (error) {
      console.error('Error al cargar insumos:', error);
    }
  };
  const loadArticulo = async (articuloId: string) => {
    setLoadingState(prev => ({ ...prev, loading: true }));
    try {
      const response = await ArticulosManufacturadosService.getCompleteDetail(articuloId);
      const articulo = response.data;
      
      setFormData({
        denominacion: articulo.denominacion,
        descripcion: articulo.descripcion || '',
        tiempoEstimadoCocina: articulo.tiempoEstimadoCocina,
        precioVenta: articulo.precioVenta,
        categoriaId: articulo.categoria?.id || '',
        urlImagen: articulo.urlImagen || '',
        incluirInsumos: Boolean(articulo.insumos && articulo.insumos.length > 0),
        insumos: articulo.insumos?.map((ins: any) => ({
          insumoId: ins.id,
          cantidad: ins.cantidad
        })) || []
      });

      if (articulo.urlImagen) {
        setImageData(prev => ({
          ...prev,
          url: articulo.urlImagen,
          preview: articulo.urlImagen
        }));
      }

      setLoadingState(prev => ({ ...prev, loading: false }));
    } catch (error) {
      setLoadingState({
        loading: false,
        error: 'Error al cargar el artículo',
        success: false
      });
      console.error('Error al cargar artículo:', error);
    }
  };

  const handleInputChange = (field: keyof ArticuloFormData, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleImageFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const preview = URL.createObjectURL(file);
      setImageData({
        file,
        url: null,
        preview
      });
      setFormData(prev => ({ ...prev, urlImagen: '' }));
    }
  };

  const handleImageUrlChange = (url: string) => {
    setImageData({
      file: null,
      url,
      preview: url
    });
    setFormData(prev => ({ ...prev, urlImagen: url }));
  };

  const addInsumo = () => {
    setFormData(prev => ({
      ...prev,
      insumos: [...prev.insumos, { insumoId: '', cantidad: 0 }]
    }));
  };

  const removeInsumo = (index: number) => {
    setFormData(prev => ({
      ...prev,
      insumos: prev.insumos.filter((_, i) => i !== index)
    }));
  };

  const updateInsumo = (index: number, field: 'insumoId' | 'cantidad', value: string | number) => {
    setFormData(prev => ({
      ...prev,
      insumos: prev.insumos.map((insumo, i) => 
        i === index ? { ...insumo, [field]: value } : insumo
      )
    }));
  };

  const validateForm = (): boolean => {
    if (!formData.denominacion.trim()) {
      setLoadingState(prev => ({ ...prev, error: 'La denominación es requerida' }));
      return false;
    }
    if (formData.tiempoEstimadoCocina <= 0) {
      setLoadingState(prev => ({ ...prev, error: 'El tiempo de cocina debe ser mayor a 0' }));
      return false;
    }
    if (formData.precioVenta <= 0) {
      setLoadingState(prev => ({ ...prev, error: 'El precio de venta debe ser mayor a 0' }));
      return false;
    }
    if (!formData.categoriaId) {
      setLoadingState(prev => ({ ...prev, error: 'Debe seleccionar una categoría' }));
      return false;
    }
    if (formData.incluirInsumos && formData.insumos.length === 0) {
      setLoadingState(prev => ({ ...prev, error: 'Debe agregar al menos un insumo' }));
      return false;
    }
    return true;
  };  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    
    if (!validateForm()) return;

    setLoadingState(prev => ({ ...prev, loading: true, error: null }));

    try {
      // Datos base sin imagen
      const submitData = {
        denominacion: formData.denominacion,
        descripcion: formData.descripcion,
        tiempoEstimadoCocina: formData.tiempoEstimadoCocina,
        precioVenta: formData.precioVenta,
        categoriaId: formData.categoriaId,
        insumos: formData.incluirInsumos ? formData.insumos : []
      };

      if (isEditing && id) {
        // Actualización
        if (imageData.file) {
          // Actualizar imagen con archivo
          await ArticulosManufacturadosService.updateImage(id, imageData.file);
        } else if (formData.urlImagen && formData.urlImagen.trim() !== '') {
          // Actualizar imagen con URL
          await ArticulosManufacturadosService.updateImageUrl(id, formData.urlImagen);
        }
        
        // Actualizar datos básicos
        await ArticulosManufacturadosService.update(id, submitData);
      } else {        // Creación
        if (imageData.file) {
          // Crear con archivo - NO incluir urlImagen en submitData
          if (formData.incluirInsumos) {
            await ArticulosManufacturadosService.createCompleto(submitData, imageData.file);
          } else {
            await ArticulosManufacturadosService.create(submitData, imageData.file);
          }
        } else if (formData.urlImagen && formData.urlImagen.trim() !== '') {
          // Crear con URL de imagen
          const submitDataWithUrl = { ...submitData, imageUrl: formData.urlImagen };
          if (formData.incluirInsumos) {
            await ArticulosManufacturadosService.createCompletoWithUrl(submitDataWithUrl);
          } else {
            await ArticulosManufacturadosService.createWithUrl(submitDataWithUrl);
          }
        } else {
          // Crear sin imagen - NO incluir urlImagen en submitData
          if (formData.incluirInsumos) {
            await ArticulosManufacturadosService.createCompleto(submitData);
          } else {
            await ArticulosManufacturadosService.create(submitData);
          }
        }
      }

      setLoadingState({
        loading: false,
        error: null,
        success: true
      });

      setTimeout(() => {
        navigate('/empleado/articulos-manufacturados');
      }, 1500);

    } catch (error) {
      setLoadingState({
        loading: false,
        error: `Error al ${isEditing ? 'actualizar' : 'crear'} el artículo`,
        success: false
      });
      console.error('Error en submit:', error);
    }
  };

  const handleCancel = () => {
    navigate('/empleado/articulos-manufacturados');
  };

  if (loadingState.loading && isEditing) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Cargando artículo...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            {isEditing ? 'Editar Artículo Manufacturado' : 'Crear Artículo Manufacturado'}
          </h1>
          <p className="mt-2 text-gray-600">
            {isEditing ? 'Modifica los datos del artículo' : 'Completa los datos para crear un nuevo artículo'}
          </p>
        </div>

        {/* Alertas */}
        {loadingState.error && (
          <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
            {loadingState.error}
          </div>
        )}

        {loadingState.success && (
          <div className="mb-6 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded">
            {isEditing ? 'Artículo actualizado exitosamente' : 'Artículo creado exitosamente'}
          </div>
        )}

        {/* Formulario */}
        <form onSubmit={handleSubmit} className="bg-white shadow rounded-lg">
          <div className="p-6 space-y-6">
            {/* Información básica */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label htmlFor="denominacion" className="block text-sm font-medium text-gray-700">
                  Denominación *
                </label>
                <input
                  type="text"
                  id="denominacion"
                  value={formData.denominacion}
                  onChange={(e) => handleInputChange('denominacion', e.target.value)}
                  className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Nombre del artículo"
                  required
                />
              </div>

              <div>
                <label htmlFor="categoria" className="block text-sm font-medium text-gray-700">
                  Categoría *
                </label>
                <select
                  id="categoria"
                  value={formData.categoriaId}
                  onChange={(e) => handleInputChange('categoriaId', e.target.value)}
                  className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                  required
                >
                  <option value="">Seleccionar categoría</option>
                  {categorias.map((categoria) => (
                    <option key={categoria.id} value={categoria.id}>
                      {categoria.denominacion}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Descripción */}
            <div>
              <label htmlFor="descripcion" className="block text-sm font-medium text-gray-700">
                Descripción
              </label>
              <textarea
                id="descripcion"
                value={formData.descripcion}
                onChange={(e) => handleInputChange('descripcion', e.target.value)}
                rows={3}
                className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                placeholder="Descripción del artículo"
              />
            </div>

            {/* Tiempo y precio */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label htmlFor="tiempo" className="block text-sm font-medium text-gray-700">
                  Tiempo de Cocina (minutos) *
                </label>
                <input
                  type="number"
                  id="tiempo"
                  value={formData.tiempoEstimadoCocina}
                  onChange={(e) => handleInputChange('tiempoEstimadoCocina', parseInt(e.target.value) || 0)}
                  className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                  min="1"
                  required
                />
              </div>

              <div>
                <label htmlFor="precio" className="block text-sm font-medium text-gray-700">
                  Precio de Venta ($) *
                </label>
                <input
                  type="number"
                  id="precio"
                  value={formData.precioVenta}
                  onChange={(e) => handleInputChange('precioVenta', parseFloat(e.target.value) || 0)}
                  className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                  min="0"
                  step="0.01"
                  required
                />
              </div>
            </div>

            {/* Imagen */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Imagen del Artículo
              </label>
              
              <div className="flex items-center space-x-4 mb-4">
                <label className="flex items-center">
                  <input
                    type="radio"
                    checked={!useImageFile}
                    onChange={() => setUseImageFile(false)}
                    className="mr-2"
                  />
                  URL de imagen
                </label>
                <label className="flex items-center">
                  <input
                    type="radio"
                    checked={useImageFile}
                    onChange={() => setUseImageFile(true)}
                    className="mr-2"
                  />
                  Subir archivo
                </label>
              </div>

              {useImageFile ? (
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageFileChange}
                  className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                />
              ) : (
                <input
                  type="url"
                  value={formData.urlImagen}
                  onChange={(e) => handleImageUrlChange(e.target.value)}
                  className="block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                  placeholder="https://ejemplo.com/imagen.jpg"
                />
              )}

              {imageData.preview && (
                <div className="mt-4">
                  <img
                    src={imageData.preview}
                    alt="Vista previa"
                    className="h-32 w-32 object-cover rounded-lg border border-gray-300"
                  />
                </div>
              )}
            </div>

            {/* Insumos */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={formData.incluirInsumos}
                    onChange={(e) => handleInputChange('incluirInsumos', e.target.checked)}
                    className="mr-2"
                  />
                  <span className="text-sm font-medium text-gray-700">
                    Incluir insumos
                  </span>
                </label>
              </div>

              {formData.incluirInsumos && (
                <div className="space-y-4">
                  {formData.insumos.map((insumo, index) => (
                    <div key={index} className="flex items-center space-x-4 p-4 border border-gray-200 rounded-lg">
                      <select
                        value={insumo.insumoId}
                        onChange={(e) => updateInsumo(index, 'insumoId', e.target.value)}
                        className="flex-1 border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                      >
                        <option value="">Seleccionar insumo</option>
                        {insumos.map((ins) => (
                          <option key={ins.id} value={ins.id}>
                            {ins.denominacion}
                          </option>
                        ))}
                      </select>
                      
                      <input
                        type="number"
                        value={insumo.cantidad}
                        onChange={(e) => updateInsumo(index, 'cantidad', parseFloat(e.target.value) || 0)}
                        className="w-24 border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                        placeholder="Cantidad"
                        min="0"
                        step="0.01"
                      />
                      
                      <button
                        type="button"
                        onClick={() => removeInsumo(index)}
                        className="text-red-600 hover:text-red-800"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>
                  ))}

                  <button
                    type="button"
                    onClick={addInsumo}
                    className="w-full py-2 px-4 border-2 border-dashed border-gray-300 rounded-lg text-gray-600 hover:border-blue-500 hover:text-blue-600 transition-colors"
                  >
                    + Agregar Insumo
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Botones de acción */}
          <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex justify-end space-x-3">
            <button
              type="button"
              onClick={handleCancel}
              className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loadingState.loading}
              className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loadingState.loading ? (
                <>
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white inline" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Procesando...
                </>
              ) : (
                isEditing ? 'Actualizar Artículo' : 'Crear Artículo'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ArticuloFormView;
