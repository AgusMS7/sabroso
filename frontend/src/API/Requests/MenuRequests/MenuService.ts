import axios, { AxiosError } from 'axios';
import { backend_url } from '../../../Utils/ConstUtils';
import { notify } from '../../../components/Toast/ToastAlert';
import {
  CreateMenuDto,
  MenuDto,
  CreateMenuItemDto,
  MenuItemDto,
  GetMenusQueryDto,
} from '../../../Interfaces/ABM/Menu';

// Helper para FormData (si es necesario para imágenes de menú en el futuro)
// const appendFormData = (formData: FormData, data: Record<string, any>) => { ... };

export class MenuService {
  private static baseUrl = `${backend_url}/menu`; // Endpoint base para menús
  private static itemsUrl = `${backend_url}/menu/items`; // Endpoint base para items de menú

  // --- Operaciones CRUD para Menús ---

  // ✅ Crear menú
  static async createMenu(menuData: CreateMenuDto): Promise<MenuDto> {
    try {
      const response = await axios.post<MenuDto>(this.baseUrl, menuData, {
        headers: { 'Content-Type': 'application/json' },
      });
      // notify('Menú creado correctamente', 'success'); // Notificación se mueve a handleSubmit
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      console.error('Error al crear menú:', error.response?.data || error.message);
      // notify(`Error al crear menú: ${error.message}`, 'error'); // Notificación se mueve a handleSubmit
      throw error;
    }
  }

