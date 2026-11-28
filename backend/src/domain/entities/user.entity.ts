import { Base } from "../../common/bases/base.entity";
import { Role } from "../enums/role.enum";
import { Gender } from "../enums/gender.enum";
import { Column, Entity } from "typeorm";
import { ApiProperty } from "@nestjs/swagger";
import { IsString, IsNotEmpty, IsEnum } from "class-validator";


@Entity('users')
export class User extends Base {

    @ApiProperty({
        description: 'ID de Auth0 del usuario',
        example: 'auth0|1234567890'
    })
    @IsString()
    @IsNotEmpty()
    @Column()
    auth0Id: string;

    @ApiProperty({
        description: 'Nombre de usuario',
        example: 'juanperez'
    })
    @IsString()
    @IsNotEmpty()
    @Column()
    username: string;

    @ApiProperty({
        description: 'Rol del usuario',
        enum: Role,
        example: Role.CLIENTE
    })
    @IsEnum(Role)
    @Column({ type: 'enum', enum: Role })
    role: Role;

}
