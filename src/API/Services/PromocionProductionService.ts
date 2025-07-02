import axios, { AxiosError } from 'axios';
import { backend_url } from '../../Utils/ConstUtils';
import { notify } from '../../components/Toast/ToastAlert';

// Interfaces para verificación de producción
export interface VerificacionProduccionDetalle {
  articuloId: string;
  articulo: string;
  cantidad: number;
  puedeSerFabricado: boolean;
  maxProduccion: number;
  insumosLimitantes: string[];
}

export interface VerificacionProduccionDto {
  esViable: boolean;
  mensaje: string;
  detalles: VerificacionProduccionDetalle[];
}

export class PromocionProductionService {
  private static baseUrl = `${backend_url}/promocion`;

  /**
   * Verifica si una promoción puede ser activada basándose en la disponibilidad de producción
   */
  static async verificarViabilidadProduccion(
    promocionId: string
  ): Promise<VerificacionProduccionDto> {
    try {
      const response = await axios.get<VerificacionProduccionDto>(
        `${this.baseUrl}/${promocionId}/verificar-produccion`
      );
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      const errorMsg = this.extractErrorMessage(
        error,
        'Error al verificar viabilidad de producción'
      );

      console.error('❌ Error al verificar viabilidad de producción:', {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });

      notify(errorMsg, 'error');
      throw error;
    }
  }

  /**
   * Activa una promoción con verificación previa de producción
   */
  static async activarPromocionConVerificacion(promocionId: string): Promise<{
    success: boolean;
    data?: any;
    error?: string;
    verificacion?: VerificacionProduccionDto;
  }> {
    try {
      // Primero verificar la viabilidad
      const verificacion = await this.verificarViabilidadProduccion(promocionId);

      if (!verificacion.esViable) {
        return {
          success: false,
          error: verificacion.mensaje,
          verificacion,
        };
      }

      // Si es viable, activar la promoción
      const response = await axios.put(`${this.baseUrl}/${promocionId}/activar`);

      notify('Promoción activada correctamente', 'success');
      return {
        success: true,
        data: response.data,
        verificacion,
      };
    } catch (err) {
      const error = err as AxiosError;
      const errorMsg = this.extractErrorMessage(error, 'Error al activar promoción');

      console.error('❌ Error al activar promoción:', {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });

      // Si el error viene del backend por problemas de producción, lo manejamos especialmente
      if (error.response?.status === 400) {
        return {
          success: false,
          error: errorMsg,
        };
      }

      notify(errorMsg, 'error');
      throw error;
    }
  }

  /**
   * Obtiene un resumen de problemas de producción para mostrar en la UI
   */
  static formatProblemasProduccion(verificacion: VerificacionProduccionDto): {
    problemasGenerales: string[];
    detallesPorProducto: Array<{
      producto: string;
      problemas: string[];
      solucionesSugeridas: string[];
    }>;
  } {
    const problemasGenerales: string[] = [];
    const detallesPorProducto: Array<{
      producto: string;
      problemas: string[];
      solucionesSugeridas: string[];
    }> = [];

    if (!verificacion.esViable) {
      problemasGenerales.push(verificacion.mensaje);
    }

    verificacion.detalles.forEach((detalle) => {
      const problemas: string[] = [];
      const solucionesSugeridas: string[] = [];

      if (!detalle.puedeSerFabricado) {
        problemas.push('No se puede fabricar por falta de insumos');
        if (detalle.insumosLimitantes.length > 0) {
          solucionesSugeridas.push(`Reabastecer: ${detalle.insumosLimitantes.join(', ')}`);
        }
      } else if (detalle.maxProduccion < detalle.cantidad) {
        problemas.push(
          `Capacidad insuficiente (máx: ${detalle.maxProduccion}, req: ${detalle.cantidad})`
        );
        if (detalle.insumosLimitantes.length > 0) {
          solucionesSugeridas.push(`Aumentar stock de: ${detalle.insumosLimitantes.join(', ')}`);
        }
      }

      if (problemas.length > 0) {
        detallesPorProducto.push({
          producto: detalle.articulo,
          problemas,
          solucionesSugeridas,
        });
      }
    });

    return {
      problemasGenerales,
      detallesPorProducto,
    };
  }

  /**
   * Helper para extraer mensajes de error
   */
  private static extractErrorMessage(error: AxiosError, defaultMessage: string): string {
    if (error.response?.data) {
      const errorData = error.response.data as any;

      if (typeof errorData === 'string') {
        return errorData;
      } else if (errorData.message) {
        if (Array.isArray(errorData.message)) {
          return errorData.message.join(', ');
        } else {
          return errorData.message;
        }
      } else if (errorData.error) {
        return errorData.error;
      }
    }

    return error.message || defaultMessage;
  }
}

export default PromocionProductionService;
