/**
 * Interfaces para artículos manufacturados
 * Para mantener compatibilidad con el resto del sistema
 */
import { ArticuloManufacturadoDto } from '../../API/Types/articulo.types';

// Exportamos la interfaz desde el módulo de API Types para mantener consistencia
export type { ArticuloManufacturadoDto };

// Alias para mantener compatibilidad con código existente
export interface ArticuloManufacturado extends ArticuloManufacturadoDto {}
