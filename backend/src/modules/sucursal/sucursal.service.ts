import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull, FindManyOptions, FindOptionsWhere } from 'typeorm';
import { Sucursal } from 'src/domain/entities/sucursal.entity';
import { DomicilioSucursal } from 'src/domain/entities/domicilio-sucursal.entity';
import {
  CreateSucursalDto,
  UpdateSucursalDto,
} from 'src/domain/dtos/sucursal/sucursal.dto';
import { SerializerSucursalDto } from 'src/domain/dtos/sucursal/serializer-sucursal.dto';
import { SerializerDomicilioSucursalDto } from 'src/domain/dtos/domicilio-sucursal/serializer-domicilio-sucursal.dto';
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
    console.log(
      '🆕 [SucursalService] createSucursal - Datos recibidos:',
      JSON.stringify(createDto, null, 2),
    );

    // Crear la sucursal primero (sin domicilio)
    const sucursal = this.sucursalRepository.create({
      nombre: createDto.nombre,
      horarioApertura: createDto.horarioApertura,
      horarioCierre: createDto.horarioCierre,
      activa: createDto.activa ?? true,
      empresa: { id: createDto.empresaId },
    });

    console.log('🆕 Guardando sucursal...');
    const savedSucursal = await this.sucursalRepository.save(sucursal);
    console.log('✅ Sucursal guardada con ID:', savedSucursal.id);

    // Ahora crear el domicilio con el ID de la sucursal
    const domicilio = this.domicilioSucursalRepository.create({
      ...createDto.domicilio,
      idSucursal: savedSucursal.id,
    });

    console.log('🆕 Guardando domicilio...');
    const savedDomicilio =
      await this.domicilioSucursalRepository.save(domicilio);
    console.log('✅ Domicilio guardado con ID:', savedDomicilio.id);

    return this.findOneSucursal(savedSucursal.id);
  }

  async updateSucursal(
    id: string,
    updateDto: UpdateSucursalDto,
  ): Promise<SerializerSucursalDto> {
    try {
      console.log('[DEBUG] UpdateSucursal - INICIO');
      console.log('  - ID:', id);
      console.log('  - DTO completo:', JSON.stringify(updateDto, null, 2));

      // Validar cada campo del DTO
      console.log('[DEBUG] Validando campos del DTO:');
      console.log('  - nombre:', updateDto.nombre, typeof updateDto.nombre);
      console.log(
        '  - horarioApertura:',
        updateDto.horarioApertura,
        typeof updateDto.horarioApertura,
      );
      console.log(
        '  - horarioCierre:',
        updateDto.horarioCierre,
        typeof updateDto.horarioCierre,
      );
      console.log('  - activa:', updateDto.activa, typeof updateDto.activa);
      console.log(
        '  - empresaId:',
        updateDto.empresaId,
        typeof updateDto.empresaId,
      );
      console.log(
        '  - domicilio:',
        updateDto.domicilio ? 'presente' : 'ausente',
      );

      if (updateDto.domicilio) {
        console.log('[DEBUG] Detalles del domicilio:');
        console.log(
          '  - calle:',
          updateDto.domicilio.calle,
          typeof updateDto.domicilio.calle,
        );
        console.log(
          '  - numero:',
          updateDto.domicilio.numero,
          typeof updateDto.domicilio.numero,
        );
        console.log(
          '  - codigoPostal:',
          updateDto.domicilio.codigoPostal,
          typeof updateDto.domicilio.codigoPostal,
        );
        console.log(
          '  - localidad:',
          updateDto.domicilio.localidad,
          typeof updateDto.domicilio.localidad,
        );
        console.log(
          '  - pisoDpto:',
          updateDto.domicilio.pisoDpto,
          typeof updateDto.domicilio.pisoDpto,
        );
        console.log(
          '  - numeroDpto:',
          updateDto.domicilio.numeroDpto,
          typeof updateDto.domicilio.numeroDpto,
        );
      }

      console.log('[DEBUG] Buscando sucursal en base de datos...');
      const sucursal = await this.sucursalRepository.findOne({
        where: { id, deletedAt: IsNull() },
        relations: ['domicilios', 'empresa'],
      });

      if (!sucursal) {
        console.log('[ERROR] Sucursal no encontrada para ID:', id);
        throw new NotFoundException(`Sucursal con ID ${id} no encontrada`);
      }

      console.log('[DEBUG] Sucursal encontrada:');
      console.log('  - Nombre:', sucursal.nombre);
      console.log('  - ID Empresa:', sucursal.empresa?.id);
      console.log('  - Domicilios count:', sucursal.domicilios?.length || 0);

      // Actualizar el domicilio si se proporciona
      if (
        updateDto.domicilio &&
        sucursal.domicilios &&
        sucursal.domicilios[0]
      ) {
        console.log('[DEBUG] Actualizando domicilio...');
        console.log('  - Domicilio actual ID:', sucursal.domicilios[0].id);

        try {
          // Filtrar campos undefined del domicilio
          const domicilioLimpio = Object.fromEntries(
            Object.entries(updateDto.domicilio).filter(
              ([_, value]) => value !== undefined,
            ),
          );
          console.log(
            '  - Domicilio filtrado (sin undefined):',
            JSON.stringify(domicilioLimpio, null, 2),
          );

          // Validar campos requeridos
          const camposRequeridos = [
            'calle',
            'numero',
            'codigoPostal',
            'localidad',
          ];
          const camposFaltantes = camposRequeridos.filter(
            (campo) => !domicilioLimpio[campo],
          );
          if (camposFaltantes.length > 0) {
            console.error(
              '[ERROR] Campos requeridos faltantes:',
              camposFaltantes,
            );
            throw new BadRequestException(
              `Campos requeridos faltantes en domicilio: ${camposFaltantes.join(', ')}`,
            );
          }

          const domicilioToUpdate = {
            ...sucursal.domicilios[0],
            ...domicilioLimpio,
          };
          console.log(
            '  - Datos domicilio a guardar:',
            JSON.stringify(domicilioToUpdate, null, 2),
          );

          await this.domicilioSucursalRepository.save(domicilioToUpdate);
          console.log('[SUCCESS] Domicilio actualizado exitosamente');
        } catch (domicilioError) {
          console.error(
            '[ERROR] Error actualizando domicilio:',
            domicilioError,
          );
          console.error(
            '[ERROR] Stack del error domicilio:',
            (domicilioError as Error).stack,
          );
          throw domicilioError instanceof Error
            ? domicilioError
            : new Error(String(domicilioError));
        }
      } else if (updateDto.domicilio) {
        console.log(
          '[WARNING] Se proporciono domicilio pero no existe domicilio en sucursal',
        );
      }

      // Actualizar la sucursal usando update en lugar de save
      console.log('[DEBUG] Preparando actualizacion de sucursal...');
      const updateData: Partial<Sucursal> = {};

      if (updateDto.nombre) {
        console.log('  - Agregando nombre:', updateDto.nombre);
        updateData.nombre = updateDto.nombre;
      }
      if (updateDto.horarioApertura) {
        console.log(
          '  - Agregando horarioApertura:',
          updateDto.horarioApertura,
        );
        updateData.horarioApertura = updateDto.horarioApertura;
      }
      if (updateDto.horarioCierre) {
        console.log('  - Agregando horarioCierre:', updateDto.horarioCierre);
        updateData.horarioCierre = updateDto.horarioCierre;
      }
      if (updateDto.activa !== undefined) {
        console.log('  - Agregando activa:', updateDto.activa);
        updateData.activa = updateDto.activa;
      }
      if (updateDto.empresaId) {
        console.log(
          '  - Agregando empresaId como idEmpresa:',
          updateDto.empresaId,
        );
        updateData.idEmpresa = updateDto.empresaId;
      }

      console.log(
        '[DEBUG] Datos finales a actualizar:',
        JSON.stringify(updateData, null, 2),
      );

      if (Object.keys(updateData).length > 0) {
        console.log('[DEBUG] Ejecutando update en base de datos...');
        try {
          const updateResult = await this.sucursalRepository.update(
            id,
            updateData,
          );
          console.log('[SUCCESS] Update ejecutado, resultado:', updateResult);
        } catch (updateError) {
          console.error('[ERROR] Error en update de sucursal:', updateError);
          throw updateError instanceof Error
            ? updateError
            : new Error(String(updateError));
        }
      } else {
        console.log('[INFO] No hay datos de sucursal para actualizar');
      }

      console.log('[DEBUG] Obteniendo datos actualizados...');
      return this.findOneSucursal(id);
    } catch (error) {
      console.error('[ERROR] Error COMPLETO en updateSucursal:');
      console.error('  - Tipo de error:', (error as Error).constructor.name);
      console.error('  - Mensaje:', (error as Error).message);
      console.error('  - ID sucursal:', id);
      console.error('  - DTO recibido:', JSON.stringify(updateDto, null, 2));
      console.error('  - Stack completo:', (error as Error).stack);
      throw error instanceof Error ? error : new Error(String(error));
    }
  }

  async findOneSucursal(id: string): Promise<SerializerSucursalDto> {
    try {
      console.log('[DEBUG] findOneSucursal - Buscando ID:', id);

      const sucursal = await this.sucursalRepository.findOne({
        where: { id, deletedAt: IsNull() },
        relations: ['empresa', 'domicilios', 'promociones'],
      });

      console.log('[DEBUG] Sucursal encontrada:', !!sucursal);
      if (!sucursal) {
        console.log('[ERROR] Sucursal no encontrada para ID:', id);
        throw new NotFoundException(`Sucursal con ID ${id} no encontrada`);
      }

      console.log('[DEBUG] Datos de sucursal cargados:');
      console.log('  - ID:', sucursal.id);
      console.log('  - Nombre:', sucursal.nombre);
      console.log('  - Empresa:', sucursal.empresa?.id);
      console.log('  - Domicilios count:', sucursal.domicilios?.length || 0);
      console.log('  - Promociones count:', sucursal.promociones?.length || 0);

      if (sucursal.domicilios && sucursal.domicilios.length > 0) {
        console.log('[DEBUG] Primer domicilio:');
        console.log('  - ID:', sucursal.domicilios[0].id);
        console.log('  - Calle:', sucursal.domicilios[0].calle);
        console.log('  - Numero:', sucursal.domicilios[0].numero);
        console.log('  - Codigo Postal:', sucursal.domicilios[0].codigoPostal);
        console.log('  - Localidad:', sucursal.domicilios[0].localidad);
      }

      console.log('[DEBUG] Iniciando transformacion a DTO...');
      console.log('  - Datos sucursal para transformar:', {
        id: sucursal.id,
        nombre: sucursal.nombre,
        horarioApertura: sucursal.horarioApertura,
        horarioCierre: sucursal.horarioCierre,
        activa: sucursal.activa,
        empresa: sucursal.empresa ? { id: sucursal.empresa.id } : null,
        domiciliosCount: sucursal.domicilios?.length,
      });

      let result: SerializerSucursalDto;
      try {
        result = toDto(SerializerSucursalDto, sucursal);
        console.log('[SUCCESS] DTO base creado');
        console.log('  - Resultado DTO inicial:', {
          id: result.id,
          nombre: result.nombre,
          empresa: result.empresa ? 'presente' : 'ausente',
          domicilio: result.domicilio ? 'presente' : 'ausente',
        });
      } catch (transformError) {
        console.error('[ERROR] Error en transformacion toDto:', transformError);
        throw transformError instanceof Error
          ? transformError
          : new Error(String(transformError));
      }

      // Manually map the first domicilio since we removed the Transform decorator
      if (sucursal.domicilios && sucursal.domicilios.length > 0) {
        console.log('[DEBUG] Mapeando domicilio manualmente...');
        result.domicilio = sucursal
          .domicilios[0] as unknown as SerializerDomicilioSucursalDto;
        console.log('[SUCCESS] Domicilio mapeado');
      } else {
        console.log('[WARNING] No hay domicilios para mapear');
      }

      console.log('[SUCCESS] findOneSucursal completado exitosamente');
      return result;
    } catch (error) {
      console.error('[ERROR] Error en findOneSucursal:');
      console.error('  - ID:', id);
      console.error('  - Error:', (error as Error).message);
      console.error('  - Stack:', (error as Error).stack);
      throw error instanceof Error ? error : new Error(String(error));
    }
  }

  async findAllSucursales(
    limit?: number,
    activa?: boolean,
  ): Promise<SerializerSucursalDto[]> {
    const whereConditions: FindOptionsWhere<Sucursal> = {
      deletedAt: IsNull(),
    };

    if (activa !== undefined) {
      whereConditions.activa = activa;
    }

    const queryOptions: FindManyOptions<Sucursal> = {
      where: whereConditions,
      relations: ['empresa', 'domicilios', 'promociones'],
    };

    if (limit) {
      queryOptions.take = limit;
    }

    const sucursales = await this.sucursalRepository.find(queryOptions);

    const result = toDtoList(SerializerSucursalDto, sucursales);
    // Manually map the first domicilio for each sucursal
    result.forEach((sucursalDto, index) => {
      if (
        sucursales[index].domicilios &&
        sucursales[index].domicilios.length > 0
      ) {
        sucursalDto.domicilio = sucursales[index]
          .domicilios[0] as unknown as SerializerDomicilioSucursalDto;
      }
    });
    return result;
  }

  async findByEmpresa(empresaId: string): Promise<SerializerSucursalDto[]> {
    const sucursales = await this.sucursalRepository.find({
      where: {
        empresa: { id: empresaId },
        deletedAt: IsNull(),
      },
      relations: ['empresa', 'domicilios', 'promociones'],
    });

    const result = toDtoList(SerializerSucursalDto, sucursales);
    // Manually map the first domicilio for each sucursal
    result.forEach((sucursalDto, index) => {
      if (
        sucursales[index].domicilios &&
        sucursales[index].domicilios.length > 0
      ) {
        sucursalDto.domicilio = sucursales[index]
          .domicilios[0] as unknown as SerializerDomicilioSucursalDto;
      }
    });
    return result;
  }
}
