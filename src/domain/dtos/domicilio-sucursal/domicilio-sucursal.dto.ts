import { ApiProperty } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsString,
  IsNumber,
  IsOptional,
  Matches,
  IsNumberString,
} from 'class-validator';

export class DomicilioSucursalDto {
  @ApiProperty({
    description: 'Calle del domicilio de la sucursal',
    example: 'Av. San Martín',
    maxLength: 500,
  })
  @IsNotEmpty({ message: 'La calle no puede estar vacía' })
  @IsString({ message: 'La calle debe ser una cadena de texto' })
  calle: string;

  @ApiProperty({
    description: 'Número de la dirección',
    example: 1234,
  })
  @IsNotEmpty({ message: 'El número no puede estar vacío' })
  @IsNumber({}, { message: 'El número debe ser un valor numérico' })
  numero: number;

  @ApiProperty({
    description: 'Código postal (4 dígitos)',
    example: '5500',
    pattern: '^\\d{4}$',
  })
  @IsNotEmpty({ message: 'El código postal no puede estar vacío' })
  @IsNumberString({}, { message: 'El código postal debe ser numérico' })
  @Matches(/^\d{4}$/, {
    message: 'El código postal debe tener exactamente 4 dígitos',
  })
  codigoPostal: string;

  @ApiProperty({
    description: 'Localidad del domicilio',
    example: 'Mendoza',
  })
  @IsNotEmpty({ message: 'La localidad no puede estar vacía' })
  @IsString({ message: 'La localidad debe ser una cadena de texto' })
  localidad: string;

  @ApiProperty({
    description: 'Número de departamento/oficina (opcional)',
    example: 101,
    required: false,
  })
  @IsOptional()
  @IsNumber(
    {},
    { message: 'El número de departamento debe ser un valor numérico' },
  )
  numeroDpto?: number;

  @ApiProperty({
    description: 'Número de piso (opcional)',
    example: 1,
    required: false,
  })
  @IsOptional()
  @IsNumber({}, { message: 'El número de piso debe ser un valor numérico' })
  pisoDpto?: number;
}
