import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import {
  IsString,
  IsInt,
  IsNotEmpty,
  IsOptional,
  MinLength,
  MaxLength,
  Min,
} from 'class-validator';
// Base reutilizable sin clienteId
class CreateDomicilioBaseDto {
  @ApiProperty({
    description: 'Calle del domicilio.',
    example: 'Av. Libertador',
    maxLength: 500,
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  @MaxLength(500)
  calle: string;

  @ApiProperty({ description: 'Número del domicilio.', example: 1234 })
  @IsInt()
  @IsNotEmpty()
  @Min(1)
  numero: number;

  @ApiProperty({
    description: 'Código postal del domicilio.',
    example: '1425',
    maxLength: 4,
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(4)
  @MaxLength(4)
  codigoPostal: string;

  @ApiProperty({ description: 'Localidad del domicilio.', example: 'CABA' })
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  localidad: string;

  @ApiPropertyOptional({
    description: 'Número de departamento/vivienda (opcional).',
    example: 42,
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  numeroDpto?: number;

  @ApiPropertyOptional({
    description: 'Piso del departamento/vivienda (opcional).',
    example: 4,
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  pisoDpto?: number;
}

// DTO usado cuando el clienteId se pasa por query param (no se valida en body)
export class CreateDomicilioNoClienteIdDto extends CreateDomicilioBaseDto {}

// DTO completo (para endpoints que reciben clienteId en el body)
export class CreateDomicilioDto extends CreateDomicilioBaseDto {
  @ApiProperty({
    description: 'ID del cliente asociado.',
    example: 'uuid-cliente',
  })
  @IsString()
  @IsNotEmpty()
  clienteId: string;
}

export class CreateDomicilioWithAuth0IdDto extends CreateDomicilioBaseDto {}

export class UpdateDomicilioDto extends PartialType(CreateDomicilioDto) {}
