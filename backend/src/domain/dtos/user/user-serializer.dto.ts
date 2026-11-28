import { ApiProperty } from '@nestjs/swagger';
import { Exclude, Expose } from 'class-transformer';
import { Role } from 'src/domain/enums/role.enum';

@Exclude()
export class SerializerUserDto {
  @Expose()
  @ApiProperty({
    description: 'ID del usuario',
    example: '1234567890',
  })
  id: string;

  @Expose()
  @ApiProperty({
    description: 'ID de Auth0 del usuario',
    example: 'auth0|1234567890',
  })
  auth0Id: string;

  @Expose()
  @ApiProperty({
    description: 'Nombre de usuario',
    example: 'juanperez',
  })
  username: string;

  @Expose()
  @ApiProperty({
    description: 'Rol del usuario',
    enum: Role,
    example: Role.CLIENTE,
  })
  role: Role;
}
