import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull, Like } from 'typeorm';
import { Categoria } from 'src/domain/entities/categoria.entity';
import {
  CreateCategoriaDto,
  UpdateCategoriaDto,
} from 'src/domain/dtos/categoria/categoria.dto';
import { SerializerCategoriaDto } from 'src/domain/dtos/categoria/serializer-categoria.dto';
import { BaseService } from 'src/common/bases/base.service';
import { ErrorManager } from 'src/common/exception/error.manager';

@Injectable()
export class CategoriaService extends BaseService<
  Categoria,
  CreateCategoriaDto,
  UpdateCategoriaDto
> {
  constructor(
    @InjectRepository(Categoria)
    private readonly categoriaRepository: Repository<Categoria>,
  ) {
    super(categoriaRepository);
  }

  /**
   * Obtiene todas las categorías activas con filtro opcional por nombre
   * @param nombre Filtro opcional por nombre (búsqueda parcial)
   * @returns Lista de categorías que coinciden con los criterios
   */
  async findAllActive(nombre?: string): Promise<SerializerCategoriaDto[]> {
    try {
      const where: any = { deletedAt: IsNull() };

      if (nombre) {
        where.denominacion = Like(`%${nombre}%`);
      }

      const categorias = await this.categoriaRepository.find({
        where,
        relations: ['articulosManufacturados'],
        order: { denominacion: 'ASC' },
      });

      return categorias.map((categoria) => this.mapEntityToDto(categoria));
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Encuentra una categoría por su ID y carga sus relaciones
   * @param id ID de la categoría
   * @returns Categoría serializada con datos adicionales
   */
  async findOneWithRelations(id: string): Promise<SerializerCategoriaDto> {
    try {
      const categoria = await this.categoriaRepository.findOne({
        where: { id, deletedAt: IsNull() },
        relations: ['articulosManufacturados'],
      });

      if (!categoria) {
        throw new BadRequestException(`Categoría con ID ${id} no encontrada`);
      }

      return this.mapEntityToDto(categoria);
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Elimina suavemente una categoría si no tiene productos asociados
   * @param id ID de la categoría a eliminar
   */
  async softDelete(id: string): Promise<void> {
    try {
      // Obtener la entidad Categoria (NO el SerializerCategoriaDto)
      const categoria = await this.categoriaRepository.findOne({
        where: { id, deletedAt: IsNull() },
        relations: ['articulosManufacturados'],
      });

      if (!categoria) {
        throw new BadRequestException(`Categoría con ID ${id} no encontrada`);
      }

      // Verificar si tiene artículos manufacturados asociados
      const totalProductos = categoria.articulosManufacturados?.length || 0;

      if (totalProductos > 0) {
        throw new BadRequestException(
          `No se puede eliminar la categoría porque tiene ${totalProductos} productos asociados`,
        );
      }

      await this.categoriaRepository.softDelete(id);
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Convierte una entidad Categoria a su DTO serializado
   * @param entity Entidad categoría
   * @returns DTO serializado con datos adicionales
   */
  public mapEntityToDto(entity: Categoria): SerializerCategoriaDto {
    const dto = new SerializerCategoriaDto();
    Object.assign(dto, entity);

    // Agregar contador de productos relacionados
    dto.cantidadArticulosManufacturados =
      entity.articulosManufacturados?.length || 0;

    return dto;
  }

  /**
   * Verifica si ya existe una categoría con la misma denominación
   * @param denominacion Nombre de la categoría
   * @param excludeId ID opcional a excluir de la verificación (para actualizaciones)
   * @returns true si existe, false si no
   */
  async existsByDenominacion(
    denominacion: string,
    excludeId?: string,
  ): Promise<boolean> {
    const query = this.categoriaRepository
      .createQueryBuilder('categoria')
      .where('LOWER(categoria.denominacion) = LOWER(:denominacion)', {
        denominacion,
      })
      .andWhere('categoria.deletedAt IS NULL');

    if (excludeId) {
      query.andWhere('categoria.id != :id', { id: excludeId });
    }

    const count = await query.getCount();
    return count > 0;
  }

  /**
   * Sobrescribe el método create para agregar validación de denominación única
   * @param dto DTO de creación de categoría
   * @returns Categoría creada
   */
  async createWithValidation(
    dto: CreateCategoriaDto,
  ): Promise<SerializerCategoriaDto> {
    try {
      // Verificar denominación única
      const exists = await this.existsByDenominacion(dto.denominacion);
      if (exists) {
        throw new BadRequestException(
          `Ya existe una categoría con la denominación: ${dto.denominacion}`,
        );
      }

      const entity = await super.create(dto);
      return this.mapEntityToDto(entity);
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Sobrescribe el método update para agregar validación de denominación única
   * @param id ID de la categoría a actualizar
   * @param dto DTO de actualización
   * @returns Categoría actualizada
   */
  async updateWithValidation(
    id: string,
    dto: UpdateCategoriaDto,
  ): Promise<SerializerCategoriaDto> {
    try {
      // Si viene denominación, verificar que sea única
      if (dto.denominacion) {
        const exists = await this.existsByDenominacion(dto.denominacion, id);
        if (exists) {
          throw new BadRequestException(
            `Ya existe otra categoría con la denominación: ${dto.denominacion}`,
          );
        }
      }

      const entity = await super.update(id, dto);
      return this.mapEntityToDto(entity);
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }
}
