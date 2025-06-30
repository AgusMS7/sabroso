import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  HttpStatus,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiQuery,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { MenuService } from './menu.service';
import {
  CreateMenuDto,
  UpdateMenuDto,
  GetMenusQueryDto,
  CreateMenuItemDto,
  UpdateMenuItemDto,
  SerializerMenuDto,
} from '../../domain/dtos/menu/menu.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/decorator/roles.guard';
import { Roles } from '../auth/decorator/roles.decorator';
import { Role } from '../../domain/enums';

@ApiTags('Menu')
@Controller('menu')
export class MenuController {
  constructor(private readonly menuService: MenuService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Crear un nuevo menú' })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Menú creado exitosamente',
    type: SerializerMenuDto,
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Datos inválidos',
  })
  async crearMenu(
    @Body() createMenuDto: CreateMenuDto,
  ): Promise<SerializerMenuDto> {
    return await this.menuService.crearMenu(createMenuDto);
  }

  @Get()
  @ApiOperation({ summary: 'Obtener lista de menús con filtros' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Lista de menús obtenida exitosamente',
  })
  @ApiQuery({
    name: 'tipo',
    required: false,
    description: 'Filtrar por tipo de menú',
  })
  @ApiQuery({
    name: 'estado',
    required: false,
    description: 'Filtrar por estado',
  })
  @ApiQuery({
    name: 'diaSemana',
    required: false,
    description: 'Filtrar por día de la semana',
  })
  @ApiQuery({
    name: 'soloDisponibles',
    required: false,
    type: Boolean,
    description: 'Solo menús disponibles',
  })
  @ApiQuery({
    name: 'page',
    required: false,
    type: Number,
    description: 'Página (default: 1)',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    description: 'Límite por página (default: 10)',
  })
  async obtenerMenus(@Query() query: GetMenusQueryDto) {
    return await this.menuService.obtenerMenus(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener un menú por ID' })
  @ApiParam({ name: 'id', description: 'ID del menú' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Menú obtenido exitosamente',
    type: SerializerMenuDto,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Menú no encontrado',
  })
  async obtenerMenuPorId(@Param('id') id: string): Promise<SerializerMenuDto> {
    return await this.menuService.obtenerMenuPorId(id);
  }
  @Put(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Actualizar un menú' })
  @ApiParam({ name: 'id', description: 'ID del menú' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Menú actualizado exitosamente',
    type: SerializerMenuDto,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Menú no encontrado',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Datos inválidos',
  })
  async actualizarMenu(
    @Param('id') id: string,
    @Body() updateMenuDto: UpdateMenuDto,
  ): Promise<SerializerMenuDto> {
    return await this.menuService.actualizarMenu(id, updateMenuDto);
  }
  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Eliminar un menú' })
  @ApiParam({ name: 'id', description: 'ID del menú' })
  @ApiResponse({
    status: HttpStatus.NO_CONTENT,
    description: 'Menú eliminado exitosamente',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Menú no encontrado',
  })
  async eliminarMenu(@Param('id') id: string): Promise<void> {
    return await this.menuService.eliminarMenu(id);
  }

  @Post(':menuId/items')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Agregar un item al menú' })
  @ApiParam({ name: 'menuId', description: 'ID del menú' })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Item agregado al menú exitosamente',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Menú no encontrado',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'El artículo ya está en el menú o datos inválidos',
  })
  async agregarItemAlMenu(
    @Param('menuId') menuId: string,
    @Body() createMenuItemDto: Omit<CreateMenuItemDto, 'menuId'>,
  ) {
    const createDto = { ...createMenuItemDto, menuId };
    return await this.menuService.agregarItemAlMenu(createDto);
  }

  @Get(':menuId/items')
  @ApiOperation({ summary: 'Obtener items de un menú' })
  @ApiParam({ name: 'menuId', description: 'ID del menú' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Items del menú obtenidos exitosamente',
  })
  async obtenerItemsDelMenu(@Param('menuId') menuId: string) {
    return await this.menuService.obtenerItemsDelMenu(menuId);
  }
  @Put('items/:itemId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Actualizar un item del menú' })
  @ApiParam({ name: 'itemId', description: 'ID del item del menú' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Item del menú actualizado exitosamente',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Item del menú no encontrado',
  })
  async actualizarItemDelMenu(
    @Param('itemId') itemId: string,
    @Body() updateMenuItemDto: UpdateMenuItemDto,
  ) {
    return await this.menuService.actualizarItemDelMenu(
      itemId,
      updateMenuItemDto,
    );
  }
  @Delete('items/:itemId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Eliminar un item del menú' })
  @ApiParam({ name: 'itemId', description: 'ID del item del menú' })
  @ApiResponse({
    status: HttpStatus.NO_CONTENT,
    description: 'Item del menú eliminado exitosamente',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Item del menú no encontrado',
  })
  async eliminarItemDelMenu(@Param('itemId') itemId: string): Promise<void> {
    return await this.menuService.eliminarItemDelMenu(itemId);
  }
}
