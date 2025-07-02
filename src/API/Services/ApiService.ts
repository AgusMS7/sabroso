/**
 * Servicio API base centralizado para todas las operaciones HTTP
 * Basado en la documentación de endpoints y mejores prácticas
 */
import axios, { AxiosResponse, AxiosError, AxiosRequestConfig } from 'axios';
import { backend_url } from '../../Utils/ConstUtils';

export interface ApiResponse<T = any> {
  data: T;
  success: boolean;
  message?: string;
}

export interface QueryParams {
  [key: string]: string | number | boolean | undefined | null;
}

class ApiService {
  private baseURL: string;
  private defaultTimeout: number = 30000;

  constructor() {
    this.baseURL = this.getBaseURL();
    this.setupInterceptors();
  }

  private getBaseURL(): string {
    // Asegurar que la URL base esté correctamente formateada
    if (!backend_url) {
      throw new Error('VITE_API_SERVER_URL no está configurado en el archivo .env');
    }

    // Si ya incluye /api, usarlo tal como está
    if (backend_url.endsWith('/api')) {
      return backend_url;
    }

    // Si no, agregar /api al final
    return backend_url.endsWith('/') ? `${backend_url}api` : `${backend_url}/api`;
  }

  private setupInterceptors(): void {
    // Request interceptor para logging y configuración común
    axios.interceptors.request.use(
      (config) => {
        return config;
      },
      (error) => {
        console.error('[API] Request error:', error);
        return Promise.reject(error);
      }
    );

    // Response interceptor para logging y manejo de errores
    axios.interceptors.response.use(
      (response) => {
        return response;
      },
      (error) => {
        this.handleApiError(error);
        return Promise.reject(error);
      }
    );
  }
  private handleApiError(error: AxiosError): void {
    const status = error.response?.status;
    const message = error.message;
    const responseData = error.response?.data as any;

    // Extract error message properly
    let errorMessage = message;

    if (responseData) {
      if (typeof responseData === 'string') {
        errorMessage = responseData;
      } else if (responseData.message) {
        if (Array.isArray(responseData.message)) {
          errorMessage = responseData.message.join(', ');
        } else {
          errorMessage = responseData.message;
        }
      } else if (responseData.error) {
        errorMessage = responseData.error;
      } else {
        // Avoid [object Object] by not stringifying complex objects in the main message
        errorMessage = `${message} (Response format: ${typeof responseData})`;
      }
    }

    console.error(`[API] Error ${status}: ${errorMessage}`, {
      url: error.config?.url,
      method: error.config?.method,
      status,
      message: errorMessage,
      data: error.response?.data,
      fullError: error,
    });

    // No mostrar notificaciones automáticas aquí,
    // dejar que cada servicio maneje sus propios errores
  }

  private buildUrl(endpoint: string): string {
    // Limpiar el endpoint de barras iniciales
    const cleanEndpoint = endpoint.startsWith('/') ? endpoint.slice(1) : endpoint;
    return `${this.baseURL}/${cleanEndpoint}`;
  }
  private buildConfig(options?: {
    token?: string;
    timeout?: number;
    headers?: Record<string, string>;
  }): AxiosRequestConfig {
    const config: AxiosRequestConfig = {
      timeout: options?.timeout || this.defaultTimeout,
      headers: {
        'Content-Type': 'application/json',
        ...options?.headers,
      },
    };

    if (options?.token) {
      config.headers!.Authorization = `Bearer ${options.token}`;
    }

    return config;
  }

