import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull, In } from 'typeorm';
import { Domicilio } from 'src/domain/entities/domicilio.entity';
import { CreateDomicilioDto, UpdateDomicilioDto } from 'src/domain/dtos/domicilio/domicilio.dto';
import { BaseService } from 'src/common/bases/base.service';
import { ErrorManager } from 'src/common/exception/error.manager';
import { ClienteService } from '../cliente/cliente.service';
import { SerializerDomicilioDto } from 'src/domain/dtos/domicilio/serializer-domicilio.dto';
import { toDto, toDtoList } from 'src/common/util/transform-dto.util';

@Injectable()
export class DomicilioService extends BaseService<Domicilio, CreateDomicilioDto, UpdateDomicilioDto> {
  constructor(
    @InjectRepository(Domicilio)
    private readonly domicilioRepository: Repository<Domicilio>,
    private readonly clienteService: ClienteService
  ) {
    super(domicilioRepository);
  }

 

  /**
   * Crea un nuevo domicilio asociado a un cliente identificado por su clienteId
   * @param createDomicilioDto DTO con los datos para crear el domicilio
   * @returns DTO del domicilio creado
   */
  async createWithClienteId(createDomicilioDto: CreateDomicilioDto & { clienteId: string }): Promise<SerializerDomicilioDto> {
    try {
      // Verificar que el cliente existe
      const cliente = await this.clienteService.findOne(createDomicilioDto.clienteId);
      if (!cliente) {
        throw new NotFoundException(`No se encontró un cliente con el ID: ${createDomicilioDto.clienteId}`);
      }

      // Crear el domicilio
      const domicilio = this.domicilioRepository.create({
        calle: createDomicilioDto.calle,
        numero: createDomicilioDto.numero,
        codigoPostal: createDomicilioDto.codigoPostal,
        localidad: createDomicilioDto.localidad,
        numeroDpto: createDomicilioDto.numeroDpto,
        pisoDpto: createDomicilioDto.pisoDpto,
        cliente: cliente
      });

      // Guardar el domicilio
      const savedDomicilio = await this.domicilioRepository.save(domicilio);

      // Cargar el domicilio con sus relaciones completas
      const domicilioWithRelations = await this.domicilioRepository.findOne({
        where: { id: savedDomicilio.id },
        relations: ['cliente']
      });

      if (!domicilioWithRelations) {
        throw new NotFoundException(`No se pudo cargar el domicilio recién creado con ID: ${savedDomicilio.id}`);
      }

      
      // Asegurarnos que el cliente esté cargado
      if (!domicilioWithRelations.cliente) {
        domicilioWithRelations.cliente = cliente;
      }
      
      // Retornar el DTO con los datos del domicilio creado
      const result = this.mapToSerializerDto(domicilioWithRelations);
      return result;
    } catch (error) {
      console.error('Error en createWithClienteId:', error);
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Actualiza un domicilio existente
   * @param id ID del domicilio a actualizar
   * @param updateDomicilioDto DTO con los datos para actualizar
   * @returns DTO del domicilio actualizado
   */
  async updateWithClienteId(id: string, updateDomicilioDto: UpdateDomicilioDto & { clienteId: string }): Promise<SerializerDomicilioDto> {
    try {
      // Verificar que el domicilio existe
      const domicilio = await this.domicilioRepository.findOne({
        where: { id, deletedAt: IsNull() },
        relations: ['cliente']
      });
      
      if (!domicilio) {
        throw new NotFoundException(`No se encontró un domicilio con el ID: ${id}`);
      }
      
      // Verificar que el cliente existe
      const cliente = await this.clienteService.findOne(updateDomicilioDto.clienteId);
      if (!cliente) {
        throw new NotFoundException(`No se encontró un cliente con el ID: ${updateDomicilioDto.clienteId}`);
      }
      
      // Verificar que el domicilio pertenece al cliente
      if (domicilio.cliente.id !== cliente.id) {
        throw new BadRequestException('No tiene permisos para actualizar este domicilio');
      }

      // Actualizar los campos del domicilio
      this.domicilioRepository.merge(domicilio, {
        calle: updateDomicilioDto.calle,
        numero: updateDomicilioDto.numero,
        codigoPostal: updateDomicilioDto.codigoPostal,
        localidad: updateDomicilioDto.localidad,
        numeroDpto: updateDomicilioDto.numeroDpto,
        pisoDpto: updateDomicilioDto.pisoDpto
      });

      // Guardar los cambios
      const updatedDomicilio = await this.domicilioRepository.save(domicilio);

      // Retornar el DTO con los datos del domicilio actualizado
      return this.mapToSerializerDto(updatedDomicilio);
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Elimina suavemente un domicilio verificando que pertenezca al cliente
   * @param id ID del domicilio
   * @param clienteId ID del cliente
   */
  async softDelete(id: string, clienteId: string): Promise<void> {
    try {
      // Verificar que el domicilio existe
      const domicilio = await this.domicilioRepository.findOne({
        where: { id, deletedAt: IsNull() },
        relations: ['cliente']
      });
      
      if (!domicilio) {
        throw new NotFoundException(`No se encontró un domicilio con el ID: ${id}`);
      }
      
      // Verificar que el cliente existe
      const cliente = await this.clienteService.findOne(clienteId);
      if (!cliente) {
        throw new NotFoundException(`No se encontró un cliente con el ID: ${clienteId}`);
      }
      
      // Verificar que el domicilio pertenece al cliente
      if (domicilio.cliente.id !== cliente.id) {
        throw new BadRequestException('No tiene permisos para eliminar este domicilio');
      }

      // Aplicar borrado suave
      await this.domicilioRepository.softDelete(id);
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Obtiene todos los domicilios de un cliente por su clienteId
   * @param clienteId ID del cliente
   * @returns Lista de DTOs de domicilios
   */
  async findByClienteId(clienteId: string): Promise<SerializerDomicilioDto[]> {
    try {
      // Verificar que el cliente existe
      const cliente = await this.clienteService.findOne(clienteId);
      if (!cliente) {
        throw new NotFoundException(`No se encontró un cliente con el ID: ${clienteId}`);
      }

      // Obtener domicilios del cliente
      const domicilios = await this.domicilioRepository.find({
        where: { 
          cliente: { id: cliente.id },
          deletedAt: IsNull()
        },
        relations: ['cliente'],
        order: { createdAt: 'DESC' }
      });

      // Transformar a DTOs
      return domicilios.map(domicilio => this.mapToSerializerDto(domicilio));
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Verifica si un domicilio pertenece a un cliente por su ID
   * @param domicilioId ID del domicilio
   * @param clienteId ID del cliente
   * @returns true si el domicilio pertenece al cliente, false en caso contrario
   */
  async belongsToClienteById(domicilioId: string, clienteId: string): Promise<boolean> {
    try {
      const count = await this.domicilioRepository.count({
        where: {
          id: domicilioId,
          cliente: { id: clienteId },
          deletedAt: IsNull()
        }
      });

      return count > 0;
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Obtiene domicilios por múltiples IDs en una sola consulta
   * @param ids Lista de IDs de domicilios
   * @returns Mapa con los domicilios encontrados por ID
   */
  async findByIds(ids: string[]): Promise<Map<string, SerializerDomicilioDto>> {
    try {
      if (!ids.length) {
        return new Map();
      }

      const domicilios = await this.domicilioRepository.find({
        where: { 
          id: In(ids),
          deletedAt: IsNull()
        },
        relations: ['cliente']
      });

      // Crear mapa de resultados
      const result = new Map<string, SerializerDomicilioDto>();
      
      for (const domicilio of domicilios) {
        result.set(domicilio.id, this.mapToSerializerDto(domicilio));
      }

      return result;
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Obtiene un domicilio con formato para mostrar
   * @param id ID del domicilio
   * @returns Dirección formateada
   */
  async getFormattedAddress(id: string): Promise<{ formattedAddress: string }> {
    try {
      const domicilio = await this.domicilioRepository.findOne({
        where: { id, deletedAt: IsNull() }
      });
      
      if (!domicilio) {
        throw new NotFoundException(`No se encontró un domicilio con el ID: ${id}`);
      }
      
      // Formatear dirección
      let formattedAddress = `${domicilio.calle} ${domicilio.numero}`;
      
      if (domicilio.pisoDpto && domicilio.numeroDpto) {
        formattedAddress += `, Piso ${domicilio.pisoDpto}, Dpto ${domicilio.numeroDpto}`;
      } else if (domicilio.pisoDpto) {
        formattedAddress += `, Piso ${domicilio.pisoDpto}`;
      } else if (domicilio.numeroDpto) {
        formattedAddress += `, Dpto ${domicilio.numeroDpto}`;
      }
      
      formattedAddress += `, ${domicilio.localidad} (CP: ${domicilio.codigoPostal})`;
      
      return { formattedAddress };
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Crea un domicilio para un cliente
   * @param createDto DTO con los datos para crear
   * @returns Domicilio creado
   */
  async create(createDto: CreateDomicilioDto): Promise<Domicilio> {
    try {
      // Crear domicilio normal si se proporciona clienteId
      if (createDto.clienteId) {
        // El método del BaseService ya manejará esto
        return super.create(createDto as any);
      } else {
        throw new BadRequestException('Se requiere el ID del cliente');
      }
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Mapea un domicilio a su DTO serializado
   * @param domicilio Entidad Domicilio
   * @returns DTO serializado
   */
  private mapToSerializerDto(domicilio: Domicilio): SerializerDomicilioDto {
    
    // Verificar que cliente exista y tenga datos
    let clienteData;
    if (domicilio.cliente) {
      clienteData = {
        id: domicilio.cliente.id,
        nombre: domicilio.cliente.nombre || 'Cliente'
      };
    } else {
      // Si no hay cliente, establecer valores por defecto
      clienteData = { id: "", nombre: "Cliente" };
    }
    

    // En lugar de usar toDto, creamos manualmente el objeto SerializerDomicilioDto
    const dto = new SerializerDomicilioDto();
    dto.id = domicilio.id;
    dto.calle = domicilio.calle;
    dto.numero = domicilio.numero;
    dto.codigoPostal = domicilio.codigoPostal;
    dto.localidad = domicilio.localidad;
    dto.numeroDpto = domicilio.numeroDpto;
    dto.pisoDpto = domicilio.pisoDpto;
    dto.cliente = clienteData;
    
    // Asegurarnos que createdAt sea un objeto Date
    try {
      dto.createdAt = new Date(domicilio.createdAt);
    } catch (error) {
      // Si hay error al convertir, usar la fecha actual
      dto.createdAt = new Date();
    }
      
    dto.updatedAt = new Date();
    
    return dto;
  }

  /**
   * Crea un nuevo domicilio asociado a un cliente identificado por su Auth0Id
   * @param createDomicilioDto DTO con los datos para crear el domicilio
   * @returns DTO del domicilio creado
   */
  async createWithAuth0Id(createDomicilioDto: CreateDomicilioDto & { auth0Id: string }): Promise<SerializerDomicilioDto> {
    try {
      // Verificar que el cliente existe
      const cliente = await this.clienteService.findByAuth0Id(createDomicilioDto.auth0Id);
      if (!cliente) {
        throw new NotFoundException(`No se encontró un cliente con el Auth0Id: ${createDomicilioDto.auth0Id}`);
      }

      // Crear el domicilio con el clienteId obtenido
      return this.createWithClienteId({
        ...createDomicilioDto,
        clienteId: cliente.id
      });
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Actualiza un domicilio existente usando Auth0Id
   * @param id ID del domicilio a actualizar
   * @param updateDomicilioDto DTO con los datos para actualizar
   * @returns DTO del domicilio actualizado
   */
  async updateWithAuth0Id(id: string, updateDomicilioDto: UpdateDomicilioDto & { auth0Id: string }): Promise<SerializerDomicilioDto> {
    try {
      // Verificar que el cliente existe
      const cliente = await this.clienteService.findByAuth0Id(updateDomicilioDto.auth0Id);
      if (!cliente) {
        throw new NotFoundException(`No se encontró un cliente con el Auth0Id: ${updateDomicilioDto.auth0Id}`);
      }

      // Actualizar el domicilio con el clienteId obtenido
      return this.updateWithClienteId(id, {
        ...updateDomicilioDto,
        clienteId: cliente.id
      });
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Elimina suavemente un domicilio verificando que pertenezca al cliente por Auth0Id
   * @param id ID del domicilio
   * @param auth0Id Auth0ID del cliente
   */
  async softDeleteWithAuth0Id(id: string, auth0Id: string): Promise<void> {
    try {
      // Verificar que el cliente existe
      const cliente = await this.clienteService.findByAuth0Id(auth0Id);
      if (!cliente) {
        throw new NotFoundException(`No se encontró un cliente con el Auth0Id: ${auth0Id}`);
      }

      // Eliminar el domicilio con el clienteId obtenido
      return this.softDelete(id, cliente.id);
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Obtiene todos los domicilios de un cliente por su Auth0Id
   * @param auth0Id Auth0ID del cliente
   * @returns Lista de DTOs de domicilios
   */
  async findByAuth0Id(auth0Id: string): Promise<SerializerDomicilioDto[]> {
    try {
      // Verificar que el cliente existe
      const cliente = await this.clienteService.findByAuth0Id(auth0Id);
      if (!cliente) {
        throw new NotFoundException(`No se encontró un cliente con el Auth0Id: ${auth0Id}`);
      }

      // Obtener domicilios con el clienteId obtenido
      return this.findByClienteId(cliente.id);
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Verifica si un domicilio pertenece a un cliente por su Auth0Id
   * @param domicilioId ID del domicilio
   * @param auth0Id Auth0ID del cliente
   * @returns true si el domicilio pertenece al cliente, false en caso contrario
   */
  async belongsToCliente(domicilioId: string, auth0Id: string): Promise<boolean> {
    try {
      const cliente = await this.clienteService.findByAuth0Id(auth0Id);
      if (!cliente) {
        return false;
      }

      return this.belongsToClienteById(domicilioId, cliente.id);
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }
}