import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull } from 'typeorm';
import { Empresa } from 'src/domain/entities/empresa.entity';
import {
  CreateEmpresaDto,
  UpdateEmpresaDto,
} from 'src/domain/dtos/empresa/empresa.dto';
import { BaseService } from 'src/common/bases/base.service';
import {
  SerializerEmpresaDto,
  EmpresaSimpleDto,
} from 'src/domain/dtos/empresa/serializer-empresa.dto';
import { ErrorManager } from 'src/common/exception/error.manager';
import { toDto } from 'src/common/util/transform-dto.util';

@Injectable()
export class EmpresaService extends BaseService<
  Empresa,
  CreateEmpresaDto,
  UpdateEmpresaDto
> {
  constructor(
    @InjectRepository(Empresa)
    private readonly empresaRepository: Repository<Empresa>,
  ) {
    super(empresaRepository);
  }

  /**
   * Obtiene la empresa principal del sistema (generalmente única)
   * @returns Datos de la empresa principal
   */
  async getEmpresaPrincipal(): Promise<SerializerEmpresaDto> {
    try {
      const empresa = await this.empresaRepository.findOne({
        where: { deletedAt: IsNull() },
        relations: ['sucursales'],
        order: { createdAt: 'ASC' },
      });

      if (!empresa) {
        throw new NotFoundException('No se encontró la empresa principal');
      }

      return this.mapToDto(empresa);
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Obtiene todos los datos de la empresa con sus sucursales
   * @param id ID de la empresa
   * @returns Datos completos de la empresa
   */
  async getEmpresaWithSucursales(id: string): Promise<SerializerEmpresaDto> {
    try {
      const empresa = await this.empresaRepository.findOne({
        where: { id, deletedAt: IsNull() },
        relations: ['sucursales'],
      });

      if (!empresa) {
        throw new NotFoundException(`Empresa con ID ${id} no encontrada`);
      }

      return this.mapToDto(empresa);
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Retorna datos básicos de la empresa para mostrar en página principal
   * @returns Datos básicos de la empresa
   */
  async getEmpresaInfo(): Promise<EmpresaSimpleDto> {
    try {
      const empresa = await this.empresaRepository.findOne({
        where: { deletedAt: IsNull() },
        order: { createdAt: 'ASC' },
      });

      if (!empresa) {
        throw new NotFoundException('No se encontró la empresa principal');
      }

      return {
        id: empresa.id,
        nombre: empresa.nombre,
        logoUrl: empresa.logoUrl,
      };
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Actualiza la configuración principal de la empresa
   * @param id ID de la empresa
   * @param updateDto Datos a actualizar
   * @returns Empresa actualizada
   */
  async updateConfiguracion(
    id: string,
    updateDto: UpdateEmpresaDto,
  ): Promise<SerializerEmpresaDto> {
    try {
      await this.update(id, updateDto);
      return this.getEmpresaWithSucursales(id);
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Mapea la entidad Empresa a su DTO
   * @param empresa Entidad Empresa
   * @returns DTO de la empresa
   */
  private mapToDto(empresa: Empresa): SerializerEmpresaDto {
    return toDto(SerializerEmpresaDto, {
      id: empresa.id,
      nombre: empresa.nombre,
      razonSocial: empresa.razonSocial,
      cuil: empresa.cuil,
      email: empresa.email,
      telefono: empresa.telefono,
      sitioWeb: empresa.sitioWeb,
      descripcion: empresa.descripcion,
      logoUrl: empresa.logoUrl,
      cantidadSucursales: empresa.sucursales?.length || 0,
      createdAt: empresa.createdAt,
      updatedAt: new Date(),
    });
  }
}
