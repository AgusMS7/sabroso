import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { FullBaseDto } from 'src/common/dtos/base-full.dto';

export class SerializerClienteDto extends FullBaseDto {
  @ApiPropertyOptional({ description: 'Nombre del cliente' })
  nombre?: string;

  @ApiPropertyOptional({ description: 'Apellido del cliente' })
  apellido?: string;

  @ApiPropertyOptional({ description: 'Teléfono del cliente' })
  telefono?: string;

  @ApiPropertyOptional({ description: 'Email del cliente' })
  email?: string;

  @ApiPropertyOptional({ description: 'Fecha de nacimiento del cliente' })
  fechaNacimiento?: Date;

  @ApiPropertyOptional({
    description: 'ID del domicilio principal asociado',
    example: 'uuid-domicilio',
  })
  domicilioId?: string;

  @ApiPropertyOptional({
    description: 'Información del domicilio principal (si está cargado)',
  })
  domicilioPrincipal?: {
    id: string;
    calle: string;
    numero: number;
    localidad: string;
    codigoPostal: string;
  };

  @ApiPropertyOptional({ description: 'Nombre completo del cliente' })
  nombreCompleto?: string;

  @ApiPropertyOptional({ description: 'Cantidad de pedidos realizados' })
  cantidadPedidos?: number;

  @ApiPropertyOptional({ type: String, description: 'ID del usuario asociado' })
  usuarioId?: string;

  @ApiPropertyOptional({
    type: [String],
    description: 'IDs de productos favoritos',
  })
  productosFavoritosIds?: string[];
}
