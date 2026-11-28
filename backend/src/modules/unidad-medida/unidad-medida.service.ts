import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull, Not, In } from 'typeorm';
import { UnidadMedida } from 'src/domain/entities/unidad-medida.entity';
import {
  CreateUnidadMedidaDto,
  UpdateUnidadMedidaDto,
} from 'src/domain/dtos/unidad-medida/unidad-medida.dto';
import { SerializerUnidadMedidaDto } from 'src/domain/dtos/unidad-medida/serializer-unidad-medida.dto';
import { BaseService } from 'src/common/bases/base.service';
import { ErrorManager } from 'src/common/exception/error.manager';
import { toDto, toDtoList } from 'src/common/util/transform-dto.util';
import { ArticuloInsumo } from 'src/domain/entities/articulo-insumo.entity';
import { DetalleArticuloManufacturado } from 'src/domain/entities/detalle-articulo-manufacturado.entity';
import { ArticuloManufacturado } from 'src/domain/entities/articulo-manufacturado.entity';

interface UnidadMedidaDtoData {
  id: string;
  denominacion: string;
  abreviatura: string;
  activa: boolean;
  createdAt: string;
  updatedAt: string | Date;
  deletedAt: string | null;
  eliminado: boolean;
}

@Injectable()
export class UnidadMedidaService extends BaseService<
  UnidadMedida,
  CreateUnidadMedidaDto,
  UpdateUnidadMedidaDto
