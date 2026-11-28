import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Expose } from 'class-transformer';

export class SerializerEmpresaDto {
  @ApiProperty({
    description: 'Identificador único de la empresa.',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @Expose()
  id: string;

  @ApiProperty({ description: 'Nombre de la empresa.', example: 'Sabroso' })
  @Expose()
  nombre: string;

  @ApiProperty({
    description: 'Razón social de la empresa.',
    example: 'Sabores Argentinos S.A.',
  })
  @Expose()
  razonSocial: string;

  @ApiProperty({
    description: 'CUIL único de la empresa.',
    example: '30123456780',
  })
  @Expose()
  cuil: string;

  @ApiPropertyOptional({
    description: 'Email de contacto de la empresa.',
    example: 'info@sabroso.com',
  })
  @Expose()
  email?: string;

  @ApiPropertyOptional({
    description: 'Teléfono de contacto de la empresa.',
    example: '011-1234-5678',
  })
  @Expose()
  telefono?: string;

  @ApiPropertyOptional({
    description: 'Sitio web de la empresa.',
    example: 'https://www.sabroso.com',
  })
  @Expose()
  sitioWeb?: string;

  @ApiPropertyOptional({ description: 'Descripción de la empresa.' })
  @Expose()
  descripcion?: string;

  @ApiPropertyOptional({ description: 'URL del logo de la empresa.' })
  @Expose()
  logoUrl?: string;

  @ApiProperty({
    description: 'Cantidad de sucursales asociadas a la empresa.',
    example: 3,
  })
  @Expose()
  cantidadSucursales: number;

  @ApiProperty({ description: 'Fecha de creación del registro.' })
  @Expose()
  createdAt: Date;

  @ApiProperty({
    description: 'Fecha de la última actualización del registro.',
  })
  @Expose()
  updatedAt: Date;
}

export class EmpresaSimpleDto {
  @ApiProperty({
    description: 'Identificador único de la empresa.',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @Expose()
  id: string;

  @ApiProperty({ description: 'Nombre de la empresa.', example: 'Sabroso' })
  @Expose()
  nombre: string;

  @ApiProperty({ description: 'URL del logo de la empresa.' })
  @Expose()
  logoUrl?: string;
}
