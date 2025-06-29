// filepath: c:\Users\leang\Desktop\Sabroso\sabroso-back\Sabroso\src\modules\menu\menu.service.ts
import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Menu } from '../../domain/entities/menu.entity';
import { MenuItem } from '../../domain/entities/menu-item.entity';
import { 
  CreateMenuDto, 
  UpdateMenuDto, 
  GetMenusQueryDto, 
  CreateMenuItemDto,
  UpdateMenuItemDto,
  SerializerMenuDto 
} from '../../domain/dtos/menu/menu.dto';
import { EstadoMenu, TipoMenu, DiaSemana } from '../../domain/enums';

@Injectable()
export class MenuService {
  constructor(
    @InjectRepository(Menu)
    private readonly menuRepository: Repository<Menu>,
    @InjectRepository(MenuItem)
    private readonly menuItemRepository: Repository<MenuItem>,
  ) {}

  // =============== MÉTODOS PARA MENU ===============

  async crearMenu(createMenuDto: CreateMenuDto): Promise<SerializerMenuDto> {
    try {
      // Validar fechas
      if (createMenuDto.fechaFin && new Date(createMenuDto.fechaInicio) > new Date(createMenuDto.fechaFin)) {
        throw new BadRequestException('La fecha de inicio no puede ser posterior a la fecha de fin');
      }

      // Validar horas
      if (createMenuDto.horaInicio && createMenuDto.horaFin) {
        const horaInicio = createMenuDto.horaInicio.split(':').map(Number);
        const horaFin = createMenuDto.horaFin.split(':').map(Number);
        if (horaInicio[0] > horaFin[0] || (horaInicio[0] === horaFin[0] && horaInicio[1] >= horaFin[1])) {
          throw new BadRequestException('La hora de inicio debe ser anterior a la hora de fin');
        }
      }

      const menu = this.menuRepository.create({
        ...createMenuDto,
        fechaInicio: new Date(createMenuDto.fechaInicio),
        fechaFin: createMenuDto.fechaFin ? new Date(createMenuDto.fechaFin) : undefined,
        estado: createMenuDto.estado || EstadoMenu.ACTIVO,
        disponible: createMenuDto.disponible ?? true,
        orden: createMenuDto.orden || 0,
        diasSemana: createMenuDto.diasSemana || [],
      });

      const savedMenu = await this.menuRepository.save(menu);
      return this.convertirASerializerDto(savedMenu);
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new BadRequestException('Error al crear el menú: ' + error.message);
    }
  }

  async obtenerMenus(query: GetMenusQueryDto): Promise<{ data: SerializerMenuDto[], total: number, page: number, limit: number }> {
    const { page = 1, limit = 10, tipo, estado, diaSemana, soloDisponibles } = query;
    
    const queryBuilder = this.menuRepository
      .createQueryBuilder('menu')
      .leftJoinAndSelect('menu.sucursal', 'sucursal')
      .leftJoinAndSelect('menu.menuItems', 'menuItems')
      .leftJoinAndSelect('menuItems.articuloManufacturado', 'articuloManufacturado');

    // Aplicar filtros
    if (tipo) {
      queryBuilder.andWhere('menu.tipo = :tipo', { tipo });
    }

    if (estado) {
      queryBuilder.andWhere('menu.estado = :estado', { estado });
    }

    if (soloDisponibles) {
      queryBuilder.andWhere('menu.disponible = :disponible', { disponible: true });
    }

    if (diaSemana) {
      queryBuilder.andWhere(':diaSemana = ANY(menu.diasSemana)', { diaSemana });
    }

    // Paginación
    const skip = (page - 1) * limit;
    queryBuilder.skip(skip).take(limit);

    // Ordenar por orden y luego por fecha de creación
    queryBuilder.orderBy('menu.orden', 'ASC').addOrderBy('menu.fechaCreacion', 'DESC');

    const [menus, total] = await queryBuilder.getManyAndCount();

    return {
      data: menus.map(menu => this.convertirASerializerDto(menu)),
      total,
      page,
      limit
    };
  }

  async obtenerMenuPorId(id: string): Promise<SerializerMenuDto> {
    const menu = await this.menuRepository.findOne({
      where: { id },
      relations: ['sucursal', 'menuItems', 'menuItems.articuloManufacturado']
    });

    if (!menu) {
      throw new NotFoundException(`Menú con ID ${id} no encontrado`);
    }

    return this.convertirASerializerDto(menu);
  }

