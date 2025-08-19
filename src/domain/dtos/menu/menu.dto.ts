import {
  IsString,
  IsOptional,
  IsEnum,
  IsDateString,
  IsBoolean,
  IsInt,
  IsArray,
  IsUUID,
  ValidateNested,
} from 'class-validator';
import { Type, Expose } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { TipoMenu, EstadoMenu, DiaSemana } from '../../enums';

export class CreateMenuDto {
  @ApiProperty({ description: 'Nombre del menú' })
  @IsString()
  nombre: string;

  @ApiPropertyOptional({ description: 'Descripción del menú' })
  @IsOptional()
  @IsString()
  descripcion?: string;

  @ApiProperty({ enum: TipoMenu, description: 'Tipo de menú' })
  @IsEnum(TipoMenu)
  tipo: TipoMenu;

  @ApiPropertyOptional({ enum: EstadoMenu, description: 'Estado del menú' })
  @IsOptional()
  @IsEnum(EstadoMenu)
  estado?: EstadoMenu;

  @ApiProperty({ description: 'Fecha de inicio (YYYY-MM-DD)' })
  @IsDateString()
  fechaInicio: string;

  @ApiPropertyOptional({ description: 'Fecha de fin (YYYY-MM-DD)' })
  @IsOptional()
  @IsDateString()
  fechaFin?: string;

  @ApiPropertyOptional({ description: 'Hora de inicio (HH:mm)' })
  @IsOptional()
  @IsString()
  horaInicio?: string;

  @ApiPropertyOptional({ description: 'Hora de fin (HH:mm)' })
  @IsOptional()
  @IsString()
  horaFin?: string;

  @ApiPropertyOptional({ description: 'URL de la imagen del menú' })
  @IsOptional()
  @IsString()
  imagen?: string;

  @ApiPropertyOptional({
    enum: DiaSemana,
    isArray: true,
    description: 'Días de la semana en que está disponible',
  })
  @IsOptional()
  @IsArray()
  @IsEnum(DiaSemana, { each: true })
  diasSemana?: DiaSemana[];

  @ApiPropertyOptional({ description: 'Si el menú está disponible' })
  @IsOptional()
  @IsBoolean()
  disponible?: boolean;

  @ApiPropertyOptional({ description: 'Orden de visualización' })
  @IsOptional()
  @IsInt()
  orden?: number;

  @ApiPropertyOptional({ description: 'ID de la sucursal' })
  @IsOptional()
  @IsString()
  sucursalId?: string;
}

export class UpdateMenuDto {
  @ApiPropertyOptional({ description: 'Nombre del menú' })
  @IsOptional()
  @IsString()
  nombre?: string;

  @ApiPropertyOptional({ description: 'Descripción del menú' })
  @IsOptional()
  @IsString()
  descripcion?: string;

  @ApiPropertyOptional({ enum: TipoMenu, description: 'Tipo de menú' })
  @IsOptional()
  @IsEnum(TipoMenu)
  tipo?: TipoMenu;

  @ApiPropertyOptional({ enum: EstadoMenu, description: 'Estado del menú' })
  @IsOptional()
  @IsEnum(EstadoMenu)
  estado?: EstadoMenu;

  @ApiPropertyOptional({ description: 'Fecha de inicio (YYYY-MM-DD)' })
  @IsOptional()
  @IsDateString()
  fechaInicio?: string;

  @ApiPropertyOptional({ description: 'Fecha de fin (YYYY-MM-DD)' })
  @IsOptional()
  @IsDateString()
  fechaFin?: string;

  @ApiPropertyOptional({ description: 'Hora de inicio (HH:mm)' })
  @IsOptional()
  @IsString()
  horaInicio?: string;

  @ApiPropertyOptional({ description: 'Hora de fin (HH:mm)' })
  @IsOptional()
  @IsString()
  horaFin?: string;

  @ApiPropertyOptional({ description: 'URL de la imagen del menú' })
  @IsOptional()
  @IsString()
  imagen?: string;

  @ApiPropertyOptional({
    enum: DiaSemana,
    isArray: true,
    description: 'Días de la semana en que está disponible',
  })
  @IsOptional()
  @IsArray()
  @IsEnum(DiaSemana, { each: true })
  diasSemana?: DiaSemana[];

  @ApiPropertyOptional({ description: 'Si el menú está disponible' })
  @IsOptional()
  @IsBoolean()
  disponible?: boolean;

  @ApiPropertyOptional({ description: 'Orden de visualización' })
  @IsOptional()
  @IsInt()
  orden?: number;

  @ApiPropertyOptional({ description: 'ID de la sucursal' })
  @IsOptional()
  @IsUUID('4', { message: 'El ID de la sucursal debe ser un UUID válido' })
  sucursalId?: string;
}

export class GetMenusQueryDto {
  @ApiPropertyOptional({
    enum: TipoMenu,
    description: 'Filtrar por tipo de menú',
  })
  @IsOptional()
  @IsEnum(TipoMenu)
  tipo?: TipoMenu;

  @ApiPropertyOptional({ enum: EstadoMenu, description: 'Filtrar por estado' })
  @IsOptional()
  @IsEnum(EstadoMenu)
  estado?: EstadoMenu;

