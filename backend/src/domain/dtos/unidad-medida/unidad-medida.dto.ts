import { ApiProperty, PartialType } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsBoolean, IsOptional } from 'class-validator';

export class CreateUnidadMedidaDto {
  @ApiProperty({
    description: 'Denominación de la unidad de medida',
    maxLength: 255,
  })
  @IsString()
  @IsNotEmpty()
  denominacion: string;

  @ApiProperty({
    description: 'Abreviatura de la unidad de medida',
    maxLength: 25,
  })
  @IsString()
  @IsNotEmpty()
  abreviatura: string;

  @ApiProperty({ description: 'Estado de la unidad de medida', default: true })
  @IsOptional()
  @IsBoolean()
  activa?: boolean;
}

export class UpdateUnidadMedidaDto extends PartialType(CreateUnidadMedidaDto) {}
