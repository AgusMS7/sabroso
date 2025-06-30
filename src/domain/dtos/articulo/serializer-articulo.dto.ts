import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Expose } from 'class-transformer';

export class SerializerArticuloDto {
    @ApiProperty({ description: 'Identificador único del artículo.' })
    @Expose()
    id: string;
  
    @ApiProperty({ description: 'Denominación del artículo.' })
    @Expose()
    denominacion: string;
  
    @ApiProperty({ description: 'Fecha de creación del artículo.' })
    @Expose()
    createdAt: Date;
  
    @ApiProperty({ description: 'Fecha de la última actualización del artículo.' })
    @Expose()
    updatedAt: Date;
  }