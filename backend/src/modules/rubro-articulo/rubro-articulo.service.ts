import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull, In, Not } from 'typeorm';
import { RubroArticulo } from 'src/domain/entities/rubro-articulo.entity';
import { DetalleArticuloManufacturado } from 'src/domain/entities/detalle-articulo-manufacturado.entity';
import { ArticuloManufacturado } from 'src/domain/entities/articulo-manufacturado.entity';
import {
  CreateRubroArticuloDto,
  UpdateRubroArticuloDto,
} from 'src/domain/dtos/rubro-articulo/rubro-articulo.dto';
import { SerializerRubroArticuloDto } from 'src/domain/dtos/rubro-articulo/serializer-rubro-articulo.dto';
import { BaseService } from 'src/common/bases/base.service';
import { ErrorManager } from 'src/common/exception/error.manager';
import { toDto, toDtoList } from 'src/common/util/transform-dto.util';

// DTOs adicionales para operaciones específicas
export class SimpleRubroArticuloDto {
  id: string;
  denominacion: string;
}

export class CompleteRubroArticuloDto extends SimpleRubroArticuloDto {
  rubroPadre?: SimpleRubroArticuloDto;
  subRubros?: SimpleRubroArticuloDto[];
}

interface RubroDtoData {
  id: string;
  denominacion: string;
  activo: boolean;
  createdAt: string;
  updatedAt: string | Date;
  cantidadArticulos: number;
  rubroPadre?: { id: string; denominacion: string };
  subRubros?: { id: string; denominacion: string }[];
}

@Injectable()
export class RubroArticuloService extends BaseService<
  RubroArticulo,
  CreateRubroArticuloDto,
  UpdateRubroArticuloDto
