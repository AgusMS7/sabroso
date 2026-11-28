import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  Length,
  IsEmail,
  IsOptional,
  IsUrl,
  MinLength,
  MaxLength,
} from 'class-validator';

export class CreateEmpresaDto {
  @ApiProperty({
    description: 'Nombre de la empresa.',
    example: 'Sabroso',
    maxLength: 255,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  nombre: string;

  @ApiProperty({
    description: 'Razón social de la empresa.',
    example: 'Sabores Argentinos S.A.',
    maxLength: 255,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  razonSocial: string;

  @ApiProperty({
    description: 'CUIL único de la empresa.',
    example: '30123456780',
  })
  @IsString()
  @IsNotEmpty()
  @Length(11, 11, { message: 'El CUIL debe tener exactamente 11 caracteres' })
  cuil: string;

  @ApiPropertyOptional({
    description: 'Email de contacto de la empresa.',
    example: 'info@sabroso.com',
  })
  @IsOptional()
  @IsEmail()
  @MaxLength(255)
  email?: string;

  @ApiPropertyOptional({
    description: 'Teléfono de contacto de la empresa.',
    example: '011-1234-5678',
  })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  telefono?: string;

  @ApiPropertyOptional({
    description: 'Sitio web de la empresa.',
    example: 'https://www.sabroso.com',
  })
  @IsOptional()
  @IsUrl()
  @MaxLength(255)
  sitioWeb?: string;

  @ApiPropertyOptional({ description: 'Descripción de la empresa.' })
  @IsOptional()
  @IsString()
  descripcion?: string;

  @ApiPropertyOptional({ description: 'URL del logo de la empresa.' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  logoUrl?: string;
}

export class UpdateEmpresaDto extends PartialType(CreateEmpresaDto) {}
