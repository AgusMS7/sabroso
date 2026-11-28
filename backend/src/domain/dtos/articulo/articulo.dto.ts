import { ApiProperty, PartialType } from '@nestjs/swagger';
import { IsString, IsNotEmpty } from 'class-validator';

export class CreateArticuloDto {
  @ApiProperty({ description: 'Denominación del artículo.' })
  @IsString()
  @IsNotEmpty()
  denominacion: string;
}

export class UpdateArticuloDto extends PartialType(CreateArticuloDto) {}
