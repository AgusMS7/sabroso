import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faArrowLeft,
  faEdit,
  faTrash,
  faImage,
  faClock,
  faTag,
  faDollarSign,
  faBoxOpen,
  faExclamationTriangle,
  faUpload,
  faLink,
  faRestore
} from '@fortawesome/free-solid-svg-icons';
import { Button } from '../../components/Botones/Button';
import { Loader } from '../../components/Loader/Loader';
import { ToastAlert, notify } from '../../components/Toast/ToastAlert';
import { useAuth0 } from '@auth0/auth0-react';
import { ArticulosManufacturadosService } from '../../API/Requests/ProductoRequests/ArticulosManufacturadosService';
import { ArticuloManufacturadoCompleto, InsumoDetalle } from '../../Interfaces/ABM/ArticuloManufacturadoInterfaces';

interface UpdateImageModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUpdate: (type: 'file' | 'url', data: File | string) => void;
  loading: boolean;
}

const UpdateImageModal: React.FC<UpdateImageModalProps> = ({ isOpen, onClose, onUpdate, loading }) => {
  const [updateType, setUpdateType] = useState<'file' | 'url'>('file');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [imageUrl, setImageUrl] = useState('');
  const [preview, setPreview] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      // Crear preview
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (updateType === 'file' && selectedFile) {
      onUpdate('file', selectedFile);
    } else if (updateType === 'url' && imageUrl.trim()) {
      onUpdate('url', imageUrl.trim());
    }
  };

  const resetForm = () => {
    setSelectedFile(null);
    setImageUrl('');
    setPreview(null);
    setUpdateType('file');
  };

  useEffect(() => {
    if (!isOpen) {
      resetForm();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-dark-surface rounded-xl shadow-card-dark max-w-md w-full p-6">
        <h2 className="text-xl font-display text-accent-cyan mb-6">Actualizar Imagen</h2>
        
        {/* Selector de tipo */}
        <div className="flex gap-2 mb-6">
          <button
            type="button"
            onClick={() => setUpdateType('file')}
            className={`flex-1 py-2 px-4 rounded-lg transition-all ${
              updateType === 'file'
                ? 'bg-accent-cyan text-dark-primary'
                : 'bg-dark-primary text-text-dark-secondary hover:text-text-dark-primary'
            }`}
          >
            <FontAwesomeIcon icon={faUpload} className="mr-2" />
            Subir Archivo
          </button>
          <button
            type="button"
            onClick={() => setUpdateType('url')}
            className={`flex-1 py-2 px-4 rounded-lg transition-all ${
              updateType === 'url'
                ? 'bg-accent-cyan text-dark-primary'
                : 'bg-dark-primary text-text-dark-secondary hover:text-text-dark-primary'
            }`}
          >
            <FontAwesomeIcon icon={faLink} className="mr-2" />
            URL de Imagen
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          {updateType === 'file' ? (
            <div className="mb-6">
              <label className="block text-text-dark-secondary mb-2">Seleccionar archivo</label>
              <input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="w-full bg-dark-primary border border-border-dark-subtle rounded-lg p-3 text-text-dark-primary file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-accent-cyan file:text-dark-primary hover:file:bg-accent-cyan-hover"
              />
              {preview && (
                <div className="mt-4">
                  <img src={preview} alt="Preview" className="w-full h-40 object-cover rounded-lg" />
                </div>
              )}
            </div>
          ) : (
            <div className="mb-6">
              <label className="block text-text-dark-secondary mb-2">URL de la imagen</label>
              <input
                type="url"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://ejemplo.com/imagen.jpg"
                className="w-full bg-dark-primary border border-border-dark-subtle rounded-lg p-3 text-text-dark-primary placeholder-text-dark-tertiary focus:outline-none focus:border-accent-cyan"
              />
            </div>
          )}

          <div className="flex gap-3">
            <Button
              type="button"
              callback={() => onClose()}
              content="Cancelar"
              className="flex-1 bg-dark-primary hover:bg-dark-hover text-text-dark-primary border border-border-dark-subtle py-2 px-4 rounded-lg transition-all"
            />
            <Button
              type="submit"
              disabled={loading || (updateType === 'file' && !selectedFile) || (updateType === 'url' && !imageUrl.trim())}
              content={loading ? 'Actualizando...' : 'Actualizar'}
              className="flex-1 bg-accent-cyan hover:bg-accent-cyan-hover text-dark-primary font-semibold py-2 px-4 rounded-lg transition-all disabled:opacity-50"
            />
          </div>
        </form>
      </div>
    </div>
  );
};

export const ArticuloDetalleView: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, isAuthenticated, loginWithRedirect } = useAuth0();

  // Estados principales
  const [articulo, setArticulo] = useState<ArticuloManufacturadoCompleto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Estados de modales y operaciones
  const [showImageModal, setShowImageModal] = useState(false);
  const [operationLoading, setOperationLoading] = useState<string | null>(null);

  // Verificar autenticación
  useEffect(() => {
    if (!isAuthenticated || !user?.sub) {
      loginWithRedirect({ appState: { returnTo: `/articulos/${id}` } });
      return;
    }
  }, [isAuthenticated, user, loginWithRedirect, id]);

  // Cargar datos del artículo
  useEffect(() => {
    const fetchArticulo = async () => {
      if (!id || !isAuthenticated) return;

      setLoading(true);
      setError(null);

      try {
        // Intentar obtener versión completa primero
        let response;
        try {
          response = await ArticulosManufacturadosService.detailCompleto(id);
        } catch (err) {
          // Si falla, obtener versión simple
          response = await ArticulosManufacturadosService.detail(id);
        }

        const data = response.data;
        
        // Asegurar que tenga la estructura correcta
        const articuloCompleto: ArticuloManufacturadoCompleto = {
          ...data,
          insumos: data.insumos || []
        };

        setArticulo(articuloCompleto);
      } catch (error: any) {
        console.error('Error al cargar artículo:', error);
        setError(error.response?.data?.message || 'Error al cargar el producto');
        notify('Error al cargar el producto', 'error');
      } finally {
        setLoading(false);
      }
    };

    fetchArticulo();
  }, [id, isAuthenticated]);

  // Actualizar imagen
  const handleUpdateImage = async (type: 'file' | 'url', data: File | string) => {
    if (!id) return;

    setOperationLoading('image');
    try {
      if (type === 'file') {
        await ArticulosManufacturadosService.updateImage(id, data as File);
      } else {
        await ArticulosManufacturadosService.updateImageUrl(id, data as string);
      }

      notify('Imagen actualizada correctamente', 'success');
      setShowImageModal(false);
      
      // Recargar datos
      window.location.reload();
    } catch (error: any) {
      console.error('Error al actualizar imagen:', error);
      notify(error.response?.data?.message || 'Error al actualizar la imagen', 'error');
    } finally {
      setOperationLoading(null);
    }
  };

  // Eliminar artículo
  const handleDelete = async () => {
    if (!id || !articulo) return;

    if (!window.confirm(`¿Estás seguro de que deseas eliminar "${articulo.denominacion}"?`)) {
      return;
    }

    setOperationLoading('delete');
    try {
      await ArticulosManufacturadosService.softDelete(id);
      notify('Producto eliminado correctamente', 'success');
      navigate('/articulos');
    } catch (error: any) {
      console.error('Error al eliminar producto:', error);
      notify(error.response?.data?.message || 'Error al eliminar el producto', 'error');
    } finally {
      setOperationLoading(null);
    }
  };

  // Formatear precio
  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency: 'ARS',
      minimumFractionDigits: 2
    }).format(price);
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-dark-primary flex items-center justify-center">
        <Loader texto="Verificando autenticación..." />
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-dark-primary flex items-center justify-center">
        <Loader texto="Cargando producto..." />
      </div>
    );
  }

  if (error || !articulo) {
    return (
      <div className="min-h-screen bg-dark-primary flex flex-col items-center justify-center text-center p-8">
        <FontAwesomeIcon icon={faExclamationTriangle} className="text-red-500 text-6xl mb-6" />
        <h2 className="text-3xl font-display text-text-dark-primary mb-3">
          {error ? 'Error al Cargar Producto' : 'Producto No Encontrado'}
        </h2>
        <p className="text-text-dark-secondary mb-6 max-w-md">
          {error || 'No se pudo encontrar el producto solicitado.'}
        </p>
        <div className="flex gap-4">
          <Button
            type="button"
            callback={() => navigate('/articulos')}
            content="Volver al Listado"
            className="bg-accent-cyan hover:bg-accent-cyan-hover text-dark-primary font-semibold py-3 px-6 rounded-lg shadow-md hover:shadow-lg transition-all"
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-dark-primary p-6">
      <ToastAlert />
      
      <div className="container mx-auto max-w-4xl">
        {/* Header */}
        <div className="mb-6">
          <Button
            type="button"
            callback={() => navigate('/articulos')}
            content={
              <>
                <FontAwesomeIcon icon={faArrowLeft} className="mr-2" />
                Volver al Listado
              </>
            }
            className="mb-4 bg-dark-surface hover:bg-dark-hover text-accent-cyan font-semibold py-2 px-4 rounded-lg shadow-card-dark transition-all border border-border-dark-subtle"
          />
        </div>

        <div className="bg-dark-surface rounded-xl shadow-card-dark overflow-hidden">
          {/* Imagen y información principal */}
          <div className="lg:flex">
            {/* Imagen */}
            <div className="lg:w-1/2 relative">
              {articulo.urlImagen ? (
                <img
                  src={articulo.urlImagen}
                  alt={articulo.denominacion || 'Producto'}
                  className="w-full h-64 lg:h-96 object-cover"
                  onError={(e) => {
                    const target = e.target as HTMLImageElement;
                    target.src = '/burga.jpg'; // Imagen por defecto
                  }}
                />
              ) : (
                <div className="w-full h-64 lg:h-96 bg-dark-primary flex items-center justify-center">
                  <div className="text-center">
                    <FontAwesomeIcon icon={faImage} className="text-text-dark-tertiary text-6xl mb-4" />
                    <p className="text-text-dark-secondary">Sin imagen</p>
                  </div>
                </div>
              )}
              
              {/* Botón actualizar imagen */}
              <button
                onClick={() => setShowImageModal(true)}
                className="absolute top-4 right-4 bg-dark-primary bg-opacity-80 hover:bg-opacity-100 text-accent-cyan p-2 rounded-lg transition-all"
                title="Actualizar imagen"
              >
                <FontAwesomeIcon icon={faUpload} />
              </button>
            </div>

            {/* Información principal */}
            <div className="lg:w-1/2 p-6 lg:p-8">
              <div className="flex justify-between items-start mb-6">
                <div>
                  <h1 className="text-3xl font-display text-accent-cyan mb-2">
                    {articulo.denominacion}
                  </h1>
                  <p className="text-text-dark-secondary">
                    {articulo.descripcion || 'Sin descripción disponible'}
                  </p>
                </div>
              </div>

              {/* Información básica */}
              <div className="grid grid-cols-2 gap-4 mb-6">
                <div className="bg-dark-primary p-4 rounded-lg">
                  <div className="flex items-center text-accent-cyan mb-2">
                    <FontAwesomeIcon icon={faDollarSign} className="mr-2" />
                    <span className="font-medium">Precio de Venta</span>
                  </div>
                  <span className="text-2xl font-bold text-text-dark-primary">
                    {formatPrice(articulo.precioVenta || 0)}
                  </span>
                </div>

                <div className="bg-dark-primary p-4 rounded-lg">
                  <div className="flex items-center text-accent-magenta mb-2">
                    <FontAwesomeIcon icon={faClock} className="mr-2" />
                    <span className="font-medium">Tiempo de Cocina</span>
                  </div>
                  <span className="text-2xl font-bold text-text-dark-primary">
                    {articulo.tiempoEstimadoCocina || 0} min
                  </span>
                </div>
              </div>

              {/* Información adicional */}
              <div className="space-y-4 mb-6">
                {articulo.categoria && (
                  <div className="flex items-center">
                    <FontAwesomeIcon icon={faTag} className="text-accent-cyan mr-3" />
                    <span className="text-text-dark-secondary">Categoría:</span>
                    <span className="ml-2 text-text-dark-primary font-medium">
                      {articulo.categoria.denominacion}
                    </span>
                  </div>
                )}

                {articulo.costo && (
                  <div className="flex items-center">
                    <FontAwesomeIcon icon={faDollarSign} className="text-accent-magenta mr-3" />
                    <span className="text-text-dark-secondary">Costo:</span>
                    <span className="ml-2 text-text-dark-primary font-medium">
                      {formatPrice(articulo.costo)}
                    </span>
                  </div>
                )}

                <div className="flex items-center">
                  <FontAwesomeIcon icon={faBoxOpen} className="text-text-dark-tertiary mr-3" />
                  <span className="text-text-dark-secondary">ID:</span>
                  <span className="ml-2 text-text-dark-primary font-mono text-sm">
                    {articulo.id}
                  </span>
                </div>
              </div>

              {/* Botones de acción */}
              <div className="flex gap-3">
                <Button
                  type="button"
                  callback={() => navigate(`/articulos/${id}/editar`)}
                  content={
                    <>
                      <FontAwesomeIcon icon={faEdit} className="mr-2" />
                      Editar
                    </>
                  }
                  className="flex-1 bg-accent-cyan hover:bg-accent-cyan-hover text-dark-primary font-semibold py-3 px-4 rounded-lg transition-all"
                />
                <Button
                  type="button"
                  callback={handleDelete}
                  disabled={operationLoading === 'delete'}
                  content={
                    <>
                      <FontAwesomeIcon 
                        icon={operationLoading === 'delete' ? faClock : faTrash} 
                        className={`mr-2 ${operationLoading === 'delete' ? 'animate-spin' : ''}`}
                      />
                      {operationLoading === 'delete' ? 'Eliminando...' : 'Eliminar'}
                    </>
                  }
                  className="bg-red-600 hover:bg-red-700 text-white font-semibold py-3 px-4 rounded-lg transition-all disabled:opacity-50"
                />
              </div>
            </div>
          </div>

          {/* Lista de insumos */}
          {articulo.insumos && articulo.insumos.length > 0 && (
            <div className="border-t border-border-dark-subtle p-6 lg:p-8">
              <h2 className="text-xl font-display text-accent-cyan mb-6">Insumos Utilizados</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {articulo.insumos.map((insumo: InsumoDetalle) => (
                  <div key={insumo.id} className="bg-dark-primary p-4 rounded-lg">
                    <h3 className="font-semibold text-text-dark-primary mb-2">
                      {insumo.nombre}
                    </h3>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-text-dark-secondary">Cantidad:</span>
                      <span className="text-accent-cyan font-medium">
                        {insumo.cantidad} {insumo.unidadMedida || 'ud.'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Modal de actualización de imagen */}
      <UpdateImageModal
        isOpen={showImageModal}
        onClose={() => setShowImageModal(false)}
        onUpdate={handleUpdateImage}
        loading={operationLoading === 'image'}
      />
    </div>
  );
};

export default ArticuloDetalleView;
