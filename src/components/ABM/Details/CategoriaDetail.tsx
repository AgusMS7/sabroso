import { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faTags,
  faArrowLeft,
  faPenToSquare,
  faTrashCan,
  faCalendar,
  faUsers,
  faBoxes,
  faLayerGroup,
  faImage
} from '@fortawesome/free-solid-svg-icons';
import { Button } from '../../Botones/Button';
import { ToastAlert, notify } from '../../Toast/ToastAlert';
import { CategoriaDto } from '../../../API/Types/categoria.types';
import { categoriaService } from '../../../API/Services/CategoriaService';
import { MoonLoader } from 'react-spinners';

export const CategoriaDetail = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  
  const [categoria, setCategoria] = useState<CategoriaDto | null>(null);
  const [subcategorias, setSubcategorias] = useState<CategoriaDto[]>([]);
  const [categoriaPadre, setCategoriaPadre] = useState<CategoriaDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [conteoArticulos, setConteoArticulos] = useState<number>(0);

  useEffect(() => {
    if (id) {
      cargarDatosCategoria(id);
    }
  }, [id]);

  const cargarDatosCategoria = async (categoriaId: string) => {
    setIsLoading(true);
    try {
      // Cargar datos principales de la categoría
      const categoriaData = await categoriaService.getCategoriaById(categoriaId);
      setCategoria(categoriaData);

      // Cargar subcategorías
      try {
        const subcategoriasData = await categoriaService.getSubcategorias(categoriaId);
        setSubcategorias(subcategoriasData);
      } catch (error) {
        setSubcategorias([]);
      }

      // Cargar categoría padre si existe
      if (categoriaData.categoriaId) {
        try {
          const padreData = await categoriaService.getCategoriaById(categoriaData.categoriaId);
          setCategoriaPadre(padreData);
        } catch (error) {
          setCategoriaPadre(null);
        }
      }

      // Verificar conteo de artículos
      try {
        const tieneArticulos = await categoriaService.tieneArticulos(categoriaId);
        setConteoArticulos(tieneArticulos ? 1 : 0); // Simplificado por ahora
      } catch (error) {
        setConteoArticulos(0);
      }

    } catch (error: any) {
      notify('Error al cargar categoría: ' + (error.message || 'Error desconocido'), 'error');
      navigate('/employee/ABM/Categorias');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!categoria) return;
    
    if (subcategorias.length > 0) {
      notify('No se puede eliminar una categoría que tiene subcategorías', 'error');
      return;
    }

    if (conteoArticulos > 0) {
      notify('No se puede eliminar una categoría que tiene productos asociados', 'error');
      return;
    }

    const confirmDelete = window.confirm('¿Estás seguro de que deseas eliminar esta categoría?');
    if (!confirmDelete) return;

    try {
      await categoriaService.deleteCategoria(categoria.id);
      navigate('/employee/ABM/Categorias');
    } catch (error: any) {
      notify('Error al eliminar categoría: ' + (error.message || 'Error desconocido'), 'error');
    }
  };

  if (isLoading) {
    return (
      <div className="bg-dark-primary min-h-screen flex items-center justify-center">
        <div className="text-center">
          <MoonLoader size={50} color="#00E0FF" />
          <p className="mt-4 text-text-dark-secondary">Cargando categoría...</p>
        </div>
      </div>
    );
  }

  if (!categoria) {
    return (
      <div className="bg-dark-primary min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-xl text-text-dark-primary mb-4">Categoría no encontrada</h2>
          <Button
            content="Volver a Categorías"
            callback={() => navigate('/employee/ABM/Categorias')}
            className="bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover px-6 py-2 rounded-lg"
          />
        </div>
      </div>
    );
  }

  return (
    <div className="bg-dark-primary min-h-screen p-4 md:p-8 lg:p-12 font-body">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 md:mb-8 gap-4">
          <Button
            content={<><FontAwesomeIcon icon={faArrowLeft} className="mr-2" />Volver a Categorías</>}
            type="button"
            callback={() => navigate('/employee/ABM/Categorias')}
            className="bg-dark-surface text-text-dark-secondary hover:bg-dark-surface/70 hover:text-accent-cyan px-4 py-2 rounded-lg shadow-sm transition-colors text-sm"
          />
          
          <div className="flex gap-2">
            <Link to={`/employee/ABM/Categorias/edit/${categoria.id}`}>
              <Button
                content={<><FontAwesomeIcon icon={faPenToSquare} className="mr-2" />Editar</>}
                className="bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover px-4 py-2 rounded-lg shadow-md transition-all text-sm"
              />
            </Link>
            <Button
              content={<><FontAwesomeIcon icon={faTrashCan} className="mr-2" />Eliminar</>}
              callback={handleDelete}
              className={`px-4 py-2 rounded-lg shadow-md transition-all text-sm ${
                subcategorias.length > 0 || conteoArticulos > 0
                  ? 'bg-gray-600 text-gray-400 cursor-not-allowed'
                  : 'bg-accent-magenta text-dark-primary hover:bg-accent-magenta-hover'
              }`}
              disabled={subcategorias.length > 0 || conteoArticulos > 0}
            />
          </div>
        </div>

        {/* Título y estado */}
        <div className="flex items-start gap-6 mb-8">
          {/* Imagen de la categoría */}
          <div className="w-24 h-24 rounded-xl overflow-hidden bg-dark-surface border border-border-dark-subtle flex-shrink-0">
            {categoria.urlImagen ? (
              <img
                src={categoria.urlImagen}
                alt={categoria.denominacion}
                className="w-full h-full object-cover"
                onError={(e) => {
                  const target = e.target as HTMLImageElement;
                  target.src = "/placeholder-category.svg";
                }}
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <FontAwesomeIcon icon={faImage} className="text-2xl text-text-dark-secondary" />
              </div>
            )}
          </div>

          <div className="flex-1">
            <h1 className="text-3xl font-display font-bold text-text-dark-primary">
              {categoria.denominacion}
            </h1>
            {categoria.descripcion && (
              <p className="text-text-dark-secondary mt-2 text-lg">
                {categoria.descripcion}
              </p>
            )}
            <div className="flex items-center gap-2 mt-3">
              {categoria.eliminado ? (
                <span className="px-3 py-1 bg-red-900/50 text-red-300 rounded-full text-sm font-medium">
                  Eliminada
                </span>
              ) : (
                <span className="px-3 py-1 bg-green-900/50 text-green-300 rounded-full text-sm font-medium">
                  Activa
                </span>
              )}
              {!categoria.categoriaId && (
                <span className="px-3 py-1 bg-accent-cyan/20 text-accent-cyan rounded-full text-sm font-medium">
                  Categoría Principal
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Información Principal */}
          <div className="lg:col-span-2">
            <div className="bg-dark-surface rounded-xl shadow-card-dark p-6 mb-6">
              <h2 className="text-xl font-display font-semibold text-text-dark-primary mb-4 flex items-center gap-2">
                <FontAwesomeIcon icon={faCalendar} className="text-accent-cyan" />
                Información General
              </h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-text-dark-secondary mb-1">
                    ID de Categoría
                  </label>
                  <p className="text-text-dark-primary font-mono bg-dark-primary/50 px-3 py-2 rounded-lg">
                    {categoria.id}
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-text-dark-secondary mb-1">
                    Denominación
                  </label>
                  <p className="text-text-dark-primary bg-dark-primary/50 px-3 py-2 rounded-lg">
                    {categoria.denominacion}
                  </p>
                </div>

                {categoria.descripcion && (
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-text-dark-secondary mb-1">
                      Descripción
                    </label>
                    <p className="text-text-dark-primary bg-dark-primary/50 px-3 py-2 rounded-lg">
                      {categoria.descripcion}
                    </p>
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-text-dark-secondary mb-1">
                    Imagen
                  </label>
                  <div className="bg-dark-primary/50 px-3 py-2 rounded-lg">
                    {categoria.urlImagen ? (
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-lg overflow-hidden bg-dark-surface border border-border-dark-subtle">
                          <img
                            src={categoria.urlImagen}
                            alt={categoria.denominacion}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              const target = e.target as HTMLImageElement;
                              target.src = "/placeholder-category.svg";
                            }}
                          />
                        </div>
                        <div>
                          <p className="text-text-dark-primary text-sm font-medium">Imagen configurada</p>
                          <a
                            href={categoria.urlImagen}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-accent-cyan text-xs hover:underline"
                          >
                            Ver imagen completa
                          </a>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 text-text-dark-secondary">
                        <FontAwesomeIcon icon={faImage} />
                        <span className="text-sm">Sin imagen configurada</span>
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-text-dark-secondary mb-1">
                    Fecha de Alta
                  </label>
                  <p className="text-text-dark-primary bg-dark-primary/50 px-3 py-2 rounded-lg">
                    {categoria.fechaAlta 
                      ? new Date(categoria.fechaAlta).toLocaleDateString('es-ES', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric'
                        })
                      : 'No disponible'
                    }
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-text-dark-secondary mb-1">
                    Última Modificación
                  </label>
                  <p className="text-text-dark-primary bg-dark-primary/50 px-3 py-2 rounded-lg">
                    {categoria.fechaModificacion 
                      ? new Date(categoria.fechaModificacion).toLocaleDateString('es-ES', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric'
                        })
                      : 'Sin modificaciones'
                    }
                  </p>
                </div>
              </div>
            </div>

            {/* Categoría Padre */}
            {categoriaPadre && (
              <div className="bg-dark-surface rounded-xl shadow-card-dark p-6 mb-6">
                <h2 className="text-xl font-display font-semibold text-text-dark-primary mb-4 flex items-center gap-2">
                  <FontAwesomeIcon icon={faLayerGroup} className="text-accent-cyan" />
                  Categoría Padre
                </h2>
                
                <div className="bg-dark-primary/50 rounded-lg p-4 border border-border-dark-subtle">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-semibold text-text-dark-primary">{categoriaPadre.denominacion}</h3>
                      <p className="text-sm text-text-dark-secondary">ID: {categoriaPadre.id}</p>
                    </div>
                    <Link to={`/employee/ABM/Categorias/${categoriaPadre.id}`}>
                      <Button
                        content="Ver Detalles"
                        className="bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover px-3 py-1 rounded-md text-sm"
                      />
                    </Link>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Panel Lateral */}
          <div className="space-y-6">
            {/* Estadísticas */}
            <div className="bg-dark-surface rounded-xl shadow-card-dark p-6">
              <h2 className="text-xl font-display font-semibold text-text-dark-primary mb-4 flex items-center gap-2">
                <FontAwesomeIcon icon={faUsers} className="text-accent-cyan" />
                Estadísticas
              </h2>
              
              <div className="space-y-4">
                <div className="flex items-center justify-between p-3 bg-dark-primary/50 rounded-lg">
                  <div className="flex items-center gap-2">
                    <FontAwesomeIcon icon={faLayerGroup} className="text-accent-magenta" />
                    <span className="text-text-dark-secondary text-sm">Subcategorías</span>
                  </div>
                  <span className="text-text-dark-primary font-semibold">{subcategorias.length}</span>
                </div>
                
                <div className="flex items-center justify-between p-3 bg-dark-primary/50 rounded-lg">
                  <div className="flex items-center gap-2">
                    <FontAwesomeIcon icon={faBoxes} className="text-accent-cyan" />
                    <span className="text-text-dark-secondary text-sm">Productos</span>
                  </div>
                  <span className="text-text-dark-primary font-semibold">{conteoArticulos > 0 ? 'Sí' : 'No'}</span>
                </div>
              </div>
            </div>

            {/* Subcategorías */}
            {subcategorias.length > 0 && (
              <div className="bg-dark-surface rounded-xl shadow-card-dark p-6">
                <h2 className="text-xl font-display font-semibold text-text-dark-primary mb-4 flex items-center gap-2">
                  <FontAwesomeIcon icon={faLayerGroup} className="text-accent-cyan" />
                  Subcategorías ({subcategorias.length})
                </h2>
                
                <div className="space-y-2">
                  {subcategorias.map((sub) => (
                    <div key={sub.id} className="bg-dark-primary/50 rounded-lg p-3 border border-border-dark-subtle">
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="font-medium text-text-dark-primary">{sub.denominacion}</h4>
                          <p className="text-xs text-text-dark-secondary">ID: {sub.id.substring(0, 8).toUpperCase()}</p>
                        </div>
                        <Link to={`/employee/ABM/Categorias/${sub.id}`}>
                          <Button
                            content="Ver"
                            className="bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover px-2 py-1 rounded text-xs"
                          />
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
      <ToastAlert />
    </div>
  );
};
