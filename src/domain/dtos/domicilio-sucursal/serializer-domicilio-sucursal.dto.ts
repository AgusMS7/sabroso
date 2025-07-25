import { ApiProperty } from '@nestjs/swagger';
import { Expose } from 'class-transformer';
import { FullBaseDto } from '../../../common/dtos/base-full.dto';

export class SerializerDomicilioSucursalDto extends FullBaseDto {
  @ApiProperty({
    description: 'Calle del domicilio de la sucursal',
    example: 'Av. San Martín',
  })
  @Expose()
  calle: string;

  @ApiProperty({
    description: 'Número de la dirección',
    example: '1234',
  })
  @Expose()
  numero: string;

  @ApiProperty({
    description: 'Código postal',
    example: '5500',
  })
  @Expose()
  codigoPostal: string;

  @ApiProperty({
    description: 'Localidad del domicilio',
    example: 'Mendoza',
  })
  @Expose()
  localidad: string;

  @ApiProperty({
    description: 'Número de departamento/oficina',
    example: 101,
    required: false,
  })
  @Expose()
  numeroDpto?: number;

  @ApiProperty({
    description: 'Número de piso',
    example: 1,
    required: false,
  })
  @Expose()
  pisoDpto?: number;

  @ApiProperty({
    description: 'Dirección completa formateada',
    example: 'Av. San Martín 1234, Piso 1, Dpto 101, Mendoza (5500)',
  })
  @Expose()
  get direccionCompleta(): string {
    let direccion = `${this.calle} ${this.numero}`;

    if (this.pisoDpto || this.numeroDpto) {
      const detalles: string[] = [];
      if (this.pisoDpto) detalles.push(`Piso ${this.pisoDpto}`);
      if (this.numeroDpto) detalles.push(`Dpto ${this.numeroDpto}`);
      direccion += `, ${detalles.join(', ')}`;
    }

    direccion += `, ${this.localidad} (${this.codigoPostal})`;
    return direccion;
  }
}
