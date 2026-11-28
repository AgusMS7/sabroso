import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsString,
  IsOptional,
  MaxLength,
  IsEmail,
  IsDate,
  IsUUID,
} from 'class-validator';
import { PartialType } from '@nestjs/mapped-types';

export class CreateClienteDto {
  @ApiPropertyOptional({ description: 'Nombre del cliente' })
  @IsString()
  @IsOptional()
  @MaxLength(100)
  nombre?: string;

  @ApiPropertyOptional({ description: 'Apellido del cliente' })
  @IsString()
  @IsOptional()
  @MaxLength(100)
  apellido?: string;

  @ApiPropertyOptional({ description: 'Teléfono del cliente' })
  @IsString()
  @IsOptional()
  @MaxLength(20)
  telefono?: string;

  @ApiPropertyOptional({ description: 'Email del cliente' })
  @IsEmail()
  @IsOptional()
  @MaxLength(100)
  email?: string;

  @ApiPropertyOptional({
    description: 'Fecha de nacimiento del cliente',
    type: Date,
  })
  @IsDate()
  @IsOptional()
  @Type(() => Date)
  fechaNacimiento?: Date;

  @ApiPropertyOptional({
    description: 'ID del domicilio principal',
    example: 'uuid-domicilio',
  })
  @IsUUID('4')
  @IsOptional()
  domicilioId?: string;

  @ApiPropertyOptional({ description: 'ID del usuario asociado' })
  @IsString()
  @IsOptional()
  usuarioId?: string;
}

export class UpdateClienteDto extends PartialType(CreateClienteDto) {}