  private buildQueryString(params?: QueryParams): string {
    if (!params) return '';

    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        searchParams.append(key, String(value));
      }
    });

    const queryString = searchParams.toString();
    return queryString ? `?${queryString}` : '';
  }

  // ================ MÉTODOS GET ================
  async get<T = any>(
    endpoint: string,
    params?: QueryParams,
    options?: { token?: string; timeout?: number; headers?: Record<string, string> }
  ): Promise<T> {
    try {
      const url = this.buildUrl(endpoint) + this.buildQueryString(params);
      const config = this.buildConfig(options);

      const response: AxiosResponse<T> = await axios.get(url, config);
      return response.data;
    } catch (error) {
      throw error;
    }
  }

  // ================ MÉTODOS POST ================

  async post<T = any>(
    endpoint: string,
    data?: any,
    options?: { token?: string; timeout?: number; headers?: Record<string, string> }
  ): Promise<T> {
    try {
      const url = this.buildUrl(endpoint);
      const config = this.buildConfig(options);

      const response: AxiosResponse<T> = await axios.post(url, data, config);
      return response.data;
    } catch (error) {
      throw error;
    }
  }
  async postFormData<T = any>(
    endpoint: string,
    formData: FormData,
    options?: { token?: string; timeout?: number }
  ): Promise<T> {
    try {
      const url = this.buildUrl(endpoint);
      const config = this.buildConfig({
        ...options,
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      const response: AxiosResponse<T> = await axios.post(url, formData, config);
      return response.data;
    } catch (error) {
      throw error;
    }
  }

  // Alias de postFormData para compatibilidad con código existente
  async postFile<T = any>(
    endpoint: string,
    formData: FormData,
    options?: { token?: string; timeout?: number }
  ): Promise<T> {
    return this.postFormData<T>(endpoint, formData, options);
  }

  // ================ MÉTODOS PUT ================

  async put<T = any>(
    endpoint: string,
    data?: any,
    options?: { token?: string; timeout?: number; headers?: Record<string, string> }
  ): Promise<T> {
    try {
      const url = this.buildUrl(endpoint);
      const config = this.buildConfig(options);

      const response: AxiosResponse<T> = await axios.put(url, data, config);
      return response.data;
    } catch (error) {
      throw error;
    }
  }
  async putFormData<T = any>(
    endpoint: string,
    formData: FormData,
    options?: { token?: string; timeout?: number }
  ): Promise<T> {
    try {
      const url = this.buildUrl(endpoint);
      const config = this.buildConfig({
        ...options,
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      const response: AxiosResponse<T> = await axios.put(url, formData, config);
      return response.data;
    } catch (error) {
      throw error;
    }
  }

  // Alias de putFormData para compatibilidad con código existente
  async putFile<T = any>(
    endpoint: string,
    formData: FormData,
    options?: { token?: string; timeout?: number }
  ): Promise<T> {
    return this.putFormData<T>(endpoint, formData, options);
  }

  // ================ MÉTODOS PATCH ================

  async patch<T = any>(
    endpoint: string,
    data?: any,
    options?: { token?: string; timeout?: number }
  ): Promise<T> {
    try {
      const url = this.buildUrl(endpoint);
      const config = this.buildConfig(options);

      const response: AxiosResponse<T> = await axios.patch(url, data, config);
      return response.data;
    } catch (error) {
      throw error;
    }
  }

  // ================ MÉTODOS DELETE ================

  async delete<T = any>(
    endpoint: string,
    options?: { token?: string; timeout?: number }
  ): Promise<T> {
    try {
      const url = this.buildUrl(endpoint);
      const config = this.buildConfig(options);

      const response: AxiosResponse<T> = await axios.delete(url, config);
      return response.data;
    } catch (error) {
      throw error;
    }
  }

  // ================ MÉTODOS DE UTILIDAD ================

  /**
   * Método para validar la conectividad con el backend
   */
  async healthCheck(): Promise<boolean> {
    try {
      await this.get('/health');
      return true;
    } catch (error) {
      console.error('[API] Health check failed:', error);
      return false;
    }
  }

  /**
   * Método para obtener la configuración actual
   */
  getConfig() {
    return {
      baseURL: this.baseURL,
      timeout: this.defaultTimeout,
    };
  }
}

// Crear y exportar instancia singleton
export const apiService = new ApiService();
export default apiService;
