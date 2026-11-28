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
  ApiHeader,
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
import { SucursalGuard } from 'src/common/guards/sucursal.guard';
import { SucursalId } from 'src/common/decorators/sucursal-id.decorator';

@ApiTags('Menu')
@Controller('menu')
@UseGuards(SucursalGuard)
@ApiHeader({
  name: 'X-Sucursal-Id',
  description: 'ID de la sucursal',
  required: true,
})
export class MenuController {
  constructor(private readonly menuService: MenuService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Crear un nuevo menú en la sucursal' })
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
    @SucursalId() sucursalId: string,
    @Body() createMenuDto: CreateMenuDto,
  ): Promise<SerializerMenuDto> {
    // Asignar sucursalId del header al DTO
    createMenuDto.sucursalId = sucursalId;
    return await this.menuService.crearMenu(createMenuDto);
  }

  @Get()
  @ApiOperation({
    summary: 'Obtener lista de menús de la sucursal con filtros',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Lista de menús de la sucursal obtenida exitosamente',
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
  async obtenerMenus(
    @SucursalId() sucursalId: string,
    @Query() query: GetMenusQueryDto,
  ) {
    // Agregar filtro por sucursal
    query.sucursalId = sucursalId;
    return await this.menuService.obtenerMenusBySucursal(sucursalId, query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener un menú por ID de la sucursal' })
  @ApiParam({ name: 'id', description: 'ID del menú' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Menú obtenido exitosamente',
    type: SerializerMenuDto,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Menú no encontrado en la sucursal',
  })
  async obtenerMenuPorId(
    @SucursalId() sucursalId: string,
    @Param('id') id: string,
  ): Promise<SerializerMenuDto> {
    return await this.menuService.obtenerMenuPorIdBySucursal(sucursalId, id);
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Actualizar un menú de la sucursal' })
  @ApiParam({ name: 'id', description: 'ID del menú' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Menú actualizado exitosamente',
    type: SerializerMenuDto,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Menú no encontrado en la sucursal',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Datos inválidos',
  })
  async actualizarMenu(
    @SucursalId() sucursalId: string,
    @Param('id') id: string,
    @Body() updateMenuDto: UpdateMenuDto,
  ): Promise<SerializerMenuDto> {
    // Asignar sucursalId del header al DTO
    updateMenuDto.sucursalId = sucursalId;
    return await this.menuService.actualizarMenuBySucursal(
      sucursalId,
      id,
      updateMenuDto,
    );
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Eliminar un menú de la sucursal' })
  @ApiParam({ name: 'id', description: 'ID del menú' })
  @ApiResponse({
    status: HttpStatus.NO_CONTENT,
    description: 'Menú eliminado exitosamente',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Menú no encontrado en la sucursal',
  })
  async eliminarMenu(
    @SucursalId() sucursalId: string,
    @Param('id') id: string,
  ): Promise<void> {
    return await this.menuService.eliminarMenuBySucursal(sucursalId, id);
  }

  @Post(':menuId/items')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Agregar un item al menú de la sucursal' })
  @ApiParam({ name: 'menuId', description: 'ID del menú' })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Item agregado al menú exitosamente',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Menú no encontrado en la sucursal',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'El artículo ya está en el menú o datos inválidos',
  })
  async agregarItemAlMenu(
    @SucursalId() sucursalId: string,
    @Param('menuId') menuId: string,
    @Body() createMenuItemDto: Omit<CreateMenuItemDto, 'menuId'>,
  ) {
    const createDto = { ...createMenuItemDto, menuId };
    return await this.menuService.agregarItemAlMenuBySucursal(
      sucursalId,
      createDto,
    );
  }

  @Get(':menuId/items')
  @ApiOperation({ summary: 'Obtener items de un menú de la sucursal' })
  @ApiParam({ name: 'menuId', description: 'ID del menú' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Items del menú obtenidos exitosamente',
  })
  async obtenerItemsDelMenu(
    @SucursalId() sucursalId: string,
    @Param('menuId') menuId: string,
  ) {
    return await this.menuService.obtenerItemsDelMenuBySucursal(
      sucursalId,
      menuId,
    );
  }

  @Put('items/:itemId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Actualizar un item del menú de la sucursal' })
  @ApiParam({ name: 'itemId', description: 'ID del item del menú' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Item del menú actualizado exitosamente',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Item del menú no encontrado en la sucursal',
  })
  async actualizarItemDelMenu(
    @SucursalId() sucursalId: string,
    @Param('itemId') itemId: string,
    @Body() updateMenuItemDto: UpdateMenuItemDto,
  ) {
    return await this.menuService.actualizarItemDelMenuBySucursal(
      sucursalId,
      itemId,
      updateMenuItemDto,
    );
  }

  @Delete('items/:itemId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Eliminar un item del menú de la sucursal' })
  @ApiParam({ name: 'itemId', description: 'ID del item del menú' })
  @ApiResponse({
    status: HttpStatus.NO_CONTENT,
    description: 'Item del menú eliminado exitosamente',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Item del menú no encontrado en la sucursal',
  })
  async eliminarItemDelMenu(
    @SucursalId() sucursalId: string,
    @Param('itemId') itemId: string,
  ): Promise<void> {
    return await this.menuService.eliminarItemDelMenuBySucursal(
      sucursalId,
      itemId,
    );
  }
}
