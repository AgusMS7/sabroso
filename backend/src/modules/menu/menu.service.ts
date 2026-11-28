import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull, FindOptionsWhere } from 'typeorm';
import { Menu } from '../../domain/entities/menu.entity';
import { MenuItem } from '../../domain/entities/menu-item.entity';
import {
  CreateMenuDto,
  UpdateMenuDto,
  GetMenusQueryDto,
  CreateMenuItemDto,
  UpdateMenuItemDto,
  SerializerMenuDto,
} from '../../domain/dtos/menu/menu.dto';
import { EstadoMenu } from '../../domain/enums';
import { BaseService } from '../../common/bases/base.service';
import { ErrorManager } from '../../common/exception/error.manager';

@Injectable()
export class MenuService extends BaseService<
  Menu,
  CreateMenuDto,
  UpdateMenuDto
> {
  constructor(
    @InjectRepository(Menu)
    private readonly menuRepository: Repository<Menu>,
    @InjectRepository(MenuItem)
    private readonly menuItemRepository: Repository<MenuItem>,
  ) {
    super(menuRepository);
  }

  // =============== MÉTODOS PARA MENU ===============

  async crearMenu(createMenuDto: CreateMenuDto): Promise<SerializerMenuDto> {
    try {
      this.validateDateRange(createMenuDto.fechaInicio, createMenuDto.fechaFin);
      this.validateTimeRange(createMenuDto.horaInicio, createMenuDto.horaFin);

      const menu = this.menuRepository.create({
        ...createMenuDto,
        fechaInicio: new Date(createMenuDto.fechaInicio),
        fechaFin: createMenuDto.fechaFin
          ? new Date(createMenuDto.fechaFin)
          : undefined,
        estado: createMenuDto.estado || EstadoMenu.ACTIVO,
        disponible: createMenuDto.disponible ?? true,
        orden: createMenuDto.orden || 0,
        diasSemana: createMenuDto.diasSemana || [],
        sucursalId: createMenuDto.sucursalId || 'default-sucursal-id',
      });

      const savedMenu = await this.menuRepository.save(menu);
      return this.convertirASerializerDto(savedMenu);
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error instanceof Error ? error : new Error(String(error));
      }
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  async obtenerMenus(query: GetMenusQueryDto): Promise<{
    data: SerializerMenuDto[];
    total: number;
    page: number;
    limit: number;
  }> {
    try {
      const {
        page = 1,
        limit = 10,
        tipo,
        estado,
        diaSemana,
        soloDisponibles,
      } = query;

      // Build filter conditions
      const whereConditions: FindOptionsWhere<Menu> = { deletedAt: IsNull() };

      if (tipo) {
        whereConditions.tipo = tipo;
      }

      if (estado) {
        whereConditions.estado = estado;
      }

      if (soloDisponibles) {
        whereConditions.disponible = true;
      }

      // Get menus with basic pagination
      const [menus, total] = await this.menuRepository.findAndCount({
        where: whereConditions,
        take: limit,
        skip: (page - 1) * limit,
        order: { orden: 'ASC', createdAt: 'DESC' },
      });

      // Filter by day of week if specified (since JSON filtering is complex in SQL)
      let filteredMenus = menus;
      if (diaSemana) {
        filteredMenus = menus.filter(
          (menu) => menu.diasSemana && menu.diasSemana.includes(diaSemana),
        );
      }

      return {
        data: filteredMenus.map((menu) => this.convertirASerializerDto(menu)),
        total: diaSemana ? filteredMenus.length : total,
        page,
        limit,
      };
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  async obtenerMenuPorId(id: string): Promise<SerializerMenuDto> {
    try {
      const menu = await this.menuRepository.findOne({
        where: { id, deletedAt: IsNull() },
        relations: ['sucursal', 'menuItems', 'menuItems.articuloManufacturado'],
      });

      if (!menu) {
        throw new NotFoundException(`Menú con ID ${id} no encontrado`);
      }

      return this.convertirASerializerDto(menu);
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  async actualizarMenu(
    id: string,
    updateMenuDto: UpdateMenuDto,
  ): Promise<SerializerMenuDto> {
    try {
      const menu = await this.findOne(id);

      // Validar fechas si se proporcionan
      const fechaInicio = updateMenuDto.fechaInicio
        ? new Date(updateMenuDto.fechaInicio)
        : menu.fechaInicio;
      const fechaFin = updateMenuDto.fechaFin
        ? new Date(updateMenuDto.fechaFin)
        : menu.fechaFin;

      this.validateDateRange(fechaInicio, fechaFin || undefined);
      this.validateTimeRange(updateMenuDto.horaInicio, updateMenuDto.horaFin);

      // Aplicar actualizaciones
      Object.assign(menu, {
        ...updateMenuDto,
        fechaInicio: updateMenuDto.fechaInicio
          ? new Date(updateMenuDto.fechaInicio)
          : menu.fechaInicio,
        fechaFin: updateMenuDto.fechaFin
          ? new Date(updateMenuDto.fechaFin)
          : menu.fechaFin,
      });

      const savedMenu = await this.menuRepository.save(menu);
      return this.convertirASerializerDto(savedMenu);
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error instanceof Error ? error : new Error(String(error));
      }
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  async eliminarMenu(id: string): Promise<void> {
    try {
      // Use soft delete from base service
      await this.softRemove(id);
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  // =============== MÉTODOS PARA MENU ITEMS ===============

  async agregarItemAlMenu(
    createMenuItemDto: CreateMenuItemDto,
  ): Promise<MenuItem> {
    try {
      // Verificar que el menú existe
      await this.findOne(createMenuItemDto.menuId);

      // Verificar que no existe ya este item en el menú
      const existingItem = await this.menuItemRepository.findOne({
        where: {
          menuId: createMenuItemDto.menuId,
          articuloManufacturadoId: createMenuItemDto.articuloManufacturadoId,
          deletedAt: IsNull(),
        },
      });

      if (existingItem) {
        throw new BadRequestException(
          'El artículo ya está agregado a este menú',
        );
      }

      const menuItem = this.menuItemRepository.create({
        ...createMenuItemDto,
        disponible: createMenuItemDto.disponible ?? true,
        orden: createMenuItemDto.orden || 0,
      });

      return await this.menuItemRepository.save(menuItem);
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  async actualizarItemDelMenu(
    itemId: string,
    updateMenuItemDto: UpdateMenuItemDto,
  ): Promise<MenuItem> {
    try {
      const menuItem = await this.findMenuItem(itemId);
      Object.assign(menuItem, updateMenuItemDto);
      return await this.menuItemRepository.save(menuItem);
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  async eliminarItemDelMenu(itemId: string): Promise<void> {
    try {
      const menuItem = await this.findMenuItem(itemId);
      await this.menuItemRepository.softRemove(menuItem);
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  async obtenerItemsDelMenu(menuId: string): Promise<MenuItem[]> {
    try {
      // Verify menu exists
      await this.findOne(menuId);

      return await this.menuItemRepository.find({
        where: { menuId, deletedAt: IsNull() },
        relations: ['articuloManufacturado'],
        order: { orden: 'ASC' },
      });
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  // =============== MÉTODOS AUXILIARES PRIVADOS ===============

  private validateDateRange(
    fechaInicio: Date | string,
    fechaFin?: Date | string,
  ): void {
    if (fechaFin) {
      const inicio = new Date(fechaInicio);
      const fin = new Date(fechaFin);
      if (inicio > fin) {
        throw new BadRequestException(
          'La fecha de inicio no puede ser posterior a la fecha de fin',
        );
      }
    }
  }

  private validateTimeRange(horaInicio?: string, horaFin?: string): void {
    if (horaInicio && horaFin) {
      const inicio = horaInicio.split(':').map(Number);
      const fin = horaFin.split(':').map(Number);
      if (inicio[0] > fin[0] || (inicio[0] === fin[0] && inicio[1] >= fin[1])) {
        throw new BadRequestException(
          'La hora de inicio debe ser anterior a la hora de fin',
        );
      }
    }
  }

  private async findMenuItem(itemId: string): Promise<MenuItem> {
    const menuItem = await this.menuItemRepository.findOne({
      where: { id: itemId, deletedAt: IsNull() },
    });

    if (!menuItem) {
      throw new NotFoundException(
        `Item del menú con ID ${itemId} no encontrado`,
      );
    }

    return menuItem;
  }

  private convertirASerializerDto(menu: Menu): SerializerMenuDto {
    return {
      id: menu.id,
      nombre: menu.nombre,
      descripcion: menu.descripcion,
      tipo: menu.tipo,
      estado: menu.estado,
      fechaInicio: menu.fechaInicio,
      fechaFin: menu.fechaFin ?? undefined,
      horaInicio: menu.horaInicio,
      horaFin: menu.horaFin,
      imagen: menu.imagen,
      diasSemana: menu.diasSemana,
      disponible: menu.disponible,
      orden: menu.orden,
      sucursalId: menu.sucursalId,
      createdAt: menu.createdAt,
      updatedAt: menu.updatedAt,
      deletedAt: menu.deletedAt ?? undefined,
      sucursal: undefined,
      menuItems: undefined,
    };
  }

  // =============== MÉTODOS ESPECÍFICOS POR SUCURSAL ===============

  async obtenerMenusBySucursal(
    sucursalId: string,
    query: GetMenusQueryDto,
  ): Promise<{
    data: SerializerMenuDto[];
    total: number;
    page: number;
    limit: number;
  }> {
    try {
      const {
        page = 1,
        limit = 10,
        tipo,
        estado,
        diaSemana,
        soloDisponibles,
      } = query;

      // Build filter conditions with sucursal filter
      const whereConditions: FindOptionsWhere<Menu> = {
        deletedAt: IsNull(),
        sucursalId: sucursalId,
      };

      if (tipo) {
        whereConditions.tipo = tipo;
      }

      if (estado) {
        whereConditions.estado = estado;
      }

      if (soloDisponibles) {
        whereConditions.disponible = true;
      }

      // Get menus with basic pagination
      const [menus] = await this.menuRepository.findAndCount({
        where: whereConditions,
        take: limit,
        skip: (page - 1) * limit,
        order: { orden: 'ASC', createdAt: 'DESC' },
        relations: ['sucursal'],
      });

      // Filter by diaSemana if provided
      let filteredMenus = menus;
      if (diaSemana) {
        filteredMenus = menus.filter((menu) =>
          menu.diasSemana.includes(diaSemana),
        );
      }

      const data = filteredMenus.map((menu) =>
        this.convertirASerializerDto(menu),
      );

      return {
        data,
        total: filteredMenus.length,
        page,
        limit,
      };
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  async obtenerMenuPorIdBySucursal(
    sucursalId: string,
    id: string,
  ): Promise<SerializerMenuDto> {
    try {
      const menu = await this.menuRepository.findOne({
        where: {
          id,
          sucursalId,
          deletedAt: IsNull(),
        },
        relations: ['sucursal', 'menuItems', 'menuItems.articuloManufacturado'],
      });

      if (!menu) {
        throw new NotFoundException(
          `Menú con ID ${id} no encontrado en la sucursal ${sucursalId}`,
        );
      }

      return this.convertirASerializerDto(menu);
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  async actualizarMenuBySucursal(
    sucursalId: string,
    id: string,
    updateMenuDto: UpdateMenuDto,
  ): Promise<SerializerMenuDto> {
    try {
      const menu = await this.menuRepository.findOne({
        where: {
          id,
          sucursalId,
          deletedAt: IsNull(),
        },
      });

      if (!menu) {
        throw new NotFoundException(
          `Menú con ID ${id} no encontrado en la sucursal ${sucursalId}`,
        );
      }

      if (updateMenuDto.fechaInicio || updateMenuDto.fechaFin) {
        this.validateDateRange(
          updateMenuDto.fechaInicio || menu.fechaInicio,
          updateMenuDto.fechaFin || menu.fechaFin || undefined,
        );
      }

      if (updateMenuDto.horaInicio || updateMenuDto.horaFin) {
        this.validateTimeRange(
          updateMenuDto.horaInicio || menu.horaInicio,
          updateMenuDto.horaFin || menu.horaFin,
        );
      }

      Object.assign(menu, updateMenuDto);
      const updatedMenu = await this.menuRepository.save(menu);
      return this.convertirASerializerDto(updatedMenu);
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  async eliminarMenuBySucursal(sucursalId: string, id: string): Promise<void> {
    try {
      const menu = await this.menuRepository.findOne({
        where: {
          id,
          sucursalId,
          deletedAt: IsNull(),
        },
      });

      if (!menu) {
        throw new NotFoundException(
          `Menú con ID ${id} no encontrado en la sucursal ${sucursalId}`,
        );
      }

      await this.menuRepository.softRemove(menu);
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  async agregarItemAlMenuBySucursal(
    sucursalId: string,
    createMenuItemDto: CreateMenuItemDto,
  ): Promise<MenuItem> {
    try {
      // Verify the menu belongs to the sucursal
      const menu = await this.menuRepository.findOne({
        where: {
          id: createMenuItemDto.menuId,
          sucursalId,
          deletedAt: IsNull(),
        },
      });

      if (!menu) {
        throw new NotFoundException(
          `Menú con ID ${createMenuItemDto.menuId} no encontrado en la sucursal ${sucursalId}`,
        );
      }

      // Check if the item already exists in this menu
      const existingItem = await this.menuItemRepository.findOne({
        where: {
          menuId: createMenuItemDto.menuId,
          articuloManufacturadoId: createMenuItemDto.articuloManufacturadoId,
          deletedAt: IsNull(),
        },
      });

      if (existingItem) {
        throw new BadRequestException(
          'El artículo ya está agregado a este menú',
        );
      }

      const menuItem = this.menuItemRepository.create({
        ...createMenuItemDto,
        disponible: createMenuItemDto.disponible ?? true,
        orden: createMenuItemDto.orden || 0,
      });

      return await this.menuItemRepository.save(menuItem);
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  async obtenerItemsDelMenuBySucursal(
    sucursalId: string,
    menuId: string,
  ): Promise<MenuItem[]> {
    try {
      // Verify the menu belongs to the sucursal
      const menu = await this.menuRepository.findOne({
        where: {
          id: menuId,
          sucursalId,
          deletedAt: IsNull(),
        },
      });

      if (!menu) {
        throw new NotFoundException(
          `Menú con ID ${menuId} no encontrado en la sucursal ${sucursalId}`,
        );
      }

      return await this.menuItemRepository.find({
        where: { menuId, deletedAt: IsNull() },
        relations: ['articuloManufacturado'],
        order: { orden: 'ASC' },
      });
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  async actualizarItemDelMenuBySucursal(
    sucursalId: string,
    itemId: string,
    updateMenuItemDto: UpdateMenuItemDto,
  ): Promise<MenuItem> {
    try {
      const menuItem = await this.menuItemRepository.findOne({
        where: { id: itemId, deletedAt: IsNull() },
        relations: ['menu'],
      });

      if (!menuItem) {
        throw new NotFoundException(
          `Item del menú con ID ${itemId} no encontrado`,
        );
      }

      // Verify the menu belongs to the sucursal
      if (menuItem.menu.sucursalId !== sucursalId) {
        throw new NotFoundException(
          `Item del menú con ID ${itemId} no encontrado en la sucursal ${sucursalId}`,
        );
      }

      Object.assign(menuItem, updateMenuItemDto);
      return await this.menuItemRepository.save(menuItem);
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  async eliminarItemDelMenuBySucursal(
    sucursalId: string,
    itemId: string,
  ): Promise<void> {
    try {
      const menuItem = await this.menuItemRepository.findOne({
        where: { id: itemId, deletedAt: IsNull() },
        relations: ['menu'],
      });

      if (!menuItem) {
        throw new NotFoundException(
          `Item del menú con ID ${itemId} no encontrado`,
        );
      }

      // Verify the menu belongs to the sucursal
      if (menuItem.menu.sucursalId !== sucursalId) {
        throw new NotFoundException(
          `Item del menú con ID ${itemId} no encontrado en la sucursal ${sucursalId}`,
        );
      }

      await this.menuItemRepository.softRemove(menuItem);
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }
}
