// user.controller.ts
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import { UserService } from './user.service';
import { User } from '../../domain/entities/user.entity';
import {
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { toDto } from '../../common/util/transform-dto.util';
import { ControllerFactory } from 'src/common/factory/controller.factory';
import { SerializerUserDto } from 'src/domain/dtos/user/user-serializer.dto';
import { CreateUserDto, UpdateUserDto } from 'src/domain/dtos/user/user.dto';

@ApiTags('Users')
@Controller('usuarios')
export class UserController extends ControllerFactory<
  User,
  CreateUserDto,
  UpdateUserDto,
  SerializerUserDto
>(User, CreateUserDto, UpdateUserDto, SerializerUserDto) {
  constructor(protected readonly userService: UserService) {
    super();
  }

  @Post()
  @ApiOperation({ description: 'Crear usuario' })
  @ApiResponse({
    status: 201,
    description: 'Usuario creado correctamente',
    type: SerializerUserDto,
  })
  @ApiResponse({ status: 400, description: 'Solicitud incorrecta' })
  async createUser(@Body() createUserDto: CreateUserDto, @Req() req) {
    // Extrae el token del header Authorization
    const authHeader = req.headers.authorization;
    const token = authHeader ? authHeader.split(' ')[1] : null;

    return await this.userService.createUser(createUserDto);
  }

  @Get('auth0/:auth0Id')
  @ApiOperation({ summary: 'Obtener un usuario por su Auth0 ID' })
  @ApiParam({ name: 'auth0Id', description: 'Auth0 ID del usuario' })
  async findByAuth0Id(@Param('auth0Id') auth0Id: string) {
    return this.userService.findByAuth0Id(auth0Id);
  }

  @Get()
  @ApiOperation({ description: 'Obtener todos los usuarios' })
  @ApiResponse({
    status: 200,
    description: 'Lista de usuarios obtenida correctamente',
    type: [SerializerUserDto],
  })
  @ApiQuery({
    name: 'auth0Id',
    required: false,
    description: 'Filtrar por Auth0 ID',
  })
  @ApiQuery({
    name: 'email',
    required: false,
    description: 'Filtrar por email',
  })
  @ApiQuery({ name: 'role', required: false, description: 'Filtrar por rol' })
  @ApiQuery({ name: 'page', required: false, description: 'Número de página' })
  @ApiQuery({
    name: 'limit',
    required: false,
    description: 'Elementos por página',
  })
  async getAll(
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '10',
    @Query('auth0Id') auth0Id?: string,
    @Query('email') email?: string,
    @Query('role') role?: string,
  ): Promise<{
    total: number;
    page: number;
    limit: number;
    users: SerializerUserDto[];
  }> {
    const pageNumber = Number(page);
    const limitNumber = Number(limit);
    const filters = { auth0Id, email, role };
    const { users, total } = await this.userService.getAll(
      pageNumber,
      limitNumber,
      filters,
    );
    return {
      users: users.map((user) => toDto(SerializerUserDto, user)),
      total,
      page: pageNumber,
      limit: limitNumber,
    };
  }

  @Get(':id')
  @ApiOperation({ description: 'Obtener usuario por ID' })
  @ApiResponse({
    status: 200,
    description: 'Usuario encontrado',
    type: SerializerUserDto,
  })
  @ApiResponse({ status: 404, description: 'Usuario no encontrado' })
  async getOne(@Param('id') id: string) {
    const user = await this.userService.getOne(id);
    return toDto(SerializerUserDto, user);
  }

  @Patch(':id')
  @ApiOperation({ description: 'Actualizar usuario' })
  @ApiResponse({
    status: 200,
    description: 'Usuario actualizado correctamente',
    type: SerializerUserDto,
  })
  @ApiResponse({ status: 404, description: 'Usuario no encontrado' })
  async updateUser(
    @Param('id') id: string,
    @Body() updateUserDto: UpdateUserDto,
  ) {
    const updatedUser = await this.userService.update(id, updateUserDto);
    return toDto(SerializerUserDto, updatedUser);
  }

  @Delete(':id')
  @ApiOperation({ description: 'Eliminar usuario (soft delete)' })
  @ApiResponse({ status: 200, description: 'Usuario eliminado correctamente' })
  @ApiResponse({ status: 404, description: 'Usuario no encontrado' })
  async softDelete(@Param('id') id: string) {
    return await this.userService.softDelete(id);
  }

  @Post('/recover/:id')
  @ApiOperation({ description: 'Recuperar usuario eliminado' })
  @ApiResponse({ status: 200, description: 'Usuario recuperado correctamente' })
  @ApiResponse({
    status: 404,
    description: 'Usuario no encontrado o no eliminado',
  })
  async recover(@Param('id') id: string) {
    return await this.userService.recover(id);
  }
}
