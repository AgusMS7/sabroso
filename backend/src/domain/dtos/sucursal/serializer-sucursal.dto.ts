import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Expose, Type, Transform } from 'class-transformer';
import { SerializerDomicilioSucursalDto } from '../domicilio-sucursal/serializer-domicilio-sucursal.dto';
import { SerializerEmpresaDto } from '../empresa/serializer-empresa.dto';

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
  @Type(() => SerializerEmpresaDto)
  empresa: SerializerEmpresaDto;

  @ApiProperty({ description: 'Informaci��n del domicilio de la sucursal.' })
  @Expose()

  @Type(() => SerializerDomicilioSucursalDto)
  domicilio: SerializerDomicilioSucursalDto;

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
