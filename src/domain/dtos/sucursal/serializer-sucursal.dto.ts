import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Expose } from 'class-transformer';

export class SerializerSucursalDto {
  @ApiProperty({ description: 'Identificador único de la sucursal.' })
  @Expose()
  id: string;

  @ApiProperty({ description: 'Nombre de la sucursal.' })
  @Expose()
  nombre: string;

  @ApiProperty({ description: 'Horario de apertura.' })
  @Expose()
  horarioApertura: string;

  @ApiProperty({ description: 'Horario de cierre.' })
  @Expose()
  horarioCierre: string;

  @ApiProperty({ description: 'Estado de la sucursal.' })
  @Expose()
  activa: boolean;

  @ApiProperty({ description: 'Información de la empresa.' })
  @Expose()
  empresa: {
    id: string;
    nombre: string;
  };

  @ApiProperty({ description: 'Información del domicilio.' })
  @Expose()
  domicilio: {
    id: string;
    calle: string;
    numero: string;
    localidad: string;
    provincia: string;
  };

  @ApiPropertyOptional({ description: 'Listado de promociones activas.' })
  @Expose()
  promociones?: {
    id: string;
    denominacion: string;
  }[];

  @ApiProperty({ description: 'Fecha de creación.' })
  @Expose()
  createdAt: Date;

  @ApiProperty({ description: 'Fecha de actualización.' })
  @Expose()
  updatedAt: Date;
}