import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsOptional, IsNumber } from 'class-validator';

export class DomicilioSucursalSimpleDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  calle: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  numero: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  codigoPostal: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  localidad: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsNumber()
  numeroDpto?: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsNumber()
  pisoDpto?: number;
}