  static async createMenuWithImage(menuData: CreateMenuDto, imageFile: File): Promise<MenuDto> {
    const formData = new FormData();

    Object.keys(menuData).forEach(key => {
      const value = menuData[key as keyof CreateMenuDto];
      if (value !== undefined && value !== null) {
        if (key === 'diasSemana' && Array.isArray(value)) {
          // El backend podría esperar los días de semana como un array de strings directamente,
          // o como un string JSON. Ajustar según la especificación del backend.
          // Opción 1: Enviar cada día como un campo separado (si el backend lo soporta así para FormData)
          // value.forEach(dia => formData.append('diasSemana[]', dia));
          // Opción 2: Enviar como string JSON (más común para arrays en FormData)
          formData.append(key, JSON.stringify(value));
        } else if (typeof value === 'boolean' || typeof value === 'number') {
            formData.append(key, value.toString());
        } else if (typeof value === 'string') {
            formData.append(key, value);
        } else if (typeof value === 'object' && !(value instanceof File)){
            formData.append(key, JSON.stringify(value)); // Para otros posibles objetos
        }
        // No se adjunta 'imagen' si es una URL, ya que imageFile tiene precedencia
      }
    });

    formData.append('imagenFile', imageFile); // El backend debe esperar un campo 'imagenFile' o 'imagen'

    try {
      const response = await axios.post<MenuDto>(`${this.baseUrl}/with-image`, formData, { // Asumiendo endpoint /with-image para FormData
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      // notify('Menú creado con imagen correctamente', 'success');
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      console.error('Error al crear menú con imagen:', error.response?.data || error.message);
      // notify(`Error al crear menú con imagen: ${error.message}`, 'error');
      throw error;
    }
  }

  // ✅ Obtener todos los menús con filtros
  static async getMenus(filters?: GetMenusQueryDto): Promise<MenuDto[]> {
    try {
      const response = await axios.get<MenuDto[]>(this.baseUrl, { params: filters });
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      console.error('Error al obtener menús:', error.response?.data || error.message);
      notify(`Error al obtener menús: ${error.message}`, 'error');
      throw error;
    }
  }

  // ✅ Obtener menú por ID
  static async getMenuById(id: string): Promise<MenuDto> {
    try {
      const response = await axios.get<MenuDto>(`${this.baseUrl}/${id}`);
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      console.error(`Error al obtener menú ${id}:`, error.response?.data || error.message);
      notify(`Error al obtener menú: ${error.message}`, 'error');
      throw error;
    }
  }

  // ✅ Actualizar menú
  static async updateMenu(id: string, menuData: Partial<CreateMenuDto>): Promise<MenuDto> {
    try {
      const response = await axios.put<MenuDto>(`${this.baseUrl}/${id}`, menuData, {
        headers: { 'Content-Type': 'application/json' },
      });
      // notify('Menú actualizado correctamente', 'success');
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      console.error(`Error al actualizar menú ${id}:`, error.response?.data || error.message);
      // notify(`Error al actualizar menú: ${error.message}`, 'error');
      throw error;
    }
  }

  static async updateMenuWithImage(id: string, menuData: Partial<CreateMenuDto>, imageFile: File): Promise<MenuDto> {
    const formData = new FormData();

    Object.keys(menuData).forEach(key => {
      const value = menuData[key as keyof CreateMenuDto];
      if (value !== undefined && value !== null) {
        if (key === 'diasSemana' && Array.isArray(value)) {
          formData.append(key, JSON.stringify(value));
        } else if (typeof value === 'boolean' || typeof value === 'number') {
            formData.append(key, value.toString());
        } else if (typeof value === 'string') {
            formData.append(key, value);
        } else if (typeof value === 'object' && !(value instanceof File)) {
            formData.append(key, JSON.stringify(value));
        }
      }
    });

    formData.append('imagenFile', imageFile);

    try {
      const response = await axios.put<MenuDto>(`${this.baseUrl}/${id}/with-image`, formData, { // Asumiendo endpoint /with-image para FormData
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      // notify('Menú actualizado con imagen correctamente', 'success');
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      console.error(`Error al actualizar menú ${id} con imagen:`, error.response?.data || error.message);
      // notify(`Error al actualizar menú con imagen: ${error.message}`, 'error');
      throw error;
    }
  }

  // ✅ Eliminar menú
  static async deleteMenu(id: string): Promise<void> {
    try {
      await axios.delete(`${this.baseUrl}/${id}`);
      notify('Menú eliminado correctamente', 'success');
    } catch (err) {
      const error = err as AxiosError;
      console.error(`Error al eliminar menú ${id}:`, error.response?.data || error.message);
      notify(`Error al eliminar menú: ${error.message}`, 'error');
      throw error;
    }
  }

  // --- Operaciones CRUD para Items de Menú ---

  // ✅ Agregar item al menú
  static async addMenuItem(menuId: string, itemData: Omit<CreateMenuItemDto, 'menuId'>): Promise<MenuItemDto> {
    try {
      const payload = { ...itemData, menuId }; // Asegurar que menuId está en el payload
      const response = await axios.post<MenuItemDto>(`${this.baseUrl}/${menuId}/items`, payload);
      notify('Item agregado al menú correctamente', 'success');
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      console.error(`Error al agregar item al menú ${menuId}:`, error.response?.data || error.message);
      notify(`Error al agregar item al menú: ${error.message}`, 'error');
      throw error;
    }
  }

  // ✅ Obtener items del menú
  static async getMenuItems(menuId: string): Promise<MenuItemDto[]> {
    try {
      const response = await axios.get<MenuItemDto[]>(`${this.baseUrl}/${menuId}/items`);
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      console.error(`Error al obtener items del menú ${menuId}:`, error.response?.data || error.message);
      notify(`Error al obtener items del menú: ${error.message}`, 'error');
      throw error;
    }
  }

  // ✅ Actualizar item del menú
  // La guía indica this.endpoint/items/${itemId}, pero podría ser this.itemsUrl/${itemId}
  static async updateMenuItem(itemId: string, itemData: Partial<Omit<CreateMenuItemDto, 'menuId'>>): Promise<MenuItemDto> {
    try {
      const response = await axios.put<MenuItemDto>(`${this.itemsUrl}/${itemId}`, itemData); 
      notify('Item del menú actualizado correctamente', 'success');
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      console.error(`Error al actualizar item ${itemId} del menú:`, error.response?.data || error.message);
      notify(`Error al actualizar item del menú: ${error.message}`, 'error');
      throw error;
    }
  }

  // ✅ Eliminar item del menú
  // La guía indica this.endpoint/items/${itemId}
  static async deleteMenuItem(itemId: string): Promise<void> {
    try {
      await axios.delete(`${this.itemsUrl}/${itemId}`); 
      notify('Item del menú eliminado correctamente', 'success');
    } catch (err) {
      const error = err as AxiosError;
      console.error(`Error al eliminar item ${itemId} del menú:`, error.response?.data || error.message);
      notify(`Error al eliminar item del menú: ${error.message}`, 'error');
      throw error;
    }
  }
}

export default MenuService; 