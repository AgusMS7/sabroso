import { ApiProperty, PartialType } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsBoolean, IsOptional } from 'class-validator';
import { FullBaseDto } from 'src/common/dtos/base-full.dto';

export class CreateSucursalDto {
  @ApiProperty({ description: 'Nombre de la sucursal.', maxLength: 255 })
  @IsString()
  @IsNotEmpty()
  nombre: string;

  @ApiProperty({ description: 'Horario de apertura en formato HH:mm:ss.', example: '09:00:00' })
  @IsString()
  @IsNotEmpty()
  horarioApertura: string;

  @ApiProperty({ description: 'Horario de cierre en formato HH:mm:ss.', example: '18:00:00' })
  @IsString()
  @IsNotEmpty()
  horarioCierre: string;

  @ApiProperty({ description: 'ID de la empresa.' })
  @IsString()
  @IsNotEmpty()
  empresaId: string;

  @ApiProperty({ description: 'ID del domicilio.' })
  @IsString()
  @IsNotEmpty()
  domicilioId: string;

  @ApiProperty({ description: 'Estado de la sucursal.', default: true })
  @IsOptional()
  @IsBoolean()
  activa?: boolean;
}

export class UpdateSucursalDto extends PartialType(CreateSucursalDto) {}