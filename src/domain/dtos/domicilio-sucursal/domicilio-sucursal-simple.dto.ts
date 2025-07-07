import { ApiProperty } from '@nestjs/swagger';

export class DomicilioSucursalSimpleDto {
  @ApiProperty()
  calle: string;

  @ApiProperty()
  numero: string;

  @ApiProperty()
  codigoPostal: string;

  @ApiProperty()
  localidad: string;

  @ApiProperty({ required: false })
  numeroDpto?: number;

  @ApiProperty({ required: false })
  pisoDpto?: number;
}
