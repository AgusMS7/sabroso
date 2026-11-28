import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Expose } from 'class-transformer';

export class SerializerDomicilioDto {
  @ApiProperty({
    description: 'Identificador único del domicilio.',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @Expose()
  id: string;

  @ApiProperty({
    description: 'Calle del domicilio.',
    example: 'Av. Libertador',
  })
  @Expose()
  calle: string;

  @ApiProperty({
    description: 'Número del domicilio.',
    example: 1234,
  })
  @Expose()
  numero: number;

  @ApiProperty({
    description: 'Código postal del domicilio.',
    example: '1425',
  })
  @Expose()
  codigoPostal: string;

  @ApiProperty({
    description: 'Localidad del domicilio.',
    example: 'CABA',
  })
  @Expose()
  localidad: string;

  @ApiPropertyOptional({
    description: 'Número de departamento/vivienda (opcional).',
    example: 42,
  })
  @Expose()
  numeroDpto?: number;

  @ApiPropertyOptional({
    description: 'Piso del departamento/vivienda (opcional).',
    example: 4,
  })
  @Expose()
  pisoDpto?: number;

  @ApiProperty({
    description: 'Información del cliente asociado.',
    example: { id: 'uuid-cliente', nombre: 'Juan Pérez' },
  })
  @Expose()
  cliente: {
    id: string;
    nombre: string;
  };

  @ApiProperty({
    description: 'Fecha de creación del domicilio.',
    example: '2023-06-15T10:30:00Z',
  })
  @Expose()
  createdAt: Date;

  @ApiProperty({
    description: 'Fecha de última actualización del domicilio.',
    example: '2023-06-16T15:45:30Z',
  })
  @Expose()
  updatedAt: Date;
}
