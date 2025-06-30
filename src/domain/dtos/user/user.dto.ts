import { ApiProperty, PartialType } from "@nestjs/swagger";
import { IsEnum, IsNotEmpty, IsString } from "class-validator";
import { Role } from "src/domain/enums/role.enum";

export class CreateUserDto {
    @ApiProperty({
        description: 'ID de Auth0 del usuario',
        example: 'auth0|1234567890'
    })
    @IsString()
    @IsNotEmpty()
    auth0Id: string;

    @ApiProperty({
        description: 'Nombre de usuario',
        example: 'juanperez'
    })
    @IsString()
    @IsNotEmpty()
    username: string;

    @ApiProperty({
        description: 'Rol del usuario',
        enum: Role,
        example: Role.CLIENTE
    })
    @IsEnum(Role)
    role: Role;
}

export class UpdateUserDto extends PartialType(CreateUserDto) {}