  async actualizarMenu(id: string, updateMenuDto: UpdateMenuDto): Promise<SerializerMenuDto> {
    const menu = await this.menuRepository.findOne({
      where: { id }
    });

    if (!menu) {
      throw new NotFoundException(`Menú con ID ${id} no encontrado`);
    }

    // Validar fechas si se proporcionan
    const fechaInicio = updateMenuDto.fechaInicio ? new Date(updateMenuDto.fechaInicio) : menu.fechaInicio;
    const fechaFin = updateMenuDto.fechaFin ? new Date(updateMenuDto.fechaFin) : menu.fechaFin;

    if (fechaFin && fechaInicio > fechaFin) {
      throw new BadRequestException('La fecha de inicio no puede ser posterior a la fecha de fin');
    }

    // Validar horas si se proporcionan
    if (updateMenuDto.horaInicio && updateMenuDto.horaFin) {
      const horaInicio = updateMenuDto.horaInicio.split(':').map(Number);
      const horaFin = updateMenuDto.horaFin.split(':').map(Number);
      if (horaInicio[0] > horaFin[0] || (horaInicio[0] === horaFin[0] && horaInicio[1] >= horaFin[1])) {
        throw new BadRequestException('La hora de inicio debe ser anterior a la hora de fin');
      }
    }

    // Aplicar actualizaciones
    Object.assign(menu, {
      ...updateMenuDto,
      fechaInicio: updateMenuDto.fechaInicio ? new Date(updateMenuDto.fechaInicio) : menu.fechaInicio,
      fechaFin: updateMenuDto.fechaFin ? new Date(updateMenuDto.fechaFin) : menu.fechaFin,
    });

    const savedMenu = await this.menuRepository.save(menu);
    return this.convertirASerializerDto(savedMenu);
  }

  async eliminarMenu(id: string): Promise<void> {
    const result = await this.menuRepository.delete(id);
    
    if (result.affected === 0) {
      throw new NotFoundException(`Menú con ID ${id} no encontrado`);
    }
  }

  // =============== MÉTODOS PARA MENU ITEMS ===============

  async agregarItemAlMenu(createMenuItemDto: CreateMenuItemDto): Promise<any> {
    try {
      // Verificar que el menú existe
      const menu = await this.menuRepository.findOne({
        where: { id: createMenuItemDto.menuId }
      });

      if (!menu) {
        throw new NotFoundException(`Menú con ID ${createMenuItemDto.menuId} no encontrado`);
      }

      // Verificar que no existe ya este item en el menú
      const existingItem = await this.menuItemRepository.findOne({
        where: {
          menuId: createMenuItemDto.menuId,
          articuloManufacturadoId: createMenuItemDto.articuloManufacturadoId
        }
      });

      if (existingItem) {
        throw new BadRequestException('El artículo ya está agregado a este menú');
      }

      const menuItem = this.menuItemRepository.create({
        ...createMenuItemDto,
        disponible: createMenuItemDto.disponible ?? true,
        orden: createMenuItemDto.orden || 0,
      });

      return await this.menuItemRepository.save(menuItem);
    } catch (error) {
      if (error instanceof NotFoundException || error instanceof BadRequestException) {
        throw error;
      }
      throw new BadRequestException('Error al agregar item al menú: ' + error.message);
    }
  }

  async actualizarItemDelMenu(itemId: string, updateMenuItemDto: UpdateMenuItemDto): Promise<any> {
    const menuItem = await this.menuItemRepository.findOne({
      where: { id: itemId }
    });

    if (!menuItem) {
      throw new NotFoundException(`Item del menú con ID ${itemId} no encontrado`);
    }

    Object.assign(menuItem, updateMenuItemDto);

    return await this.menuItemRepository.save(menuItem);
  }

  async eliminarItemDelMenu(itemId: string): Promise<void> {
    const result = await this.menuItemRepository.delete(itemId);
    
    if (result.affected === 0) {
      throw new NotFoundException(`Item del menú con ID ${itemId} no encontrado`);
    }
  }

  async obtenerItemsDelMenu(menuId: string): Promise<any[]> {
    const items = await this.menuItemRepository.find({
      where: { menuId },
      relations: ['articuloManufacturado'],
      order: { orden: 'ASC' }
    });

    return items;
  }

  // =============== MÉTODOS AUXILIARES ===============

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
      sucursal: menu.sucursal,
      menuItems: menu.menuItems?.map(item => ({
        id: item.id,
        articuloManufacturadoId: item.articuloManufacturadoId,
        precio: item.precio,
        disponible: item.disponible,
        orden: item.orden,
        createdAt: item.createdAt,
        updatedAt: item.updatedAt,
        deletedAt: item.deletedAt ?? undefined,
        articuloManufacturado: item.articuloManufacturado,
      })),
    };
  }
}
