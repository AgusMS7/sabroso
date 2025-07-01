import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull } from 'typeorm';
import { Sucursal } from 'src/domain/entities/sucursal.entity';
import { CreateSucursalDto, UpdateSucursalDto } from 'src/domain/dtos/sucursal/sucursal.dto';
import { SerializerSucursalDto } from 'src/domain/dtos/sucursal/serializer-sucursal.dto';
import { BaseService } from 'src/common/bases/base.service';
import { toDto, toDtoList } from 'src/common/util/transform-dto.util';

@Injectable()
export class SucursalService extends BaseService<Sucursal, CreateSucursalDto, UpdateSucursalDto> {
  constructor(
    @InjectRepository(Sucursal)
    private readonly sucursalRepository: Repository<Sucursal>,
  ) {
    super(sucursalRepository);
  }

  async createSucursal(createDto: CreateSucursalDto): Promise<SerializerSucursalDto> {
    const sucursal = this.sucursalRepository.create({
      nombre: createDto.nombre,
      horarioApertura: createDto.horarioApertura,
      horarioCierre: createDto.horarioCierre,
      activa: createDto.activa ?? true,
      empresa: { id: createDto.empresaId },
      domicilio: { id: createDto.domicilioId }
    });

    const savedSucursal = await this.sucursalRepository.save(sucursal);
    return this.findOneSucursal(savedSucursal.id);
  }

  async updateSucursal(id: string, updateDto: UpdateSucursalDto): Promise<SerializerSucursalDto> {
    const sucursal = await this.findOne(id);
    
    const updatedSucursal = await this.sucursalRepository.save(
      this.sucursalRepository.create({
        ...sucursal,
        nombre: updateDto.nombre ?? sucursal.nombre,
        horarioApertura: updateDto.horarioApertura ?? sucursal.horarioApertura,
        horarioCierre: updateDto.horarioCierre ?? sucursal.horarioCierre,
        activa: updateDto.activa ?? sucursal.activa,
        empresa: updateDto.empresaId ? { id: updateDto.empresaId } : sucursal.empresa,
        domicilio: updateDto.domicilioId ? { id: updateDto.domicilioId } : sucursal.domicilio
      })
    );

    return this.findOneSucursal(id);
  }

  async findOneSucursal(id: string): Promise<SerializerSucursalDto> {
    const sucursal = await this.sucursalRepository.findOne({
      where: { id, deletedAt: IsNull() },
      relations: ['empresa', 'domicilio', 'promociones']
    });

    if (!sucursal) {
      throw new NotFoundException(`Sucursal con ID ${id} no encontrada`);
    }

    return toDto(SerializerSucursalDto, sucursal);
  }

  async findAllSucursales(limit?: number, activa?: boolean): Promise<SerializerSucursalDto[]> {
    const whereConditions: any = { deletedAt: IsNull() };
    
    if (activa !== undefined) {
      whereConditions.activa = activa;
    }

    const queryOptions: any = {
      where: whereConditions,
      relations: ['empresa', 'domicilio', 'promociones']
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
        deletedAt: IsNull()
      },
      relations: ['empresa', 'domicilio', 'promociones']
    });

    return toDtoList(SerializerSucursalDto, sucursales);
  }
}