> {
  constructor(
    @InjectRepository(UnidadMedida)
    private readonly unidadMedidaRepository: Repository<UnidadMedida>,

    @InjectRepository(ArticuloInsumo)
    private readonly articuloInsumoRepository: Repository<ArticuloInsumo>,
    @InjectRepository(DetalleArticuloManufacturado)
    private readonly detalleArticuloManufacturadoRepository: Repository<DetalleArticuloManufacturado>,
    @InjectRepository(ArticuloManufacturado)
    private readonly articuloManufacturadoRepository: Repository<ArticuloManufacturado>,
  ) {
    super(unidadMedidaRepository);
  }

  /**
   * Crea una nueva unidad de medida
   * @param createDto DTO con los datos para crear la unidad de medida
   * @returns DTO de la unidad de medida creada
   */
  async createUnidadMedida(
    createDto: CreateUnidadMedidaDto,
  ): Promise<SerializerUnidadMedidaDto> {
    try {
      // Verificar si ya existe una unidad de medida con el mismo nombre o abreviatura
      const existente = await this.unidadMedidaRepository.findOne({
        where: [
          { denominacion: createDto.denominacion, deletedAt: IsNull() },
          { abreviatura: createDto.abreviatura, deletedAt: IsNull() },
        ],
      });

      if (existente) {
        throw new ConflictException(
          `Ya existe una unidad de medida con la misma denominación o abreviatura: ${existente.denominacion} (${existente.abreviatura})`,
        );
      }

      // Crear unidad de medida
      const unidadMedida = this.unidadMedidaRepository.create({
        denominacion: createDto.denominacion,
        abreviatura: createDto.abreviatura,
      });

      // Guardar
      const savedUnidadMedida =
        await this.unidadMedidaRepository.save(unidadMedida);

      // Transformar a DTO
      return this.mapToSerializerDto(savedUnidadMedida);
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Actualiza una unidad de medida existente
   * @param id ID de la unidad de medida a actualizar
   * @param updateDto DTO con los datos para actualizar
   * @returns DTO de la unidad de medida actualizada
   */
  async updateUnidadMedida(
    id: string,
    updateDto: UpdateUnidadMedidaDto,
  ): Promise<SerializerUnidadMedidaDto> {
    try {
      // Verificar que la unidad de medida existe
      const unidadMedida = await this.unidadMedidaRepository.findOne({
        where: { id, deletedAt: IsNull() },
      });

      if (!unidadMedida) {
        throw new NotFoundException(
          `No se encontró una unidad de medida con el ID: ${id}`,
        );
      }

      // Verificar si ya existe otra unidad de medida con el mismo nombre o abreviatura
      if (updateDto.denominacion || updateDto.abreviatura) {
        const existente = await this.unidadMedidaRepository.findOne({
          where: [
            {
              denominacion: updateDto.denominacion,
              deletedAt: IsNull(),
              id: Not(id),
            },
            {
              abreviatura: updateDto.abreviatura,
              deletedAt: IsNull(),
              id: Not(id),
            },
          ],
        });

        if (existente) {
          throw new ConflictException(
            `Ya existe otra unidad de medida con la misma denominación o abreviatura: ${existente.denominacion} (${existente.abreviatura})`,
          );
        }
      }

      // Actualizar campos
      if (updateDto.denominacion !== undefined) {
        unidadMedida.denominacion = updateDto.denominacion;
      }

      if (updateDto.abreviatura !== undefined) {
        unidadMedida.abreviatura = updateDto.abreviatura;
      }

      // Guardar cambios
      const updatedUnidadMedida =
        await this.unidadMedidaRepository.save(unidadMedida);

      // Transformar a DTO
      return this.mapToSerializerDto(updatedUnidadMedida);
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Elimina lógicamente una unidad de medida
   * @param id ID de la unidad de medida a eliminar
   */
  async softDeleteUnidadMedida(id: string): Promise<void> {
    try {
      // Verificar que la unidad de medida existe
      const unidadMedida = await this.unidadMedidaRepository.findOne({
        where: { id, deletedAt: IsNull() },
      });

      if (!unidadMedida) {
        throw new NotFoundException(
          `No se encontró una unidad de medida con el ID: ${id}`,
        );
      }

      // Eliminar lógicamente
      await this.unidadMedidaRepository.softDelete(id);
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Restaura (revive) una unidad de medida previamente eliminada lógicamente
   */
  async restoreUnidadMedida(id: string): Promise<SerializerUnidadMedidaDto> {
    try {
      const unidad = await this.unidadMedidaRepository.findOne({
        where: { id },
        withDeleted: true,
      });
      if (!unidad)
        throw new NotFoundException(
          `No se encontró una unidad de medida con el ID: ${id}`,
        );

      // Si no está eliminada, devolvemos tal cual
      if (!unidad.deletedAt) {
        return this.mapToSerializerDto(unidad);
      }

      await this.unidadMedidaRepository.restore(id);

      // Opcional: asegurar activa=true al restaurar
      if (unidad.activa === false) {
        await this.unidadMedidaRepository.update(id, { activa: true });
      }

      const restored = await this.unidadMedidaRepository.findOne({
        where: { id },
      });
      return this.mapToSerializerDto(restored!);
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Elimina físicamente una unidad de medida si no tiene artículos insumo asociados
   * @param id ID de la unidad de medida a eliminar
   */
  async hardDeleteValidated(id: string): Promise<void> {
    try {
      // Verificar que la unidad de medida existe
      const unidadMedida = await this.unidadMedidaRepository.findOne({
        where: { id },
      });

      if (!unidadMedida) {
        throw new NotFoundException(
          `No se encontró una unidad de medida con el ID: ${id}`,
        );
      }

      // Verificar si está siendo utilizada por algún artículo insumo
      const enUso = await this.isPresentInArticuloInsumo(id);
      if (enUso) {
        throw new ConflictException(
          'No se puede eliminar la unidad de medida porque está siendo utilizada por artículos insumo',
        );
      }

      // Eliminar físicamente
      await this.unidadMedidaRepository.delete(id);
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Obtiene todas las unidades de medida activas
   * @returns Lista de DTOs de unidades de medida activas
   */
  async findAllActive(): Promise<SerializerUnidadMedidaDto[]> {
    try {
      const unidadesMedida = await this.unidadMedidaRepository.find({
        where: { deletedAt: IsNull() },
        order: { denominacion: 'ASC' },
      });

      return toDtoList(
        SerializerUnidadMedidaDto,
        unidadesMedida.map((unidad) => this.prepareDtoData(unidad)),
      );
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Obtiene una unidad de medida por su ID
   * @param id ID de la unidad de medida
   * @returns DTO de la unidad de medida
   */
  async findOneById(id: string): Promise<SerializerUnidadMedidaDto> {
    try {
      const unidadMedida = await this.unidadMedidaRepository.findOne({
        where: { id, deletedAt: IsNull() },
      });

      if (!unidadMedida) {
        throw new NotFoundException(
          `No se encontró una unidad de medida con el ID: ${id}`,
        );
      }

      return this.mapToSerializerDto(unidadMedida);
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Busca unidades de medida por texto en denominación o abreviatura
   * @param searchText Texto a buscar
   * @returns Lista de DTOs de unidades de medida que coinciden
   */
  async searchByText(searchText: string): Promise<SerializerUnidadMedidaDto[]> {
    try {
      const unidadesMedida = await this.unidadMedidaRepository
        .createQueryBuilder('unidadMedida')
        .where('unidadMedida.deletedAt IS NULL')
        .andWhere(
          '(LOWER(unidadMedida.denominacion) LIKE LOWER(:searchText) OR LOWER(unidadMedida.abreviatura) LIKE LOWER(:searchText))',
          { searchText: `%${searchText}%` },
        )
        .orderBy('unidadMedida.denominacion', 'ASC')
        .getMany();

      return toDtoList(
        SerializerUnidadMedidaDto,
        unidadesMedida.map((unidad) => this.prepareDtoData(unidad)),
      );
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Obtiene unidades de medida con paginación y filtro opcional de búsqueda
   * @param page Número de página (1-based)
   * @param limit Cantidad por página
   * @param search Texto a buscar en denominación o abreviatura
   * @returns Objeto paginado con data, total, page, limit y totalPages
   */
  async findAllPaginated(
    page: number = 1,
    limit: number = 10,
    search?: string,
    includeDeleted?: boolean,
    onlyDeleted?: boolean,
  ): Promise<{
    data: SerializerUnidadMedidaDto[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    try {
      const qb = this.unidadMedidaRepository.createQueryBuilder('unidadMedida');

      // IMPORTANTE: TypeORM añade por defecto deletedAt IS NULL; para incluir/eliminar filtramos correctamente
      if (includeDeleted || onlyDeleted) {
        qb.withDeleted(); // quita el filtro automático de soft delete
      }

      if (onlyDeleted) {
        qb.where('unidadMedida.deletedAt IS NOT NULL');
      } // si no es onlyDeleted y no pedimos includeDeleted, el filtro por defecto (sin withDeleted) ya excluye eliminados

      if (search && search.trim() !== '') {
        qb.andWhere(
          '(LOWER(unidadMedida.denominacion) LIKE LOWER(:search) OR LOWER(unidadMedida.abreviatura) LIKE LOWER(:search))',
          { search: `%${search.trim()}%` },
        );
      }

      qb.orderBy('unidadMedida.denominacion', 'ASC')
        .skip((page - 1) * limit)
        .take(limit);

      const [items, total] = await qb.getManyAndCount();

      if (onlyDeleted || includeDeleted) {
        console.log('[UnidadMedidaService.findAllPaginated] flags:', {
          includeDeleted,
          onlyDeleted,
          returned: items.length,
          total,
        });
      }

      return {
        data: toDtoList(
          SerializerUnidadMedidaDto,
          items.map((u) => this.prepareDtoData(u)),
        ),
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      };
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Verifica si una unidad de medida está siendo utilizada por algún artículo insumo
   * @param id ID de la unidad de medida
   * @returns true si está siendo utilizada
   */
  private async isPresentInArticuloInsumo(id: string): Promise<boolean> {
    try {
      const count = await this.articuloInsumoRepository.count({
        where: { unidadMedida: { id }, deletedAt: IsNull() },
      });
      return count > 0;
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Mapea una unidad de medida a su DTO
   * @param unidadMedida Entidad UnidadMedida
   * @returns DTO serializado
   */
  private mapToSerializerDto(
    unidadMedida: UnidadMedida,
  ): SerializerUnidadMedidaDto {
    return toDto(SerializerUnidadMedidaDto, this.prepareDtoData(unidadMedida));
  }

  /**
   * Prepara los datos para el DTO
   * @param unidadMedida Entidad UnidadMedida
   * @returns Datos preparados para el DTO
   */
  private prepareDtoData(unidadMedida: UnidadMedida): UnidadMedidaDtoData {
    return {
      id: unidadMedida.id,
      denominacion: unidadMedida.denominacion,
      abreviatura: unidadMedida.abreviatura,
      activa: unidadMedida.activa,
      createdAt: unidadMedida.createdAt,
      updatedAt: unidadMedida.updatedAt || new Date(),
      deletedAt: unidadMedida.deletedAt || null,
      eliminado: !!unidadMedida.deletedAt,
    };
  }

  /**
   * Obtiene unidades de medida por IDs
   * @param ids Lista de IDs
   * @returns Mapa de unidades de medida por ID
   */
  async findByIds(
    ids: string[],
  ): Promise<Map<string, SerializerUnidadMedidaDto>> {
    try {
      if (!ids.length) {
        return new Map();
      }

      const unidadesMedida = await this.unidadMedidaRepository.find({
        where: { id: In(ids), deletedAt: IsNull() },
        order: { denominacion: 'ASC' },
      });

      const result = new Map<string, SerializerUnidadMedidaDto>();

      for (const unidad of unidadesMedida) {
        result.set(unidad.id, this.mapToSerializerDto(unidad));
      }

      return result;
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Devuelve dependencias (insumos y manufacturados) que utilizan la unidad de medida
   */
  async getDependencies(id: string) {
    const unidad = await this.unidadMedidaRepository.findOne({ where: { id } });
    if (!unidad) throw new NotFoundException('Unidad de medida no encontrada');

    // Insumos que usan esta unidad
    const insumos = await this.articuloInsumoRepository.find({
      where: { unidadMedida: { id } },
      relations: ['unidadMedida'],
    });
    const insumoIds = insumos.map((i) => i.id);
    let manufacturados: { id: string; denominacion: string }[] = [];
    if (insumoIds.length) {
      const detalles = await this.detalleArticuloManufacturadoRepository.find({
        where: { articuloInsumo: { id: In(insumoIds) } },
        relations: ['articuloManufacturado', 'articuloInsumo'],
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
      unidad: { id: unidad.id, denominacion: unidad.denominacion },
      counts: {
        insumos: insumos.length,
        manufacturados: manufacturados.length,
      },
      insumos: insumos.map((i) => ({ id: i.id, denominacion: i.denominacion })),
      manufacturados,
    };
  }
}
