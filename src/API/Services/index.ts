// Archivo de índice para exportar todos los servicios de la API
// Este archivo centraliza la exportación de todos los servicios para facilitar las importaciones

// Servicio base
export { default as ApiService } from './ApiService';

// Servicio de autenticación
export { default as AuthService } from './AuthService';

// Servicios principales - Exportar instancias singleton
export { usuarioService as UsuarioService } from './UsuarioService';
export { clienteService as ClienteService } from './ClienteService';
export { domicilioService as DomicilioService } from './DomicilioService';
export { pedidoService as PedidoService } from './PedidoService';
export { categoriaService as CategoriaService } from './CategoriaService';
export { articuloManufacturadoService as ArticuloManufacturadoService } from './ArticuloManufacturadoService';
export { ingredienteService as IngredienteService } from './IngredienteService';

// Servicios con patrón singleton - exportar instancias
export { default as FacturaService } from './FacturaService';
export { default as RankingService } from './RankingService';
export { default as RegistroService } from './RegistroService';

// Servicios de clases estáticas
export { RubroArticuloService } from './RubroArticuloService';

// Re-exportar tipos para conveniencia
export * from '../Types/usuario.types';
export * from '../Types/cliente.types';
export * from '../Types/domicilio.types';
export * from '../Types/pedido.types';
export * from '../Types/categoria.types';
export * from '../Types/articulo.types';
export * from '../Types/ingrediente.types';
export * from '../Types/factura.types';
export * from '../Types/ranking.types';
export * from '../Types/registro.types';

// Alias de tipos para conveniencia
export type { UsuarioDto as Usuario } from '../Types/usuario.types';
export type { ClienteDto as Cliente } from '../Types/cliente.types';
export type { DomicilioDto as Domicilio } from '../Types/domicilio.types';
export type { PedidoDto as Pedido } from '../Types/pedido.types';
export type { CategoriaDto as Categoria } from '../Types/categoria.types';
export type { ArticuloManufacturadoDto as ArticuloManufacturado } from '../Types/articulo.types';
export type { IngredienteDto as ArticuloInsumo } from '../Types/ingrediente.types';
export type { FacturaDto as Factura } from '../Types/factura.types';
export type { RankingItem as RankingData } from '../Types/ranking.types';

// Exportar tipo de respuesta paginada
export interface PaginatedResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
  first: boolean;
  last: boolean;
  numberOfElements: number;
}

// Exportar configuraciones útiles
export const API_ENDPOINTS = {
  BASE_URL: 'http://localhost:8080',
  USUARIOS: '/usuarios',
  CLIENTES: '/clientes',
  DOMICILIOS: '/domicilios',
  PEDIDOS: '/pedidos',
  CATEGORIAS: '/categorias',
  ARTICULOS: '/articulosManufacturados',
  INGREDIENTES: '/ingredientes',
  FACTURAS: '/facturas',
  RANKING: '/ranking',
  REGISTRO: '/registro'
} as const;

// Exportar constantes útiles
export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  NO_CONTENT: 204,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  INTERNAL_SERVER_ERROR: 500
} as const;
