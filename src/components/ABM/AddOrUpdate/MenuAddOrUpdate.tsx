import { useParams, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import {
  CreateMenuDto,
  MenuDto,
  MenuItemDto,
  TipoMenu,
  EstadoMenu,
  DiaSemana,
  ArticuloManufacturadoDto,
  SucursalDto,
  CreateMenuItemDto
} from '../../../Interfaces/ABM/Menu';
import MenuService from '../../../API/Requests/MenuRequests/MenuService';
import ArticulosManufacturadosService from '../../../API/Requests/ProductoRequests/ArticulosManufacturadosService';
// Necesitaremos un servicio para Sucursales si deben seleccionarse dinámicamente
// import SucursalService from '../../../API/Requests/SucursalRequests/SucursalService'; 
import { AxiosError, AxiosResponse } from 'axios';
import { Button } from '../../Botones/Button';
import { ClipLoader, MoonLoader } from 'react-spinners';
import { ToastAlert, notify } from '../../Toast/ToastAlert';
import { DELAYED_REDIRECT_COMMON_TIME } from '../../../Utils/NavigationUtils';
import { formatDateToInputTypeDate } from '../../../Utils/DateUtils'; // CAMBIO AQUÍ
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faPlus, faEdit, faTrash, faTimes } from '@fortawesome/free-solid-svg-icons';

interface MenuFormData extends Omit<CreateMenuDto, 'sucursalId' | 'tipo' | 'estado' | 'diasSemana' | 'fechaInicio' | 'fechaFin'> {
  // Campos que en el form pueden ser diferentes o necesitar procesamiento
  fechaInicio: string; // Mantener como string para el input type="date"
  fechaFin?: string;
  tipo?: TipoMenu;
  estado?: EstadoMenu;
  diasSemana?: DiaSemana[];
  sucursalId?: string; // Para el select
  // Para la imagen
  imagenFile?: File | null;
  imagenUrl?: string; // Para mostrar la imagen actual o una URL
}

const initialMenuFormData: MenuFormData = {
  nombre: '',
  descripcion: '',
  tipo: undefined, // O un valor por defecto ej: TipoMenu.ALMUERZO
  estado: EstadoMenu.ACTIVO, // Valor por defecto
  fechaInicio: formatDateToInputTypeDate(new Date()), // CAMBIO AQUÍ: Hoy por defecto
  fechaFin: '',
  horaInicio: '00:00',
  horaFin: '23:59',
  imagenUrl: '',
  imagenFile: null,
  diasSemana: [],
  disponible: true,
  orden: 0,
  sucursalId: '', // Debería cargarse o tener un default
};

interface MenuItemFormData {
  // Similar a CreateMenuItemDto, pero para el form. ArticuloManufacturado se maneja por ID.
  articuloManufacturadoId: string;
  // Guardamos el objeto para mostrar el nombre en el form/modal
  articuloManufacturado?: ArticuloManufacturadoDto | null; 
  precioVentaMenuItem: number | string; // string durante la edición
  disponible: boolean;
  orden: number | string; // string durante la edición
  // Para identificar si es un item existente o nuevo en el form
  id?: string; // ID del MenuItemDto si ya existe en backend
  tempId?: string; // ID temporal para items nuevos en el form, antes de guardar el menú
}

const initialMenuItemFormData: MenuItemFormData = {
  articuloManufacturadoId: '',
  articuloManufacturado: null,
  precioVentaMenuItem: '',
  disponible: true,
  orden: 0,
};

