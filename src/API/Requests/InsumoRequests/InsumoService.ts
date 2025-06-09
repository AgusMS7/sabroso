import axios, { AxiosError } from 'axios';
import { backend_url } from '../../../Utils/ConstUtils';
import { notify } from '../../../components/Toast/ToastAlert';
import { CreateInsumoDto, InsumoDto, UpdateStockDto } from '../../../Interfaces/ABM/Insumo';

// Helper para FormData, similar al de ArticuloManufacturadoService
const appendFormData = (formData: FormData, data: Record<string, any>) => {
  for (const key in data) {
    if (data[key] !== undefined && data[key] !== null) {
      if (typeof data[key] === 'boolean') {
        formData.append(key, data[key] ? 'true' : 'false');
      } else if (data[key] instanceof File) {
        // No agregar el archivo aquí, se maneja por separado
      } else if (typeof data[key] === 'object' && !(data[key] instanceof File)) {
        formData.append(key, JSON.stringify(data[key]));
      } else {
        formData.append(key, String(data[key]));
      }
    }
  }
};

// Helper para limpiar datos antes de enviar como JSON
const cleanDataForJSON = (data: Record<string, any>): Record<string, any> => {
  const cleanedData: Record<string, any> = {};
  for (const key in data) {
    if (data[key] !== undefined && data[key] !== null && data[key] !== '') {
      cleanedData[key] = data[key];
    }
  }
  return cleanedData;
};

export class InsumoService {
  private static baseUrl = `${backend_url}/articulos-insumo`;

  // ✅ FUNCIONA - Crear insumo (JSON)
  static async createInsumo(insumoData: CreateInsumoDto): Promise<InsumoDto> {
    try {
      // Limpiar datos antes de enviar como JSON
      const cleanedData = cleanDataForJSON(insumoData as Record<string, any>);
      console.log('Datos enviados para creación:', cleanedData);
      const response = await axios.post<InsumoDto>(this.baseUrl, cleanedData, {
        headers: { 'Content-Type': 'application/json' },
      });
      notify('Insumo creado correctamente', 'success');
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      console.error('Error al crear insumo:', error.response?.data || error.message);
      console.error('Datos del error:', error.response?.data);
      notify(`Error al crear insumo: ${error.message}`, 'error');
      throw error;
    }
  }

  // ✅ FUNCIONA - Crear insumo con imagen (FormData)
  static async createInsumoConImagen(insumoData: CreateInsumoDto, imagen?: File): Promise<InsumoDto> {
    try {
      const formData = new FormData();
      appendFormData(formData, insumoData as Record<string, any>);
      if (imagen) {
        formData.append('imagen', imagen);
      }

      const response = await axios.post<InsumoDto>(this.baseUrl, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      notify('Insumo con imagen creado correctamente', 'success');
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      console.error('Error al crear insumo con imagen:', error.response?.data || error.message);
      notify(`Error al crear insumo con imagen: ${error.message}`, 'error');
      throw error;
    }
  }

  // ✅ FUNCIONA - Obtener todos los insumos
  static async getInsumos(): Promise<InsumoDto[]> {
    try {
      const response = await axios.get<InsumoDto[]>(this.baseUrl);
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      console.error('Error al obtener insumos:', error.response?.data || error.message);
      notify(`Error al obtener insumos: ${error.message}`, 'error');
      throw error;
    }
  }

  // ✅ FUNCIONA - Obtener insumo por ID
  static async getInsumoById(id: string): Promise<InsumoDto> {
    try {
      const response = await axios.get<InsumoDto>(`${this.baseUrl}/${id}`);
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      console.error(`Error al obtener insumo ${id}:`, error.response?.data || error.message);
      notify(`Error al obtener insumo: ${error.message}`, 'error');
      throw error;
    }
  }

  // ✅ FUNCIONA - Actualizar insumo (JSON o FormData si hay imagen)
  static async updateInsumo(id: string, insumoData: Partial<CreateInsumoDto>, imagen?: File): Promise<InsumoDto> {
    try {
      let response;
      if (imagen) {
        const formData = new FormData();
        appendFormData(formData, insumoData as Record<string, any>);
        formData.append('imagen', imagen);
        response = await axios.put<InsumoDto>(`${this.baseUrl}/${id}`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      } else {
        // Limpiar datos antes de enviar como JSON
        const cleanedData = cleanDataForJSON(insumoData as Record<string, any>);
        console.log('Datos enviados para actualización:', cleanedData);
        response = await axios.put<InsumoDto>(`${this.baseUrl}/${id}`, cleanedData, {
          headers: { 'Content-Type': 'application/json' },
        });
      }
      notify('Insumo actualizado correctamente', 'success');
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      console.error(`Error al actualizar insumo ${id}:`, error.response?.data || error.message);
      console.error('Datos del error:', error.response?.data);
      notify(`Error al actualizar insumo: ${error.message}`, 'error');
      throw error;
    }
  }

  // ✅ FUNCIONA - Actualizar stock
  static async updateStock(id: string, stockData: UpdateStockDto): Promise<InsumoDto> {
    try {
      const response = await axios.patch<InsumoDto>(`${this.baseUrl}/${id}/stock`, stockData);
      notify('Stock actualizado correctamente', 'success');
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      console.error(`Error al actualizar stock para insumo ${id}:`, error.response?.data || error.message);
      notify(`Error al actualizar stock: ${error.message}`, 'error');
      throw error;
    }
  }

  // ✅ FUNCIONA - Eliminar insumo (soft delete)
  static async deleteInsumo(id: string): Promise<void> {
    try {
      await axios.delete(`${this.baseUrl}/${id}`);
      notify('Insumo eliminado (soft delete) correctamente', 'success');
    } catch (err) {
      const error = err as AxiosError;
      console.error(`Error al eliminar insumo ${id}:`, error.response?.data || error.message);
      notify(`Error al eliminar insumo: ${error.message}`, 'error');
      throw error;
    }
  }

  // ✅ FUNCIONA - Eliminar insumo definitivamente (hard delete)
  static async deleteInsumoHard(id: string): Promise<void> {
    try {
      await axios.delete(`${this.baseUrl}/${id}/hard`);
      notify('Insumo eliminado permanentemente', 'success');
    } catch (err) {
      const error = err as AxiosError;
      console.error(`Error al eliminar permanentemente insumo ${id}:`, error.response?.data || error.message);
      notify(`Error al eliminar permanentemente insumo: ${error.message}`, 'error');
      throw error;
    }
  }
}

export default InsumoService; 