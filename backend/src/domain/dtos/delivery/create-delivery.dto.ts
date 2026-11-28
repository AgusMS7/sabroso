import { ApiProperty } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsString,
  IsEmail,
  IsEnum,
  IsOptional,
  IsDateString,
} from 'class-validator';
import { EstadoDelivery } from '../../entities/delivery.entity';

export class CreateDeliveryDto {
  @ApiProperty({
    description: 'Nombre del delivery',
    example: 'Juan Carlos',
  })
  @IsNotEmpty()
  @IsString()
  nombre: string;

  @ApiProperty({
    description: 'Apellido del delivery',
    example: 'Pérez',
  })
  @IsNotEmpty()
  @IsString()
  apellido: string;

  @ApiProperty({
    description: 'Teléfono del delivery',
    example: '+5491123456789',
  })
  @IsNotEmpty()
  @IsString()
  telefono: string;

  @ApiProperty({
    description: 'DNI del delivery',
    example: '12345678',
  })
  @IsNotEmpty()
  @IsString()
  dni: string;

  @ApiProperty({
    description: 'Email del delivery',
    example: 'juan.perez@delivery.com',
  })
  @IsNotEmpty()
  @IsEmail()
  email: string;

  @ApiProperty({
    description: 'Tipo de vehículo del delivery',
    example: 'Motocicleta',
    required: false,
  })
  @IsOptional()
  @IsString()
  vehiculo?: string;

  @ApiProperty({
    description: 'Patente del vehículo',
    example: 'ABC123',
    required: false,
  })
  @IsOptional()
  @IsString()
  patente?: string;

  @ApiProperty({
    description: 'Fecha de inicio del delivery',
    example: '2023-01-15',
  })
  @IsNotEmpty()
  @IsDateString()
  fechaInicio: string;

  @ApiProperty({
    description: 'ID del usuario asociado',
    example: 'uuid-string',
  })
  @IsNotEmpty()
  @IsString()
  idUsuario: string;
}