  @ApiPropertyOptional({
    enum: DiaSemana,
    description: 'Filtrar por día de la semana',
  })
  @IsOptional()
  @IsEnum(DiaSemana)
  diaSemana?: DiaSemana;

  @ApiPropertyOptional({ description: 'Solo menús disponibles' })
  @IsOptional()
  @IsBoolean()
  soloDisponibles?: boolean;

  @ApiPropertyOptional({ description: 'Página', default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  page?: number = 1;

  @ApiPropertyOptional({ description: 'Límite por página', default: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  limit?: number = 10;

  @ApiPropertyOptional({ description: 'ID de la sucursal' })
  @IsOptional()
  @IsUUID('4', { message: 'El ID de la sucursal debe ser un UUID válido' })
  sucursalId?: string;
}

// DTOs para MenuItem
export class CreateMenuItemDto {
  @ApiProperty({ description: 'ID del menú' })
  @IsString()
  menuId: string;

  @ApiProperty({ description: 'ID del artículo manufacturado' })
  @IsString()
  articuloManufacturadoId: string;

  @ApiPropertyOptional({
    description: 'Precio específico para este item en el menú',
  })
  @IsOptional()
  @Type(() => Number)
  precio?: number;

  @ApiPropertyOptional({
    description: 'Si el item está disponible',
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  disponible?: boolean;

  @ApiPropertyOptional({ description: 'Orden de visualización en el menú' })
  @IsOptional()
  @IsInt()
  orden?: number;
}

export class UpdateMenuItemDto {
  @ApiPropertyOptional({
    description: 'Precio específico para este item en el menú',
  })
  @IsOptional()
  @Type(() => Number)
  precio?: number;

  @ApiPropertyOptional({ description: 'Si el item está disponible' })
  @IsOptional()
  @IsBoolean()
  disponible?: boolean;

  @ApiPropertyOptional({ description: 'Orden de visualización en el menú' })
  @IsOptional()
  @IsInt()
  orden?: number;
}

// Serializer DTOs para respuestas
export class SerializerMenuItemDto {
  @ApiProperty({ description: 'ID del item del menú' })
  @Expose()
  id: string;

  @ApiProperty({ description: 'ID del artículo manufacturado' })
  @Expose()
  articuloManufacturadoId: string;

  @ApiPropertyOptional({ description: 'Precio específico para este item' })
  @Expose()
  precio?: number;

  @ApiProperty({ description: 'Si el item está disponible' })
  @Expose()
  disponible: boolean;

  @ApiProperty({ description: 'Orden de visualización' })
  @Expose()
  orden: number;

  @ApiProperty({ description: 'Fecha de creación' })
  @Expose()
  createdAt: string;

  @ApiProperty({ description: 'Fecha de modificación' })
  @Expose()
  updatedAt: string;

  @ApiPropertyOptional({ description: 'Fecha de eliminación' })
  @Expose()
  deletedAt?: string;

  // Relación con el artículo manufacturado
  @ApiPropertyOptional({ description: 'Detalles del artículo manufacturado' })
  @Expose()
  articuloManufacturado?: any;
}

export class SerializerMenuDto {
  @ApiProperty({ description: 'ID del menú' })
  @Expose()
  id: string;

  @ApiProperty({ description: 'Nombre del menú' })
  @Expose()
  nombre: string;

  @ApiPropertyOptional({ description: 'Descripción del menú' })
  @Expose()
  descripcion?: string;

  @ApiProperty({ enum: TipoMenu, description: 'Tipo de menú' })
  @Expose()
  tipo: TipoMenu;

  @ApiProperty({ enum: EstadoMenu, description: 'Estado del menú' })
  @Expose()
  estado: EstadoMenu;

  @ApiProperty({ description: 'Fecha de inicio' })
  @Expose()
  fechaInicio: Date;

  @ApiPropertyOptional({ description: 'Fecha de fin' })
  @Expose()
  fechaFin?: Date;

  @ApiPropertyOptional({ description: 'Hora de inicio' })
  @Expose()
  horaInicio?: string;

  @ApiPropertyOptional({ description: 'Hora de fin' })
  @Expose()
  horaFin?: string;

  @ApiPropertyOptional({ description: 'URL de la imagen' })
  @Expose()
  imagen?: string;

  @ApiProperty({
    enum: DiaSemana,
    isArray: true,
    description: 'Días disponibles',
  })
  @Expose()
  diasSemana: DiaSemana[];

  @ApiProperty({ description: 'Si está disponible' })
  @Expose()
  disponible: boolean;

  @ApiProperty({ description: 'Orden de visualización' })
  @Expose()
  orden: number;

  @ApiProperty({ description: 'ID de la sucursal' })
  @Expose()
  sucursalId: string;

  @ApiProperty({ description: 'Fecha de creación' })
  @Expose()
  createdAt: string;

  @ApiProperty({ description: 'Fecha de modificación' })
  @Expose()
  updatedAt: string;

  @ApiPropertyOptional({ description: 'Fecha de eliminación' })
  @Expose()
  deletedAt?: string;

  // Relaciones
  @ApiPropertyOptional({ description: 'Detalles de la sucursal' })
  @Expose()
  sucursal?: any;

  @ApiPropertyOptional({
    type: [SerializerMenuItemDto],
    description: 'Items del menú',
  })
  @Expose()
  menuItems?: SerializerMenuItemDto[];
}
