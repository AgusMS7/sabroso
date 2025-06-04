import { Base } from '../../API/BaseAPIInterface';

// Placeholder para SucursalDto - Reemplazar con import si ya existe
export interface SucursalDto extends Base {
  nombre: string;
  // otros campos de sucursal...
}

// Placeholder para ArticuloManufacturadoDto - Reemplazar con import si ya existe
export interface ArticuloManufacturadoDto extends Base {
  denominacion: string;
  // otros campos de artículo manufacturado...
}

export enum TipoMenu {
  DESAYUNO = 'DESAYUNO',
  ALMUERZO = 'ALMUERZO',
  MERIENDA = 'MERIENDA',
  CENA = 'CENA',
  ESPECIAL = 'ESPECIAL',
  PROMOCION = 'PROMOCION',
  COMBO = 'COMBO',
}

export enum EstadoMenu {
  ACTIVO = 'ACTIVO',
  INACTIVO = 'INACTIVO',
  PAUSADO = 'PAUSADO',
  PROGRAMADO = 'PROGRAMADO',
}

export enum DiaSemana {
  LUNES = 'LUNES',
  MARTES = 'MARTES',
  MIERCOLES = 'MIERCOLES',
  JUEVES = 'JUEVES',
  VIERNES = 'VIERNES',
  SABADO = 'SABADO',
  DOMINGO = 'DOMINGO',
}

export interface CreateMenuDto {
  nombre: string;
  descripcion?: string;
  tipo: TipoMenu;
  estado?: EstadoMenu;
  fechaInicio: string; // YYYY-MM-DD
  fechaFin?: string; // YYYY-MM-DD
  horaInicio?: string; // HH:mm
  horaFin?: string; // HH:mm
  imagen?: string;
  diasSemana?: DiaSemana[];
  disponible?: boolean;
  orden?: number;
  sucursalId: string;
}

export interface MenuDto extends Base {
  nombre: string;
  descripcion?: string;
  tipo: TipoMenu;
  estado: EstadoMenu;
  fechaInicio: Date | string; // El backend puede devolver string, el frontend usará Date
  fechaFin?: Date | string;
  horaInicio?: string;
  horaFin?: string;
  imagen?: string;
  diasSemana: DiaSemana[];
  disponible: boolean;
  orden: number;
  sucursalId: string;
  sucursal?: SucursalDto; 
  menuItems?: MenuItemDto[];
}

export interface CreateMenuItemDto {
  menuId: string;
  articuloManufacturadoId: string;
  precioVentaMenuItem?: number;
  disponible?: boolean;
  orden?: number;
}

export interface MenuItemDto extends Base {
  articuloManufacturadoId: string;
  precioVentaMenuItem?: number;
  disponible: boolean;
  orden: number;
  articuloManufacturado?: ArticuloManufacturadoDto;
}

export interface GetMenusQueryDto {
  tipo?: TipoMenu;
  estado?: EstadoMenu;
  diaSemana?: DiaSemana;
  soloDisponibles?: boolean;
  page?: number;
  limit?: number;
} 