> {
  constructor(
    @InjectRepository(RubroArticulo)
    private readonly rubroArticuloRepository: Repository<RubroArticulo>,
    @InjectRepository(DetalleArticuloManufacturado)
    private readonly detalleArticuloManufacturadoRepository: Repository<DetalleArticuloManufacturado>,
    @InjectRepository(ArticuloManufacturado)
    private readonly articuloManufacturadoRepository: Repository<ArticuloManufacturado>,
  ) {
    super(rubroArticuloRepository);
  }

  /**
   * Crea un nuevo RubroArticulo
   * @param createDto DTO con los datos para crear el rubro
   * @param sucursalId ID de la sucursal
   * @returns DTO del rubro creado con datos completos
   */
  async createRubro(
    createDto: CreateRubroArticuloDto,
    sucursalId: string,
  ): Promise<SerializerRubroArticuloDto> {
    const rubro = this.rubroArticuloRepository.create({
      ...createDto,
      idSucursal: sucursalId,
      rubroPadre: createDto.rubroPadreId
        ? { id: createDto.rubroPadreId }
        : undefined,
    });

    const savedRubro = await this.rubroArticuloRepository.save(rubro);
    return this.getOneWithSucursal(savedRubro.id, sucursalId);
  }

  /**
   * Actualiza un RubroArticulo existente
   * @param id ID del rubro a actualizar
   * @param updateDto DTO con los datos para actualizar
   * @param sucursalId ID de la sucursal
   * @returns DTO del rubro actualizado con datos completos
   */
  async updateRubro(
    id: string,
    updateDto: UpdateRubroArticuloDto,
    sucursalId: string,
  ): Promise<SerializerRubroArticuloDto> {
    const rubro = await this.findOneBySucursal(id, sucursalId);

    if (updateDto.rubroPadreId === id) {
      throw new BadRequestException('Un rubro no puede ser su propio padre');
    }

    // Determinar qué hacer con rubroPadre
    let rubroPadreToSet: { id: string } | RubroArticulo | null | undefined;

    if (updateDto.rubroPadreId === null) {
      // Remover padre explícitamente
      rubroPadreToSet = null;
    } else if (updateDto.rubroPadreId) {
      // Si hay un rubroPadreId válido, asignar la relación
      rubroPadreToSet = { id: updateDto.rubroPadreId };
    } else {
      // Si rubroPadreId no está definido, mantener el padre actual
      rubroPadreToSet = rubro.rubroPadre;
    }

    // Para el caso de remover padre, usar update directo del repositorio
    if (rubroPadreToSet === null) {
      // Primero actualizar los campos básicos
      await this.rubroArticuloRepository.update(id, {
        denominacion: updateDto.denominacion || rubro.denominacion,
        activo:
          updateDto.activo !== undefined ? updateDto.activo : rubro.activo,
      });

      // Luego actualizar la relación a null usando un query más específico
      await this.rubroArticuloRepository.query(
        'UPDATE rubro_articulo SET id_rubro_padre = NULL WHERE id = $1',
        [id],
      );
    } else {
      // Para otros casos, usar el método tradicional
      await this.rubroArticuloRepository.save({
        ...rubro,
        ...updateDto,
        rubroPadre: rubroPadreToSet,
      });
    }

    // Obtener el rubro actualizado
    const updatedRubro = await this.rubroArticuloRepository.findOne({
      where: { id },
      relations: ['rubroPadre'],
    });

    if (!updatedRubro) {
      throw new NotFoundException(
        `Rubro con ID ${id} no encontrado después de la actualización`,
      );
    }

    return this.getOneWithSucursal(updatedRubro.id, sucursalId);
  }

  /**
   * Elimina un RubroArticulo y sus subrubros (borrado lógico)
   * @param id ID del rubro a eliminar
   * @param sucursalId ID de la sucursal
   * @returns true si la operación fue exitosa
   */
  async deleteRubro(id: string, sucursalId: string): Promise<boolean> {
    const rubro = await this.findOneBySucursal(id, sucursalId);
    await this.rubroArticuloRepository.softDelete(id);

    // Cascada: buscar insumos del rubro -> detalles -> manufacturados a eliminar
    try {
      const insumosIds = (rubro.articulosInsumo || []).map((i) => i.id);
      if (insumosIds.length > 0) {
        const detalles = await this.detalleArticuloManufacturadoRepository.find(
          {
            where: { articuloInsumo: { id: In(insumosIds) } },
            relations: ['articuloManufacturado'],
          },
        );
        const manufactIds = Array.from(
          new Set(
            detalles.map((d) => d.articuloManufacturado?.id).filter(Boolean),
          ),
        );
        if (manufactIds.length) {
          await Promise.all(
            manufactIds.map((idM) =>
              this.articuloManufacturadoRepository.softDelete(idM),
            ),
          );
        }
      }
    } catch (e) {
      // Loguear pero no impedir eliminación del rubro
      console.warn(
        '⚠️ Error cascada eliminación manufacturados por rubro:',
        (e as Error).message,
      );
    }
    return true;
  }

  /**
   * Obtiene dependencias (insumos y manufacturados) que serían afectados al eliminar el rubro
   */
  async getDependencies(id: string, sucursalId: string) {
    const rubro = await this.rubroArticuloRepository.findOne({
      where: { id, idSucursal: sucursalId },
      relations: ['articulosInsumo'],
    });
    if (!rubro) throw new NotFoundException('Rubro no encontrado');

    const insumos = rubro.articulosInsumo || [];
    let manufacturados: { id: string; denominacion: string }[] = [];
    if (insumos.length) {
      const detalles = await this.detalleArticuloManufacturadoRepository.find({
        where: { articuloInsumo: { id: In(insumos.map((i) => i.id)) } },
        relations: ['articuloInsumo', 'articuloManufacturado'],
      });
      const unique = new Map<string, { id: string; denominacion: string }>();
      detalles.forEach((d) => {
        const am = d.articuloManufacturado;
        if (am?.id)
          unique.set(am.id, { id: am.id, denominacion: am.denominacion });
      });
      manufacturados = Array.from(unique.values());
    }

    return {
      rubro: { id: rubro.id, denominacion: rubro.denominacion },
      counts: {
        insumos: insumos.length,
        manufacturados: manufacturados.length,
      },
      insumos: insumos.map((i) => ({ id: i.id, denominacion: i.denominacion })),
      manufacturados,
    };
  }

  /**
   * Obtiene un RubroArticulo por su ID con todas sus relaciones
   * @param id ID del rubro
   * @returns Entidad RubroArticulo con sus relaciones
   */
  private async findOneDetailed(id: string): Promise<RubroArticulo | null> {
    return this.rubroArticuloRepository.findOne({
      where: { id, deletedAt: IsNull() },
      relations: ['rubroPadre', 'subRubros'],
    });
  }

  /**
   * Obtiene un RubroArticulo por su ID y sucursal, y lo transforma a DTO
   * @param id ID del rubro
   * @param sucursalId ID de la sucursal
   * @returns DTO del rubro con datos completos
   */
  async getOneWithSucursal(
    id: string,
    sucursalId: string,
  ): Promise<SerializerRubroArticuloDto> {
    const rubro = await this.rubroArticuloRepository.findOne({
      where: { id, idSucursal: sucursalId, deletedAt: IsNull() },
      relations: ['rubroPadre', 'subRubros', 'articulosInsumo', 'sucursal'],
    });

    if (!rubro) {
      throw new NotFoundException(
        `Rubro con ID ${id} no encontrado en la sucursal especificada`,
      );
    }

    return toDto(SerializerRubroArticuloDto, {
      ...rubro,
      cantidadArticulos: rubro.articulosInsumo?.length || 0,
    });
  }

  /**
   * Obtiene un RubroArticulo por su ID y lo transforma a DTO (mantener compatibilidad)
   * @param id ID del rubro
   * @returns DTO del rubro con datos completos
   */
  async getOne(id: string): Promise<SerializerRubroArticuloDto> {
    const rubro = await this.rubroArticuloRepository.findOne({
      where: { id, deletedAt: IsNull() },
      relations: ['rubroPadre', 'subRubros', 'articulosInsumo', 'sucursal'],
    });

    if (!rubro) {
      throw new NotFoundException(`Rubro con ID ${id} no encontrado`);
    }

    return toDto(SerializerRubroArticuloDto, {
      ...rubro,
      cantidadArticulos: rubro.articulosInsumo?.length || 0,
    });
  }

  /**
   * Obtiene todos los RubroArticulo de nivel superior (sin padre) filtrados por sucursal
   * @param sucursalId ID de la sucursal
   * @returns Lista de DTOs de rubros raíz
   */
  async getAllParentsBySucursal(
    sucursalId: string,
  ): Promise<SerializerRubroArticuloDto[]> {
    const rubros = await this.rubroArticuloRepository.find({
      where: {
        rubroPadre: IsNull(),
        idSucursal: sucursalId,
        deletedAt: IsNull(),
      },
      relations: ['subRubros', 'articulosInsumo', 'sucursal'],
    });

    return toDtoList(
      SerializerRubroArticuloDto,
      rubros.map((rubro) => ({
        ...rubro,
        cantidadArticulos: rubro.articulosInsumo?.length || 0,
      })),
    );
  }

  /**
   * Obtiene todos los RubroArticulo de nivel superior (sin padre) - mantener compatibilidad
   * @returns Lista de DTOs de rubros raíz
   */
  async getAllParents(): Promise<SerializerRubroArticuloDto[]> {
    const rubros = await this.rubroArticuloRepository.find({
      where: { rubroPadre: IsNull(), deletedAt: IsNull() },
      relations: ['subRubros', 'articulosInsumo', 'sucursal'],
    });

    return toDtoList(
      SerializerRubroArticuloDto,
      rubros.map((rubro) => ({
        ...rubro,
        cantidadArticulos: rubro.articulosInsumo?.length || 0,
      })),
    );
  }

  /**
   * Obtiene todos los RubroArticulo en formato simple filtrados por sucursal
   * @param sucursalId ID de la sucursal
   * @returns Lista de DTOs de todos los rubros
   */
  async getAllSimpleBySucursal(
    sucursalId: string,
  ): Promise<SimpleRubroArticuloDto[]> {
    try {
      const rubros = await this.rubroArticuloRepository.find({
        where: { idSucursal: sucursalId, deletedAt: IsNull() },
        order: { denominacion: 'ASC' },
      });

      return rubros.map((rubro) => ({
        id: rubro.id,
        denominacion: rubro.denominacion,
      }));
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Obtiene todos los RubroArticulo en formato simple - mantener compatibilidad
   * @returns Lista de DTOs de todos los rubros
   */
  async getAllSimple(): Promise<SimpleRubroArticuloDto[]> {
    try {
      const rubros = await this.rubroArticuloRepository.find({
        where: { deletedAt: IsNull() },
        order: { denominacion: 'ASC' },
      });

      return rubros.map((rubro) => ({
        id: rubro.id,
        denominacion: rubro.denominacion,
      }));
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Obtiene la estructura jerárquica completa de rubros filtrados por sucursal
   * @param sucursalId ID de la sucursal
   * @returns Árbol de rubros
   */
  async getRubroTreeBySucursal(
    sucursalId: string,
  ): Promise<SerializerRubroArticuloDto[]> {
    const rubros = await this.rubroArticuloRepository.find({
      where: { idSucursal: sucursalId, deletedAt: IsNull() },
      relations: ['rubroPadre', 'subRubros', 'articulosInsumo', 'sucursal'],
    });

    return toDtoList(
      SerializerRubroArticuloDto,
      rubros.map((rubro) => ({
        ...rubro,
        cantidadArticulos: rubro.articulosInsumo?.length || 0,
      })),
    );
  }

  /**
   * Obtiene rubros paginados con búsqueda
   * @param page Número de página
   * @param limit Límite de elementos por página
   * @param search Término de búsqueda
   * @param sucursalId ID de la sucursal
   * @returns Datos paginados de rubros
   */
  async findAllPaginated(
    page: number = 1,
    limit: number = 10,
    search: string = '',
    sucursalId: string,
    includeDeleted: boolean = false,
    onlyDeleted: boolean = false,
  ) {
    const query = this.rubroArticuloRepository
      .createQueryBuilder('rubro')
      .leftJoinAndSelect('rubro.rubroPadre', 'rubroPadre')
      .leftJoinAndSelect('rubro.subRubros', 'subRubros')
      .leftJoinAndSelect('rubro.articulosInsumo', 'articulosInsumo')
      .withDeleted()
      .where('rubro.idSucursal = :sucursalId', { sucursalId })
      .andWhere('1=1')
      .orderBy('rubro.denominacion', 'ASC');

    if (onlyDeleted) {
      query.andWhere('rubro.deletedAt IS NOT NULL');
    } else if (!includeDeleted) {
      query.andWhere('rubro.deletedAt IS NULL');
    }

    // Aplicar filtro de búsqueda si se proporciona
    if (search && search.trim()) {
      query.andWhere('rubro.denominacion ILIKE :search', {
        search: `%${search.trim()}%`,
      });
    }

    // Calcular offset
    const offset = (page - 1) * limit;

    // Obtener total de elementos para la paginación
    const total = await query.getCount();

    // Aplicar paginación
    const rubros = await query.skip(offset).take(limit).getMany();

    // Transformar a DTOs con información adicional
    const data = toDtoList(
      SerializerRubroArticuloDto,
      rubros.map((rubro) => ({
        ...rubro,
        cantidadArticulos: rubro.articulosInsumo?.length || 0,
      })),
    );

    // Marcar flags eliminado/deletedAt en DTOs
    data.forEach((d) => {
      const original = rubros.find((r) => r.id === d.id);
      d.deletedAt = (original?.deletedAt ?? null) as unknown as Date | null;
      d.eliminado = !!original?.deletedAt;
    });

    return {
      data,
      total,
      page: Number(page),
      limit: Number(limit),
      totalPages: Math.ceil(total / limit),
      hasNextPage: page < Math.ceil(total / limit),
      hasPreviousPage: page > 1,
    };
  }

  /**
   * Restaura un rubro eliminado lógicamente
   */
  async restoreRubro(
    id: string,
    sucursalId: string,
  ): Promise<SerializerRubroArticuloDto> {
    const rubro = await this.rubroArticuloRepository.findOne({
      where: { id, idSucursal: sucursalId },
      withDeleted: true,
      relations: ['rubroPadre', 'subRubros', 'articulosInsumo', 'sucursal'],
    });
    if (!rubro) throw new NotFoundException(`Rubro con ID ${id} no encontrado`);
    if (!rubro.deletedAt) {
      return toDto(SerializerRubroArticuloDto, {
        ...rubro,
        cantidadArticulos: rubro.articulosInsumo?.length || 0,
        deletedAt: null,
        eliminado: false,
      });
    }
    await this.rubroArticuloRepository.restore(id);
    const restored = await this.rubroArticuloRepository.findOne({
      where: { id, idSucursal: sucursalId, deletedAt: IsNull() },
      relations: ['rubroPadre', 'subRubros', 'articulosInsumo', 'sucursal'],
    });
    return toDto(SerializerRubroArticuloDto, {
      ...restored,
      cantidadArticulos: restored?.articulosInsumo?.length || 0,
      deletedAt: null,
      eliminado: false,
    });
  }

  /**
   * Obtiene la estructura jerárquica completa de rubros - mantener compatibilidad
   * @returns Árbol de rubros
   */
  async getRubroTree(): Promise<SerializerRubroArticuloDto[]> {
    const rubros = await this.rubroArticuloRepository.find({
      where: { deletedAt: IsNull() },
      relations: ['rubroPadre', 'subRubros', 'articulosInsumo', 'sucursal'],
    });

    return toDtoList(
      SerializerRubroArticuloDto,
      rubros.map((rubro) => ({
        ...rubro,
        cantidadArticulos: rubro.articulosInsumo?.length || 0,
      })),
    );
  }

  /**
   * Verifica si un rubro tiene artículos insumo asociados
   * @param id ID del rubro
   * @param sucursalId ID de la sucursal
   * @returns true si tiene artículos insumo asociados
   */
  async hasArticulosBySucursal(
    id: string,
    sucursalId: string,
  ): Promise<boolean> {
    try {
      const count = await this.rubroArticuloRepository.count({
        where: {
          id,
          idSucursal: sucursalId,
          articulosInsumo: {
            id: Not(IsNull()),
          },
          deletedAt: IsNull(),
        },
        relations: ['articulosInsumo'],
      });
      return count > 0;
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Verifica si un rubro tiene artículos insumo asociados - mantener compatibilidad
   * @param id ID del rubro
   * @returns true si tiene artículos insumo asociados
   */
  async hasArticulos(id: string): Promise<boolean> {
    try {
      const count = await this.rubroArticuloRepository.count({
        where: {
          id,
          articulosInsumo: {
            id: Not(IsNull()),
          },
          deletedAt: IsNull(),
        },
        relations: ['articulosInsumo'],
      });
      return count > 0;
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Mapea un RubroArticulo a un DTO completo
   * @param rubro Entidad RubroArticulo
   * @returns DTO del rubro
   */
  private mapToCompleteDto(rubro: RubroArticulo): SerializerRubroArticuloDto {
    return toDto(SerializerRubroArticuloDto, this.prepareDtoData(rubro));
  }

  /**
   * Prepara los datos de un RubroArticulo para transformarlos a DTO
   * @param rubro Entidad RubroArticulo
   * @param includeFullHierarchy Si debe incluir la jerarquía completa
   * @returns Datos preparados para DTO
   */
  private prepareDtoData(
    rubro: RubroArticulo,
    _includeFullHierarchy: boolean = false,
  ): RubroDtoData {
    const data: RubroDtoData = {
      id: rubro.id,
      denominacion: rubro.denominacion,
      activo: rubro.activo,
      createdAt: rubro.createdAt,
      updatedAt: rubro.updatedAt || new Date(),
      cantidadArticulos: rubro.articulosInsumo?.length || 0,
    };

    // Incluir rubro padre si existe
    if (rubro.rubroPadre) {
      data.rubroPadre = {
        id: rubro.rubroPadre.id,
        denominacion: rubro.rubroPadre.denominacion,
      };
    }

    // Incluir subrubros si existen
    if (rubro.subRubros && rubro.subRubros.length > 0) {
      data.subRubros = rubro.subRubros
        .filter((subRubro) => !subRubro.deletedAt)
        .map((subRubro) => ({
          id: subRubro.id,
          denominacion: subRubro.denominacion,
        }));
    }

    return data;
  }

  /**
   * Carga recursivamente los subrubros de un rubro
   * @param rubro Rubro a procesar
   */
  private async loadSubRubrosRecursively(rubro: RubroArticulo): Promise<void> {
    if (!rubro.subRubros || rubro.subRubros.length === 0) {
      return;
    }

    for (const subRubro of rubro.subRubros) {
      // Cargar subrubros del subrubro actual
      const loadedSubRubro = await this.rubroArticuloRepository.findOne({
        where: {
          id: subRubro.id,
          deletedAt: IsNull(),
        },
        relations: ['subRubros'],
      });

      if (loadedSubRubro && loadedSubRubro.subRubros.length > 0) {
        // Actualizar la referencia
        subRubro.subRubros = loadedSubRubro.subRubros;
        // Procesar recursivamente
        await this.loadSubRubrosRecursively(subRubro);
      }
    }
  }

  /**
   * Elimina recursivamente un rubro y sus subrubros
   * @param rubro Rubro a eliminar
   */
  private async recursiveDelete(rubro: RubroArticulo): Promise<void> {
    // Si tiene subrubros, eliminarlos primero
    if (rubro.subRubros && rubro.subRubros.length > 0) {
      for (const subRubro of rubro.subRubros) {
        await this.recursiveDelete(subRubro);
      }
    }

    // Marcar como eliminado
    await this.rubroArticuloRepository.softDelete(rubro.id);
  }

  /**
   * Busca un rubro por ID y sucursal
   * @param id ID del rubro
   * @param sucursalId ID de la sucursal
   * @returns Entidad RubroArticulo
   */
  private async findOneBySucursal(
    id: string,
    sucursalId: string,
  ): Promise<RubroArticulo> {
    const rubro = await this.rubroArticuloRepository.findOne({
      where: { id, idSucursal: sucursalId, deletedAt: IsNull() },
      relations: ['rubroPadre', 'subRubros'],
    });

    if (!rubro) {
      throw new NotFoundException(
        `Rubro con ID ${id} no encontrado en la sucursal especificada`,
      );
    }

    return rubro;
  }

  /**
   * Verifica si asignar un nuevo padre crearía un ciclo en la jerarquía
   * @param rubroId ID del rubro a actualizar
   * @param newParentId ID del nuevo padre
   * @returns true si se crearía un ciclo
   */
  private async checkForHierarchyCycles(
    rubroId: string,
    newParentId: string,
  ): Promise<boolean> {
    let currentParentId = newParentId;

    // Recorrer hacia arriba en la jerarquía para detectar ciclos
    while (currentParentId) {
      // Si encontramos el ID original, hay un ciclo
      if (currentParentId === rubroId) {
        return true;
      }

      // Obtener el padre del padre actual
      const parent = await this.rubroArticuloRepository.findOne({
        where: { id: currentParentId, deletedAt: IsNull() },
        relations: ['rubroPadre'],
      });

      if (!parent || !parent.rubroPadre) {
        // Llegamos a un nodo raíz, no hay ciclo
        return false;
      }

      // Continuar con el siguiente nivel
      currentParentId = parent.rubroPadre.id;
    }

    return false;
  }
}
