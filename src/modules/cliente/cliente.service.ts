import { Injectable, BadRequestException, NotFoundException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull } from 'typeorm';
import { Cliente } from '../../domain/entities/cliente.entity';
import { CreateClienteDto, UpdateClienteDto } from '../../domain/dtos/cliente/cliente.dto';
import { SerializerClienteDto } from '../../domain/dtos/cliente/cliente-serializer.dto';
import { BaseService } from 'src/common/bases/base.service';
import { ErrorManager } from 'src/common/exception/error.manager';
import { toDto } from 'src/common/util/transform-dto.util';
import { User } from 'src/domain/entities/user.entity';
import { Domicilio } from 'src/domain/entities/domicilio.entity';

@Injectable()
export class ClienteService extends BaseService<Cliente, CreateClienteDto, UpdateClienteDto> {
  private readonly logger = new Logger(ClienteService.name);
  
  constructor(
    @InjectRepository(Cliente)
    private readonly clienteRepository: Repository<Cliente>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Domicilio)
    private readonly domicilioRepository: Repository<Domicilio>
  ) {
    super(clienteRepository);
  }

  /**
   * Busca un cliente por su Auth0Id
   * @param auth0Id ID de Auth0
   * @returns Cliente o null si no existe
   */
  async findByAuth0Id(auth0Id: string): Promise<Cliente | null> {
    try {
      return await this.clienteRepository.findOne({
        where: { usuario: { auth0Id } },
        relations: ['usuario', 'pedidos', 'productosFavoritos']
      });
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Busca y retorna un cliente en formato DTO por su Auth0Id
   * @param auth0Id ID de Auth0
   * @returns DTO del cliente o null si no existe
   */
  async findDtoByAuth0Id(auth0Id: string): Promise<SerializerClienteDto | null> {
    try {
      const cliente = await this.findByAuth0Id(auth0Id);
      
      if (!cliente) {
        return null;
      }
      
      return this.mapToDto(cliente);
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Busca un cliente por ID de usuario
   * @param usuarioId ID del usuario
   * @returns Cliente en formato DTO
   */
  async findByUsuarioId(usuarioId: string): Promise<SerializerClienteDto | null> {
    try {
      const cliente = await this.clienteRepository.findOne({
        where: { usuario: { id: usuarioId } },
        relations: ['usuario', 'pedidos', 'productosFavoritos']
      });
      
      if (!cliente) {
        return null;
      }
      
      return this.mapToDto(cliente);
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Crea un cliente asociado a un usuario
   * @param dto Datos del cliente
   * @returns Cliente creado
   */
  async createWithUser(dto: CreateClienteDto): Promise<SerializerClienteDto> {
    try {
      this.logger.debug(`Creando cliente con datos: ${JSON.stringify(dto)}`);
      
      // Verificar si se proporcionó un ID de usuario
      if (dto.usuarioId) {
        this.logger.log(`Buscando usuario con ID: ${dto.usuarioId}`);
        
        const user = await this.userRepository.findOne({
          where: { id: dto.usuarioId }
        });
        
        if (!user) {
          throw new BadRequestException(`Usuario con ID ${dto.usuarioId} no encontrado`);
        }
        
        this.logger.log(`Usuario encontrado: ${user.username}`);
        
        // Verificar si ya existe un cliente con este usuario
        const existingCliente = await this.clienteRepository.findOne({
          where: { usuario: { id: dto.usuarioId } }
        });
        
        if (existingCliente) {
          throw new BadRequestException(`Ya existe un cliente asociado al usuario con ID ${dto.usuarioId}`);
        }
        
        // Crear el objeto cliente con la relación al usuario
        const clienteData = { ...dto };
        delete clienteData.usuarioId; // Eliminamos el usuarioId del DTO para evitar conflictos
        
        const cliente = this.clienteRepository.create(clienteData);
        
        // Asignar explícitamente el usuario al cliente
        cliente.usuario = user;
        
        this.logger.log(`Guardando cliente con usuario ID: ${user.id}`);
        const savedCliente = await this.clienteRepository.save(cliente);
        
        // Cargar relaciones para el DTO
        const clienteConRelaciones = await this.clienteRepository.findOne({
          where: { id: savedCliente.id },
          relations: ['usuario', 'pedidos', 'productosFavoritos']
        });
        
        if (!clienteConRelaciones) {
          throw new NotFoundException(`No se pudo cargar el cliente recién creado con ID: ${savedCliente.id}`);
        }
        
        return this.mapToDto(clienteConRelaciones);
      }
      
      // Si no se proporcionó usuario, crear solo el cliente
      this.logger.log('Creando cliente sin usuario asociado');
      return this.mapToDto(await super.create(dto));
    } catch (error) {
      this.logger.error(`Error al crear cliente: ${error.message}`);
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Asigna un domicilio como principal para un cliente
   * @param clienteId ID del cliente
   * @param domicilioId ID del domicilio a asignar como principal
   * @returns Cliente actualizado
   */
  async asignarDomicilio(clienteId: string, domicilioId: string): Promise<SerializerClienteDto> {
    try {
      // Verificar que el cliente existe
      const cliente = await this.clienteRepository.findOne({
        where: { id: clienteId, deletedAt: IsNull() }
      });
      
      if (!cliente) {
        throw new NotFoundException(`Cliente con ID ${clienteId} no encontrado`);
      }
      
      // Verificar que el domicilio existe y pertenece al cliente
      const domicilio = await this.domicilioRepository.findOne({
        where: { id: domicilioId, cliente: { id: clienteId }, deletedAt: IsNull() }
      });
      
      if (!domicilio) {
        throw new BadRequestException(`Domicilio con ID ${domicilioId} no encontrado o no pertenece al cliente`);
      }
      
      // Devolver el cliente actualizado
      return this.mapToDto(cliente);
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Obtiene el historial de pedidos de un cliente
   * @param id ID del cliente
   * @returns Lista de pedidos
   */
  async getPedidosHistorial(id: string) {
    try {
      const cliente = await this.clienteRepository.findOne({
        where: { id },
        relations: ['pedidos', 'pedidos.detallePedidos']
      });
      
      if (!cliente) {
        throw new NotFoundException(`Cliente con ID ${id} no encontrado`);
      }
      
      return cliente.pedidos;
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Mapea una entidad Cliente a su DTO
   * @param entity Entidad cliente
   * @returns DTO del cliente
   */
  public async mapToDto(entity: Cliente): Promise<SerializerClienteDto> {
    const dto = new SerializerClienteDto();
    
    // Solo incluir los campos requeridos
    dto.id = entity.id;
    //domicilioId
    dto.nombre = entity.nombre || undefined;
    dto.apellido = entity.apellido || undefined;
    dto.telefono = entity.telefono || undefined;
    dto.fechaNacimiento = entity.fechaNacimiento || undefined;
    dto.usuarioId = entity.usuario?.id || undefined;
    // Productos favoritos
    dto.productosFavoritosIds = entity.productosFavoritos?.map(p => p.id) || [];
    
    return dto;
  }

  /**
   * Obtiene todos los clientes activos
   * @returns Lista de clientes
   */
  async findAllActive(): Promise<SerializerClienteDto[]> {
    try {
      const clientes = await this.clienteRepository.find({
        where: { deletedAt: IsNull() },
        relations: ['usuario', 'pedidos', 'productosFavoritos']
      });
      
      return Promise.all(clientes.map(cliente => this.mapToDto(cliente)));
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Busca un cliente con sus relaciones
   * @param id ID del cliente
   * @returns Cliente encontrado
   */
  async findOneWithRelations(id: string): Promise<SerializerClienteDto> {
    try {
      const cliente = await this.clienteRepository.findOne({
        where: { id },
        relations: ['usuario', 'pedidos', 'productosFavoritos']
      });
      
      if (!cliente) {
        throw new NotFoundException(`Cliente con ID ${id} no encontrado`);
      }
      
      return this.mapToDto(cliente);
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Agrega o quita un producto de favoritos
   * @param clienteId ID del cliente
   * @param productoId ID del producto
   * @param agregar true para agregar, false para quitar
   */
  async toggleProductoFavorito(clienteId: string, productoId: string, agregar: boolean): Promise<SerializerClienteDto> {
    try {
      const cliente = await this.clienteRepository.findOne({
        where: { id: clienteId },
        relations: ['productosFavoritos']
      });
      
      if (!cliente) {
        throw new NotFoundException(`Cliente con ID ${clienteId} no encontrado`);
      }
      
      if (agregar) {
        // Verificar si ya existe
        const yaExiste = cliente.productosFavoritos?.some(p => p.id === productoId);
        
        if (!yaExiste) {
          if (!cliente.productosFavoritos) {
            cliente.productosFavoritos = [];
          }
          
          cliente.productosFavoritos.push({ id: productoId } as any);
        }
      } else {
        // Quitar de favoritos
        if (cliente.productosFavoritos) {
          cliente.productosFavoritos = cliente.productosFavoritos.filter(p => p.id !== productoId);
        }
      }
      
      const savedCliente = await this.clienteRepository.save(cliente);
      return this.mapToDto(savedCliente);
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }
}