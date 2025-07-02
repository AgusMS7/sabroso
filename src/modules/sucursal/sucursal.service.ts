import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull } from 'typeorm';
import { Sucursal } from 'src/domain/entities/sucursal.entity';
import { DomicilioSucursal } from 'src/domain/entities/domicilio-sucursal.entity';
import {
  CreateSucursalDto,
  UpdateSucursalDto,
} from 'src/domain/dtos/sucursal/sucursal.dto';
import { SerializerSucursalDto } from 'src/domain/dtos/sucursal/serializer-sucursal.dto';
import { BaseService } from 'src/common/bases/base.service';
import { toDto, toDtoList } from 'src/common/util/transform-dto.util';

@Injectable()
export class SucursalService extends BaseService<
  Sucursal,
  CreateSucursalDto,
  UpdateSucursalDto
> {
  constructor(
    @InjectRepository(Sucursal)
    private readonly sucursalRepository: Repository<Sucursal>,
    @InjectRepository(DomicilioSucursal)
    private readonly domicilioSucursalRepository: Repository<DomicilioSucursal>,
  ) {
    super(sucursalRepository);
  }

  async createSucursal(
    createDto: CreateSucursalDto,
  ): Promise<SerializerSucursalDto> {
    // Crear el domicilio de la sucursal primero
    const domicilio = this.domicilioSucursalRepository.create(
      createDto.domicilio,
    );
    const savedDomicilio =
      await this.domicilioSucursalRepository.save(domicilio);

    // Crear la sucursal con el domicilio
    const sucursal = this.sucursalRepository.create({
      nombre: createDto.nombre,
      horarioApertura: createDto.horarioApertura,
      horarioCierre: createDto.horarioCierre,
      activa: createDto.activa ?? true,
      empresa: { id: createDto.empresaId },
      domicilio: savedDomicilio,
    });

    const savedSucursal = await this.sucursalRepository.save(sucursal);
    return this.findOneSucursal(savedSucursal.id);
  }

  async updateSucursal(
    id: string,
    updateDto: UpdateSucursalDto,
  ): Promise<SerializerSucursalDto> {
    try {
      console.log('🔄 UpdateSucursal - ID:', id);
      console.log(
        '🔄 UpdateSucursal - DTO:',
        JSON.stringify(updateDto, null, 2),
      );

      const sucursal = await this.sucursalRepository.findOne({
        where: { id, deletedAt: IsNull() },
        relations: ['domicilio', 'empresa'],
      });

      if (!sucursal) {
        throw new NotFoundException(`Sucursal con ID ${id} no encontrada`);
      }

      console.log('🔍 Sucursal encontrada:', sucursal.nombre);

      // Actualizar el domicilio si se proporciona
      let domicilioActualizado = sucursal.domicilio;
      if (updateDto.domicilio) {
        console.log('🏠 Actualizando domicilio...');
        domicilioActualizado = await this.domicilioSucursalRepository.save({
          ...sucursal.domicilio,
          ...updateDto.domicilio,
        });
        console.log('✅ Domicilio actualizado:', domicilioActualizado);
      }

      // Actualizar la sucursal usando update en lugar de save
      console.log('🏢 Actualizando datos de sucursal...');
      const updateData: any = {};

      if (updateDto.nombre) updateData.nombre = updateDto.nombre;
      if (updateDto.horarioApertura)
        updateData.horarioApertura = updateDto.horarioApertura;
      if (updateDto.horarioCierre)
        updateData.horarioCierre = updateDto.horarioCierre;
      if (updateDto.activa !== undefined) updateData.activa = updateDto.activa;
      if (updateDto.empresaId) updateData.empresa = { id: updateDto.empresaId };

      console.log(
        '📝 Datos a actualizar:',
        JSON.stringify(updateData, null, 2),
      );

      if (Object.keys(updateData).length > 0) {
        await this.sucursalRepository.update(id, updateData);
        console.log('✅ Sucursal actualizada con UPDATE');
      } else {
        console.log('ℹ️ No hay datos de sucursal para actualizar');
      }

      console.log('✅ Sucursal actualizada, obteniendo datos actualizados...');
      return this.findOneSucursal(id);
    } catch (error) {
      console.error('❌ Error en updateSucursal:', error);
      console.error('❌ Stack trace:', error.stack);
      console.error('❌ ID sucursal:', id);
      console.error('❌ DTO recibido:', JSON.stringify(updateDto, null, 2));
      throw error;
    }
  }

  async findOneSucursal(id: string): Promise<SerializerSucursalDto> {
    const sucursal = await this.sucursalRepository.findOne({
      where: { id, deletedAt: IsNull() },
      relations: ['empresa', 'domicilio', 'promociones'],
    });

    if (!sucursal) {
      throw new NotFoundException(`Sucursal con ID ${id} no encontrada`);
    }

    return toDto(SerializerSucursalDto, sucursal);
  }

  async findAllSucursales(
    limit?: number,
    activa?: boolean,
  ): Promise<SerializerSucursalDto[]> {
    const whereConditions: any = { deletedAt: IsNull() };

    if (activa !== undefined) {
      whereConditions.activa = activa;
    }

    const queryOptions: any = {
      where: whereConditions,
      relations: ['empresa', 'domicilio', 'promociones'],
    };

    if (limit) {
      queryOptions.take = limit;
    }

    const sucursales = await this.sucursalRepository.find(queryOptions);

    return toDtoList(SerializerSucursalDto, sucursales);
  }

  async findByEmpresa(empresaId: string): Promise<SerializerSucursalDto[]> {
    const sucursales = await this.sucursalRepository.find({
      where: {
        empresa: { id: empresaId },
        deletedAt: IsNull(),
      },
      relations: ['empresa', 'domicilio', 'promociones'],
    });

    return toDtoList(SerializerSucursalDto, sucursales);
  }
}
