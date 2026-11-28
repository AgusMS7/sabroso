import { DeepPartial, Repository, FindOptionsWhere } from 'typeorm';
import { PaginationDto } from '../dtos/pagination-common.dto';
import {
  getPagingData,
  PaginationMetadata,
} from '../util/pagination-data.util';
import { Base } from './base.entity';
import { ErrorManager } from '../exception/error.manager';

export abstract class BaseService<
  T extends Base,
  CreateDto extends DeepPartial<T>,
  UpdateDto extends DeepPartial<T>,
> {
  constructor(protected readonly repository: Repository<T>) {}

  // Busca una entidad (deletedAt: null) por id, devuelve error si no la encuentra
  async findOne(id: string): Promise<T> {
    try {
      // Corregimos el tipo para FindOptionsWhere
      const where = { id } as FindOptionsWhere<T>;

      // Agregamos deletedAt: null de forma segura verificando que sea una propiedad en T
      if ('deletedAt' in this.repository.metadata.propertiesMap) {
        (where as { deletedAt?: unknown }).deletedAt = null;
      }

      const entity = await this.repository.findOne({
        where,
      });

      if (!entity) {
        throw new ErrorManager(`Entity with id ${id} not found`, 404);
      }
      return entity;
    } catch (error) {
      if (error instanceof ErrorManager) {
        throw error instanceof Error ? error : new Error(String(error));
      }
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  // Guarda una entidad en la base de datos
  async create(createDto: CreateDto): Promise<T> {
    try {
      const savedEntity: T = await this.repository.save(createDto);
      return await this.findOne(savedEntity.id);
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  // Retorna todas las entidades (deletedAt: null) paginadas
  async findAll(
    paginationDto: PaginationDto,
  ): Promise<{ data: T[]; meta: PaginationMetadata }> {
    try {
      // Aseguramos que page y limit sean números válidos
      const page = paginationDto.page || 1;
      const limit = paginationDto.limit || 10;

      // Creamos where de forma segura
      const where = {} as FindOptionsWhere<T>;
      if ('deletedAt' in this.repository.metadata.propertiesMap) {
        (where as { deletedAt?: unknown }).deletedAt = null;
      }

      const entities = await this.repository.find({
        skip: (page - 1) * limit,
        take: limit,
        where,
      });

      return {
        data: entities,
        meta: getPagingData(entities, page, limit),
      };
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  // Retorna todas las entidades paginadas, incluidas las eliminadas
  async findAllIncludeDeletes(
    paginationDto: PaginationDto,
  ): Promise<{ data: T[]; meta: PaginationMetadata }> {
    try {
      // Aseguramos que page y limit sean números válidos
      const page = paginationDto.page || 1;
      const limit = paginationDto.limit || 10;

      const entities = await this.repository.find({
        skip: (page - 1) * limit,
        take: limit,
        withDeleted: true,
      });

      return {
        data: entities,
        meta: getPagingData(entities, page, limit),
      };
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  // Actualización de una entidad; si no la encuentra, retorna error
  async update(id: string, updateDto: UpdateDto): Promise<T> {
    try {
      // Busca la entidad
      const entity = await this.findOne(id);
      // Combina las propiedades del DTO con la entidad existente.
      const updatedEntity = Object.assign(entity, updateDto);
      // Guarda
      await this.repository.save(updatedEntity);
      // Recuperar la entidad actualizada
      return await this.findOne(id);
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  // Eliminación lógica de una entidad
  async softRemove(id: string): Promise<string> {
    try {
      const entity = await this.findOne(id); // Verifica que la entidad existe
      await this.repository.softRemove(entity); // Marca deletedAt
      return `Entity with id ${id} soft deleted`;
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  // Eliminación física de una entidad
  async remove(id: string): Promise<string> {
    try {
      const entity = await this.findOne(id); // Verifica que la entidad existe
      await this.repository.remove(entity); // Si existe la elimina, si no devuelve una excepción
      return `Entity with id ${id} deleted`;
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  // Restauración lógica de una entidad
  async restore(id: string): Promise<T> {
    try {
      // Corregimos el tipo para FindOptionsWhere
      const where: FindOptionsWhere<T> = {
        id,
      } as FindOptionsWhere<T>;

      const entity = await this.repository.findOne({
        where,
        withDeleted: true,
      });

      if (!entity) {
        throw new ErrorManager(`Entity with id ${id} not found`, 404);
      }

      return this.repository.recover(entity);
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }
}