export const MenuAddOrUpdate = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [menuFormData, setMenuFormData] = useState<MenuFormData>(initialMenuFormData);
  const [menuItems, setMenuItems] = useState<MenuItemDto[]>([]); // Para los items del menú
  const [sucursales, setSucursales] = useState<SucursalDto[]>([]); // Para el selector de sucursales
  const [articulos, setArticulos] = useState<ArticuloManufacturadoDto[]>([]); // Para el selector de artículos para menu items
  
  const [isLoadingPage, setIsLoadingPage] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [isMenuItemModalOpen, setIsMenuItemModalOpen] = useState(false);
  const [editingMenuItem, setEditingMenuItem] = useState<MenuItemFormData | null>(null);
  // Para almacenar la lista original de menu items en modo edición para la sincronización
  const [originalMenuItems, setOriginalMenuItems] = useState<MenuItemDto[]>([]);

  // Cargar datos para edición y datos necesarios para selectores (sucursales, artículos)
  useEffect(() => {
    const fetchData = async () => {
      setIsLoadingPage(true);
      try {
        // Cargar sucursales (ejemplo, necesitarás el servicio)
        // const sucursalesData = await SucursalService.getSucursales();
        // setSucursales(sucursalesData);
        // if (sucursalesData.length > 0 && !id) { // Default a la primera sucursal si es nuevo
        //   setMenuFormData(prev => ({...prev, sucursalId: sucursalesData[0].id}));
        // }

        // Cargar artículos manufacturados
        try {
          const response: AxiosResponse<ArticuloManufacturadoDto[]> = await ArticulosManufacturadosService.list();
          setArticulos(response.data); 
        } catch (articulosError) {
            const axiosArticulosError = articulosError as AxiosError;
            notify(`Error al cargar artículos: ${axiosArticulosError.message}`, 'error');
        }

        if (id) {
          const menuData = await MenuService.getMenuById(id);
          setMenuFormData({
            ...menuData,
            fechaInicio: formatDateToInputTypeDate(menuData.fechaInicio), // CAMBIO AQUÍ: Formatear para input date
            fechaFin: menuData.fechaFin ? formatDateToInputTypeDate(menuData.fechaFin) : '', // CAMBIO AQUÍ
            imagenUrl: menuData.imagen || '',
            imagenFile: null, // Resetear file en carga
            // sucursalId ya vendrá en menuData.sucursalId
          });
          setMenuItems(menuData.menuItems || []);
          setOriginalMenuItems(menuData.menuItems || []); // Guardar original para sync
        } else {
          // Modo creación: resetear a initial o con sucursal por defecto si ya se cargaron
           setMenuFormData(prev => ({
            ...initialMenuFormData, 
            sucursalId: String(prev.sucursalId || (sucursales.length > 0 ? sucursales[0].id : '')) // Asegurar string
          }));
           setMenuItems([]);
           setOriginalMenuItems([]); 
        }
      } catch (err) {
        const axiosError = err as AxiosError;
        const errorMsg = axiosError.message || 'Error al cargar datos necesarios para el formulario.';
        setError(errorMsg);
        notify(errorMsg, 'error');
      } finally {
        setIsLoadingPage(false);
      }
    };
    fetchData();
  }, [id]); // Sucursales podría ser una dependencia si se carga aquí

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    
    if (type === 'checkbox') {
      setMenuFormData(prev => ({ ...prev, [name]: (e.target as HTMLInputElement).checked }));
    } else if (name === 'diasSemana') {
      const options = (e.target as HTMLSelectElement).options;
      const selectedDias: DiaSemana[] = [];
      for (let i = 0; i < options.length; i++) {
        if (options[i].selected) {
          selectedDias.push(options[i].value as DiaSemana);
        }
      }
      setMenuFormData(prev => ({ ...prev, diasSemana: selectedDias }));
    } else {
      setMenuFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleImageFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setMenuFormData(prev => ({ ...prev, imagenFile: file, imagenUrl: URL.createObjectURL(file) }));
    } else {
      setMenuFormData(prev => ({ ...prev, imagenFile: null })); // Permitir quitar la selección
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!menuFormData.sucursalId && sucursales.length > 0) { 
      notify('Debe seleccionar una sucursal.', 'error');
      return;
    }
    if (!menuFormData.tipo) {
        notify('Debe seleccionar un tipo de menú.', 'error');
        return;
    }

    setIsSubmitting(true);
    setError(null);

    const payload: CreateMenuDto = {
      nombre: menuFormData.nombre,
      descripcion: menuFormData.descripcion,
      tipo: menuFormData.tipo as TipoMenu, 
      estado: menuFormData.estado || EstadoMenu.ACTIVO,
      fechaInicio: menuFormData.fechaInicio, 
      fechaFin: menuFormData.fechaFin || undefined,
      horaInicio: menuFormData.horaInicio,
      horaFin: menuFormData.horaFin,
      imagen: menuFormData.imagenFile ? undefined : menuFormData.imagenUrl,
      diasSemana: menuFormData.diasSemana,
      disponible: menuFormData.disponible === undefined ? true : menuFormData.disponible,
      orden: Number(menuFormData.orden) || 0,
      sucursalId: menuFormData.sucursalId || '',
    };

    // Limpiar el payload de campos undefined que podrían causar problemas con JSON.stringify o FormData
    Object.keys(payload).forEach(keyStr => {
        const key = keyStr as keyof CreateMenuDto;
        if (payload[key] === undefined) {
            delete payload[key];
        }
    });

    try {
      let savedMenu: MenuDto;
      if (id) {
        if (menuFormData.imagenFile) {
            savedMenu = await MenuService.updateMenuWithImage(id, payload, menuFormData.imagenFile); 
            notify('Menú actualizado con imagen correctamente', 'success');
        } else {
            savedMenu = await MenuService.updateMenu(id, payload); 
            notify('Menú actualizado correctamente', 'success');
        }
      } else {
        if (menuFormData.imagenFile) {
            savedMenu = await MenuService.createMenuWithImage(payload, menuFormData.imagenFile);
            notify('Menú creado con imagen correctamente', 'success');
        } else {
            savedMenu = await MenuService.createMenu(payload);
            notify('Menú creado correctamente', 'success');
        }
      }
      
      // Sincronizar MenuItems después de guardar el menú principal
      if (savedMenu && savedMenu.id) {
        const menuId = savedMenu.id;

        // 1. Identificar ítems a ELIMINAR
        for (const originalItem of originalMenuItems) {
          const isInCurrentItems = menuItems.some(item => item.id === originalItem.id);
          if (!isInCurrentItems && originalItem.id) { 
            try {
              await MenuService.deleteMenuItem(originalItem.id); 
              notify(`Artículo "${originalItem.articuloManufacturado?.denominacion || originalItem.articuloManufacturadoId}" eliminado del menú.`, 'info'); // USAR .denominacion
            } catch (itemError) {
              const axiosItemError = itemError as AxiosError;
              notify(`Error al eliminar el artículo "${originalItem.articuloManufacturado?.denominacion}": ${axiosItemError.message}`, 'error'); // USAR .denominacion
            }
          }
        }

        // 2. Identificar ítems a ACTUALIZAR o AÑADIR
        for (const currentItem of menuItems) {
          const createOrUpdateItemDto: CreateMenuItemDto = { // Usar CreateMenuItemDto
            menuId: menuId,
            articuloManufacturadoId: currentItem.articuloManufacturadoId,
            // Asegurarse que precioVentaMenuItem sea un número o undefined.
            // Si viene de un input, puede ser string.
            precioVentaMenuItem: typeof currentItem.precioVentaMenuItem === 'string' ? parseFloat(currentItem.precioVentaMenuItem) : currentItem.precioVentaMenuItem,
            disponible: currentItem.disponible,
            orden: typeof currentItem.orden === 'string' ? parseInt(currentItem.orden, 10) : currentItem.orden,
          };

          if (currentItem.id && originalMenuItems.some(orig => orig.id === currentItem.id)) {
            // Ítem existente para ACTUALIZAR
            try {
              await MenuService.updateMenuItem(currentItem.id, createOrUpdateItemDto);
              notify(`Artículo "${currentItem.articuloManufacturado?.denominacion || currentItem.articuloManufacturadoId}" actualizado en el menú.`, 'info'); // USAR .denominacion
            } catch (itemError) {
              const axiosItemError = itemError as AxiosError;
              notify(`Error al actualizar el artículo "${currentItem.articuloManufacturado?.denominacion}": ${axiosItemError.message}`, 'error'); // USAR .denominacion
            }
          } else if (!currentItem.id) {
            // Ítem nuevo para AÑADIR
            try {
              // El DTO para addMenuItem no debe incluir menuId directamente en el objeto itemData,
              // ya que se pasa como primer argumento al método del servicio.
              const { menuId: _, ...itemDataForService } = createOrUpdateItemDto;
              await MenuService.addMenuItem(menuId, itemDataForService);
              notify(`Artículo "${currentItem.articuloManufacturado?.denominacion || currentItem.articuloManufacturadoId}" añadido al menú.`, 'info'); 
            } catch (itemError) {
              const axiosItemError = itemError as AxiosError;
              notify(`Error al añadir el artículo "${currentItem.articuloManufacturado?.denominacion}": ${axiosItemError.message}`, 'error'); // USAR .denominacion
            }
          }
        }
        setOriginalMenuItems([...menuItems]); // Sincronizar originalMenuItems con los actuales
      }

      setTimeout(() => {
        navigate('/employee/ABM/Menus'); // Ajustar la ruta de redirección
      }, DELAYED_REDIRECT_COMMON_TIME);

    } catch (err) {
      const axiosError = err as AxiosError<any>; // Especificar 'any' o un tipo más específico para error.response.data
      let errorMsg = 'Error al guardar el menú.';
      if (axiosError.response && axiosError.response.data) {
        const errorData = axiosError.response.data;
        if (typeof errorData === 'string') {
          errorMsg = errorData;
        } else if (errorData.message) {
          errorMsg = errorData.message;
        } else if (Array.isArray(errorData.errors) && errorData.errors.length > 0) {
          errorMsg = errorData.errors.map((e: any) => e.msg || 'Error desconocido').join(', ');
        } else if (errorData.error) {
            errorMsg = errorData.error;
        }
      } else {
        errorMsg = axiosError.message || 'Error al guardar el menú.';
      }
      setError(errorMsg);
      notify(errorMsg, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };
  
  const handleOpenMenuItemModal = (itemToEdit?: MenuItemDto | MenuItemFormData) => {
    if (itemToEdit) {
      let articuloId: string | undefined;
      let currentArticulo: ArticuloManufacturadoDto | null = null;
      let currentPrecio: string | number | undefined = undefined;

      // Determinar el ID del artículo y el precio basado en el tipo de itemToEdit
      if ('articuloManufacturadoId' in itemToEdit && itemToEdit.articuloManufacturadoId) {
        // Si es MenuItemFormData o MenuItemDto con articuloManufacturadoId directamente
        articuloId = String(itemToEdit.articuloManufacturadoId); 
        currentArticulo = (itemToEdit as MenuItemFormData).articuloManufacturado || null;
        currentPrecio = (itemToEdit as MenuItemFormData).precioVentaMenuItem; 
        if (currentPrecio === undefined && 'precioVentaMenuItem' in itemToEdit) {
             currentPrecio = (itemToEdit as MenuItemDto).precioVentaMenuItem; // Fallback a MenuItemDto si existe
        }
      } else if ((itemToEdit as MenuItemDto).articuloManufacturado && (itemToEdit as MenuItemDto).articuloManufacturado?.id) {
        // Si es MenuItemDto con el objeto articuloManufacturado completo
        const dtoItem = itemToEdit as MenuItemDto;
        const artMan = dtoItem.articuloManufacturado; // Usar una nueva variable
        // En este punto, artMan no debería ser undefined y artMan.id tampoco debido a la condición del if
        articuloId = String(artMan!.id); // Usar non-null assertion o una comprobación adicional si es necesario
        currentArticulo = artMan || null; // Asegurar null si artMan es undefined (aunque la condición lo previene)
        currentPrecio = dtoItem.precioVentaMenuItem;
      }

      const articuloSeleccionado = articuloId ? articulos.find(a => String(a.id) === articuloId) : null;

      setEditingMenuItem({
        id: itemToEdit.id ? String(itemToEdit.id) : undefined,
        tempId: (itemToEdit as MenuItemFormData).tempId,
        articuloManufacturadoId: articuloId || '',
        articuloManufacturado: articuloSeleccionado || currentArticulo || null,
        precioVentaMenuItem: currentPrecio !== undefined ? String(currentPrecio) : '', // Para el input
        disponible: itemToEdit.disponible !== undefined ? itemToEdit.disponible : true,
        orden: itemToEdit.orden !== undefined ? String(itemToEdit.orden) : '0', // Para el input
      });
    } else {
      // Nuevo item
      setEditingMenuItem({ ...initialMenuItemFormData, tempId: `temp-${Date.now()}-${Math.random().toString(36).substr(2, 9)}` });
    }
    setIsMenuItemModalOpen(true);
  };

  const handleCloseMenuItemModal = () => {
    setIsMenuItemModalOpen(false);
    setEditingMenuItem(null);
  };

  const handleMenuItemFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    if (!editingMenuItem) return;
    const { name, value, type } = e.target;

    if (type === 'checkbox') {
      setEditingMenuItem(prev => prev ? { ...prev, [name]: (e.target as HTMLInputElement).checked } : null);
    } else if (name === 'articuloManufacturadoId') {
        const articulo = articulos.find(a => a.id === value);
        setEditingMenuItem(prev => prev ? { ...prev, articuloManufacturadoId: value, articuloManufacturado: articulo || null } : null);
    } else {
      setEditingMenuItem(prev => prev ? { ...prev, [name]: value } : null);
    }
  };

  const handleSaveMenuItem = () => {
    if (!editingMenuItem || !editingMenuItem.articuloManufacturadoId) {
      notify('Debe seleccionar un artículo.', 'error');
      return;
    }
    if (editingMenuItem.precioVentaMenuItem === '' || editingMenuItem.precioVentaMenuItem === undefined || isNaN(parseFloat(String(editingMenuItem.precioVentaMenuItem)))) {
      notify('El precio de venta del ítem no es válido.', 'error');
      return;
    }
    
    const processedMenuItem: MenuItemFormData = {
      ...editingMenuItem,
      // Asegurar que el precio y orden sean números si son strings del input
      precioVentaMenuItem: parseFloat(String(editingMenuItem.precioVentaMenuItem)),
      orden: typeof editingMenuItem.orden === 'string' ? parseInt(editingMenuItem.orden, 10) : editingMenuItem.orden || 0,
      // Asegurar que articuloManufacturado esté presente si articuloManufacturadoId está seteado
      articuloManufacturado: editingMenuItem.articuloManufacturado || articulos.find(a => a.id === editingMenuItem.articuloManufacturadoId) || null,
    };

    if (editingMenuItem.id || editingMenuItem.tempId) { // Si tiene id es existente (del backend), si tiene tempId es uno ya en el form
      // Actualizar item existente en el array `menuItems`
      setMenuItems(prevItems => 
        prevItems.map(item => 
          (item.id && item.id === editingMenuItem.id) || ((item as any).tempId && (item as any).tempId === editingMenuItem.tempId) 
          ? { ...item, ...processedMenuItem, id: item.id } as MenuItemDto // Mantener el id original del DTO
          : item
        )
      );
      notify('Ítem del menú actualizado en la lista.', 'success');
    } else {
      // Añadir nuevo item al array `menuItems`
      // El tempId se asignó en handleOpenMenuItemModal si era nuevo
      const newItemWithTempId = { 
        ...processedMenuItem, 
        tempId: processedMenuItem.tempId || `temp-${Date.now()}` // Asegurar tempId
      } as unknown as MenuItemDto; // Forzamos el tipo para la lista de DTOs, el backend lo manejará

      setMenuItems(prevItems => [...prevItems, newItemWithTempId]);
      notify('Ítem del menú añadido a la lista.', 'success');
    }
    handleCloseMenuItemModal();
  };

  const handleRemoveMenuItem = (identifier: string) => {
    // identifier puede ser 'id' (de backend) o 'tempId' (del form)
    setMenuItems(prevItems => prevItems.filter(item => item.id !== identifier && (item as any).tempId !== identifier));
  };

  // Placeholder para la sección de gestión de MenuItems
  const renderMenuItemsManagement = () => {
    return (
      <div className="sm:col-span-6 border-t border-border-dark-subtle mt-6 pt-6">
        <h3 className="text-lg font-medium text-text-dark-primary mb-2">Artículos del Menú</h3>
        <div className="mb-4">
            <Button 
                type="button" 
                content="Añadir Artículo al Menú"
                callback={() => handleOpenMenuItemModal()}
                className="bg-accent-green text-dark-primary hover:bg-accent-green-hover px-4 py-2 rounded-md text-sm"
            />
        </div>
        {menuItems.length > 0 ? (
            <div className="overflow-x-auto rounded-lg border border-border-dark-subtle">
                <table className="min-w-full text-sm text-left text-text-dark-secondary">
                    <thead className="bg-dark-primary/50 uppercase font-semibold">
                        <tr>
                            <th className="px-4 py-2">Artículo</th>
                            <th className="px-4 py-2 text-right">Precio</th>
                            <th className="px-4 py-2 text-center">Disponible</th>
                            <th className="px-4 py-2 text-center">Orden</th>
                            <th className="px-4 py-2 text-center">Acciones</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-border-dark-subtle">
                        {menuItems.map((item, index) => (
                            <tr key={item.id || `temp-${index}`} className="hover:bg-dark-primary/30">
                                <td className="px-4 py-2 whitespace-nowrap text-text-dark-primary">
                                    {item.articuloManufacturado?.denominacion || articulos.find(a => a.id === item.articuloManufacturadoId)?.denominacion || item.articuloManufacturadoId}
                                </td>
                                <td className="px-4 py-2 whitespace-nowrap text-right">
                                    ${item.precioVentaMenuItem !== undefined ? Number(item.precioVentaMenuItem).toFixed(2) : 'N/A'}
                                </td>
                                <td className="px-4 py-2 text-center">
                                    <span className={`px-2 py-0.5 text-xs font-semibold rounded-full ${item.disponible ? 'bg-green-500/20 text-green-300' : 'bg-red-500/20 text-red-300'}`}>
                                        {item.disponible ? 'Sí' : 'No'}
                                    </span>
                                </td>
                                <td className="px-4 py-2 text-center">{item.orden}</td>
                                <td className="px-4 py-2 text-center">
                                    <Button 
                                        type="button" 
                                        content={<FontAwesomeIcon icon={faEdit} />}
                                        callback={() => handleOpenMenuItemModal(item)}
                                        className="text-xs text-accent-cyan hover:underline mr-2"
                                    />
                                    <Button 
                                        type="button" 
                                        content={<FontAwesomeIcon icon={faTrash} />}
                                        callback={() => handleRemoveMenuItem(item.id || (item as any).tempId)}
                                        className="text-xs text-accent-magenta hover:underline"
                                    />
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        ) : (
            <p className="text-text-dark-secondary italic">No hay artículos en este menú todavía.</p>
        )}
      </div>
    );
  };

  // Placeholder para el Modal de MenuItem
  const renderMenuItemModal = () => {
    if (!isMenuItemModalOpen || !editingMenuItem) return null;

    return (
      <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
        <div className="bg-dark-surface p-6 rounded-lg shadow-xl w-full max-w-lg relative max-h-[90vh] overflow-y-auto">
          <button 
            onClick={handleCloseMenuItemModal} 
            className="absolute top-3 right-3 text-text-dark-secondary hover:text-text-dark-primary transition-colors p-1"
            title="Cerrar modal"
          >
            <FontAwesomeIcon icon={faTimes} size="lg"/>
          </button>
          <h3 className="text-xl font-semibold text-text-dark-primary mb-6">
            {editingMenuItem.id ? 'Editar Artículo del Menú' : 'Añadir Artículo al Menú'}
          </h3>
          
          <div className="space-y-4">
            <div>
              <label htmlFor="articuloManufacturadoId" className="block text-sm font-medium text-text-dark-secondary mb-1">Artículo Manufacturado</label>
              <select
                name="articuloManufacturadoId"
                id="articuloManufacturadoId"
                value={editingMenuItem.articuloManufacturadoId}
                onChange={handleMenuItemFormChange}
                className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-2.5 text-sm text-text-dark-primary outline-none focus:ring-2 focus:ring-accent-cyan transition-all"
                required
              >
                <option value="" disabled>Seleccione un artículo</option>
                {articulos.map(articulo => (
                  <option key={articulo.id} value={articulo.id}>{articulo.denominacion}</option>
                ))}
                {articulos.length === 0 && <option disabled>No hay artículos cargados</option>}
              </select>
              {editingMenuItem.articuloManufacturado && (
                <p className="text-xs text-gray-400 mt-1">Seleccionado: {editingMenuItem.articuloManufacturado.denominacion}</p>
              )}
            </div>

            <div>
              <label htmlFor="precioVentaMenuItem" className="block text-sm font-medium text-text-dark-secondary mb-1">Precio en Menú ($)</label>
              <input
                type="number"
                name="precioVentaMenuItem"
                id="precioVentaMenuItem"
                value={editingMenuItem.precioVentaMenuItem}
                onChange={handleMenuItemFormChange}
                placeholder="Ej: 1500.00"
                min="0" 
                step="0.01"
                className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-2.5 text-sm text-text-dark-primary outline-none focus:ring-2 focus:ring-accent-cyan transition-all"
                required
              />
            </div>

            <div>
              <label htmlFor="orden" className="block text-sm font-medium text-text-dark-secondary mb-1">Orden de Visualización</label>
              <input
                type="number"
                name="orden"
                id="orden"
                value={editingMenuItem.orden}
                onChange={handleMenuItemFormChange}
                placeholder="Ej: 1"
                min="0"
                className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-2.5 text-sm text-text-dark-primary outline-none focus:ring-2 focus:ring-accent-cyan transition-all"
                required
              />
            </div>

            <div className="flex items-center">
              <input
                type="checkbox"
                name="disponible"
                id="menuItemDisponible"
                checked={editingMenuItem.disponible}
                onChange={handleMenuItemFormChange}
                className="h-4 w-4 rounded border-gray-300 text-accent-cyan focus:ring-accent-cyan mr-2"
              />
              <label htmlFor="menuItemDisponible" className="text-sm font-medium text-text-dark-secondary">Disponible en el menú</label>
            </div>
          </div>

          <div className="mt-8 flex justify-end gap-3">
            <Button 
              type="button" 
              content="Cancelar"
              callback={handleCloseMenuItemModal}
              className="bg-dark-primary text-text-dark-secondary hover:bg-dark-primary/70 px-5 py-2 rounded-md text-sm font-medium"
            />
            <Button 
              type="button" 
              content={editingMenuItem.id ? 'Actualizar Artículo' : 'Añadir Artículo'}
              callback={handleSaveMenuItem}
              className="bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover px-5 py-2 rounded-md text-sm font-semibold"
            />
          </div>
        </div>
      </div>
    );
  };

  if (isLoadingPage) {
    return (
      <div className="flex justify-center items-center min-h-screen bg-dark-primary">
        <MoonLoader size={60} color="#00E0FF" />
        <p className="ml-4 text-text-dark-primary text-lg">Cargando datos del menú...</p>
      </div>
    );
  }

  return (
    <div className="bg-dark-primary py-8 sm:py-12 lg:py-16 min-h-screen font-body">
      <div className="mx-auto max-w-screen-lg px-4 md:px-8">
        <div className="bg-dark-surface shadow-card-dark rounded-xl p-6 md:p-8">
          <div className="mb-6 md:mb-8">
            <h2 className="text-center sm:text-left text-2xl lg:text-3xl font-display font-bold text-text-dark-primary">
              {id ? 'Editar Menú' : 'Nuevo Menú'}
            </h2>
          </div>

          {error && (
            <div className="mb-4 p-4 bg-red-500/10 border border-red-500/30 text-red-300 rounded-md">
              <p>{error}</p>
            </div>
          )}

          <form
            // encType="multipart/form-data" // Descomentar si se suben archivos de imagen
            className={`grid grid-cols-1 sm:grid-cols-6 gap-x-6 gap-y-5 items-start text-text-dark-secondary`}
            onSubmit={handleSubmit}
          >
            {/* Nombre del Menú */}
            <label htmlFor="nombre" className="sm:col-span-2 sm:text-right text-sm font-medium self-center">Nombre del Menú</label>
            <input
              name="nombre"
              id="nombre"
              type="text"
              placeholder="Ej: Menú Almuerzo Ejecutivo"
              className="sm:col-span-4 w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-2.5 text-sm text-text-dark-primary placeholder:text-text-dark-secondary/60 outline-none focus:ring-2 focus:ring-accent-cyan focus:border-accent-cyan transition-all"
              onChange={handleInputChange}
              value={menuFormData.nombre}
              required
            />

            {/* Descripción */}
            <label htmlFor="descripcion" className="sm:col-span-2 sm:text-right text-sm font-medium self-start pt-2.5">Descripción</label>
            <textarea
              name="descripcion"
              id="descripcion"
              rows={3}
              placeholder="Breve descripción del menú..."
              className="sm:col-span-4 w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-2.5 text-sm text-text-dark-primary placeholder:text-text-dark-secondary/60 outline-none focus:ring-2 focus:ring-accent-cyan focus:border-accent-cyan transition-all"
              onChange={handleInputChange}
              value={menuFormData.descripcion || ''}
            />

            {/* Tipo de Menú */}
            <label htmlFor="tipo" className="sm:col-span-2 sm:text-right text-sm font-medium self-center">Tipo</label>
            <select
              name="tipo"
              id="tipo"
              className="sm:col-span-4 w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-2.5 text-sm text-text-dark-primary outline-none focus:ring-2 focus:ring-accent-cyan focus:border-accent-cyan transition-all"
              value={menuFormData.tipo || ''}
              onChange={handleInputChange}
              required
            >
              <option value="" disabled>Seleccione un tipo</option>
              {Object.values(TipoMenu).map(tipo => (
                <option key={tipo} value={tipo}>{tipo}</option>
              ))}
            </select>
            
            {/* Estado del Menú */}
            <label htmlFor="estado" className="sm:col-span-2 sm:text-right text-sm font-medium self-center">Estado</label>
            <select
              name="estado"
              id="estado"
              className="sm:col-span-4 w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-2.5 text-sm text-text-dark-primary outline-none focus:ring-2 focus:ring-accent-cyan focus:border-accent-cyan transition-all"
              value={menuFormData.estado || ''}
              onChange={handleInputChange}
            >
              {Object.values(EstadoMenu).map(estado => (
                <option key={estado} value={estado}>{estado}</option>
              ))}
            </select>

            {/* Fechas y Horas (agrupados) */}
            <fieldset className="sm:col-span-6 grid grid-cols-1 sm:grid-cols-4 gap-x-6 gap-y-5 border-t border-border-dark-subtle mt-4 pt-4">
                <legend className="sm:col-span-4 text-md font-semibold text-text-dark-primary mb-2">Vigencia y Horarios</legend>
                
                <div className="sm:col-span-2">
                    <label htmlFor="fechaInicio" className="block text-sm font-medium mb-1">Fecha Inicio</label>
                    <input type="date" name="fechaInicio" id="fechaInicio" value={menuFormData.fechaInicio} onChange={handleInputChange} required className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-2.5 text-sm text-text-dark-primary" />
                </div>
                <div className="sm:col-span-2">
                    <label htmlFor="fechaFin" className="block text-sm font-medium mb-1">Fecha Fin (opcional)</label>
                    <input type="date" name="fechaFin" id="fechaFin" value={menuFormData.fechaFin || ''} onChange={handleInputChange} className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-2.5 text-sm text-text-dark-primary" />
                </div>
                <div className="sm:col-span-2">
                    <label htmlFor="horaInicio" className="block text-sm font-medium mb-1">Hora Inicio (opcional)</label>
                    <input type="time" name="horaInicio" id="horaInicio" value={menuFormData.horaInicio || ''} onChange={handleInputChange} className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-2.5 text-sm text-text-dark-primary" />
                </div>
                <div className="sm:col-span-2">
                    <label htmlFor="horaFin" className="block text-sm font-medium mb-1">Hora Fin (opcional)</label>
                    <input type="time" name="horaFin" id="horaFin" value={menuFormData.horaFin || ''} onChange={handleInputChange} className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-2.5 text-sm text-text-dark-primary" />
                </div>
            </fieldset>
            
            {/* Días de la Semana */}
            <label htmlFor="diasSemana" className="sm:col-span-2 sm:text-right text-sm font-medium self-start pt-2.5">Días de Semana</label>
            <select
                multiple
                name="diasSemana"
                id="diasSemana"
                className="sm:col-span-4 w-full h-32 rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-2.5 text-sm text-text-dark-primary outline-none focus:ring-2 focus:ring-accent-cyan focus:border-accent-cyan transition-all"
                value={menuFormData.diasSemana || []}
                onChange={handleInputChange}
            >
                {Object.values(DiaSemana).map(dia => (
                    <option key={dia} value={dia}>{dia}</option>
                ))}
            </select>

            {/* Sucursal */}
            <label htmlFor="sucursalId" className="sm:col-span-2 sm:text-right text-sm font-medium self-center">Sucursal</label>
            <select
              name="sucursalId"
              id="sucursalId"
              className="sm:col-span-4 w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-2.5 text-sm text-text-dark-primary outline-none focus:ring-2 focus:ring-accent-cyan focus:border-accent-cyan transition-all"
              value={menuFormData.sucursalId || ''}
              onChange={handleInputChange}
              // required // No requerido si no hay sucursales cargadas
            >
              <option value="" disabled>{sucursales.length === 0 && !isLoadingPage ? 'No hay sucursales disponibles' : 'Seleccione una sucursal'}</option>
              {sucursales.map(sucursal => (
                <option key={sucursal.id} value={sucursal.id}>{sucursal.nombre}</option>
              ))}
              {sucursales.length === 0 && isLoadingPage && <option value="" disabled>Cargando sucursales...</option>}
            </select>

            {/* Orden y Disponibilidad */}
            <label htmlFor="orden" className="sm:col-span-2 sm:text-right text-sm font-medium self-center">Orden</label>
            <input
                name="orden"
                id="orden"
                type="number"
                placeholder="Ej: 1"
                className="sm:col-span-1 w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-2.5 text-sm text-text-dark-primary placeholder:text-text-dark-secondary/60 outline-none focus:ring-2 focus:ring-accent-cyan focus:border-accent-cyan transition-all"
                onChange={handleInputChange}
                value={menuFormData.orden || 0}
                min="0"
            />
            <div className="sm:col-span-3 flex items-center justify-end self-center">
                <input 
                    type="checkbox" 
                    name="disponible" 
                    id="disponible"
                    className="h-4 w-4 rounded border-gray-300 text-accent-cyan focus:ring-accent-cyan mr-2"
                    checked={menuFormData.disponible === undefined ? true : menuFormData.disponible}
                    onChange={handleInputChange}
                />
                <label htmlFor="disponible" className="text-sm font-medium">Disponible para la venta</label>
            </div>
            
            {/* Imagen */}
            <label htmlFor="imagenFile" className="sm:col-span-2 sm:text-right text-sm font-medium self-start pt-2.5">Imagen del Menú</label>
            <div className="sm:col-span-4 flex flex-col gap-3">
                {menuFormData.imagenUrl && (
                    <img 
                        src={menuFormData.imagenUrl} 
                        alt="Vista previa" 
                        className="w-40 h-40 object-cover rounded-lg border border-border-dark-subtle bg-dark-primary p-1 mb-2" 
                        onError={(e) => { e.currentTarget.style.display = 'none';}} // Ocultar si la URL es inválida
                    />
                )}
                <input 
                    type="file" 
                    name="imagenFile" 
                    id="imagenFile" 
                    accept="image/*" 
                    onChange={handleImageFileChange} 
                    className="file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-accent-cyan file:text-dark-primary hover:file:bg-accent-cyan-hover w-full text-sm text-text-dark-secondary focus:outline-none focus:ring-2 focus:ring-accent-cyan focus:border-accent-cyan rounded-lg border border-border-dark-subtle bg-dark-primary cursor-pointer"
                />
                <input 
                    name="imagenUrl" 
                    type="text" 
                    placeholder="O pega una URL de imagen aquí" 
                    className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-2.5 text-sm text-text-dark-primary placeholder:text-text-dark-secondary/60 outline-none focus:ring-2 focus:ring-accent-cyan focus:border-accent-cyan transition-all"
                    value={menuFormData.imagenUrl || ''}
                    onChange={handleInputChange} // Para actualizar la URL manualmente y si se quita el archivo
                />
            </div>

            {/* Sección de Gestión de MenuItems (Placeholder) */}
            {renderMenuItemsManagement()}

            {/* Botones de Acción */}
            <div className="sm:col-span-6 flex flex-col sm:flex-row justify-end items-center gap-3 pt-4 border-t border-border-dark-subtle/50 mt-6">
              <Button
                type="button"
                content="Cancelar"
                callback={() => navigate('/employee/ABM/Menus')} // Ajustar ruta
                className="w-full sm:w-auto bg-dark-primary text-text-dark-secondary hover:bg-dark-primary/70 px-6 py-2.5 rounded-lg shadow-sm hover:shadow-md transition-all text-sm font-medium"
              />
              <Button
                type="submit"
                content={isSubmitting ? <ClipLoader size={20} color="#121212" /> : (id ? 'Actualizar Menú' : 'Crear Menú')}
                disabled={isSubmitting || isLoadingPage}
                className="w-full sm:w-auto bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover px-6 py-2.5 rounded-lg shadow-md hover:shadow-lg transition-all text-sm font-semibold flex items-center justify-center"
              />
            </div>
          </form>
        </div>
      </div>
      <ToastAlert />
      {renderMenuItemModal()}
    </div>
  );
}; 