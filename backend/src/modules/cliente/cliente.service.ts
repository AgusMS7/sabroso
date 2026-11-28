import {
  Injectable,
  BadRequestException,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull } from 'typeorm';
import { Cliente } from '../../domain/entities/cliente.entity';
import {
  CreateClienteDto,
  UpdateClienteDto,
} from '../../domain/dtos/cliente/cliente.dto';
import { SerializerClienteDto } from '../../domain/dtos/cliente/cliente-serializer.dto';
import { BaseService } from 'src/common/bases/base.service';
import { ErrorManager } from 'src/common/exception/error.manager';
import { User } from 'src/domain/entities/user.entity';
import { Domicilio } from 'src/domain/entities/domicilio.entity';
import { ArticuloManufacturado } from 'src/domain/entities/articulo-manufacturado.entity';

@Injectable()
export class ClienteService extends BaseService<
  Cliente,
  CreateClienteDto,
  UpdateClienteDto
> {
  private readonly logger = new Logger(ClienteService.name);

  constructor(
    @InjectRepository(Cliente)
    private readonly clienteRepository: Repository<Cliente>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Domicilio)
    private readonly domicilioRepository: Repository<Domicilio>,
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
        relations: ['usuario', 'pedidos', 'productosFavoritos'],
      });
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Busca un cliente por su Auth0Id y si no existe, lo crea automáticamente
   * @param auth0Id ID de Auth0
   * @returns Cliente existente o recién creado
   */
  async findOrCreateByAuth0Id(auth0Id: string): Promise<Cliente> {
    try {
      this.logger.debug(`Buscando cliente con Auth0Id: ${auth0Id}`);

      // Primero intentar encontrar el cliente existente
      const cliente = await this.findByAuth0Id(auth0Id);

      if (cliente) {
        this.logger.debug(`Cliente encontrado con ID: ${cliente.id}`);
        return cliente;
      }

      this.logger.debug(
        `Cliente no encontrado, buscando usuario con Auth0Id: ${auth0Id}`,
      );

      // Si no existe cliente, buscar el usuario
      const user = await this.userRepository.findOne({
        where: { auth0Id },
      });

      if (!user) {
        throw new NotFoundException(
          `No se encontró un usuario con el Auth0Id: ${auth0Id}. ` +
            `El usuario debe estar registrado antes de crear un cliente.`,
        );
      }

      this.logger.debug(
        `Usuario encontrado: ${user.username}, creando cliente automáticamente`,
      );

      // Verificar si ya existe un cliente con este usuario (por si acaso)
      const existingCliente = await this.clienteRepository.findOne({
        where: { usuario: { id: user.id } },
      });

      if (existingCliente) {
        this.logger.debug(
          `Cliente ya existe para el usuario: ${existingCliente.id}`,
        );
        return existingCliente;
      }

      // Crear nuevo cliente asociado al usuario
      const nuevoCliente = this.clienteRepository.create({
        nombre: user.username, // Usar username como nombre inicial
        usuario: user,
      });

      const clienteGuardado = await this.clienteRepository.save(nuevoCliente);

      // Cargar con relaciones completas
      const clienteCompleto = await this.clienteRepository.findOne({
        where: { id: clienteGuardado.id },
        relations: ['usuario', 'pedidos', 'productosFavoritos'],
      });

      if (!clienteCompleto) {
        throw new NotFoundException(
          `No se pudo cargar el cliente recién creado con ID: ${clienteGuardado.id}`,
        );
      }

      this.logger.log(
        `✅ Cliente creado automáticamente para Auth0Id: ${auth0Id}, Cliente ID: ${clienteCompleto.id}`,
      );

      return clienteCompleto;
    } catch (error) {
      this.logger.error(
        `Error en findOrCreateByAuth0Id: ${(error as Error).message}`,
      );
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Busca y retorna un cliente en formato DTO por su Auth0Id
   * @param auth0Id ID de Auth0
   * @returns DTO del cliente o null si no existe
   */
  async findDtoByAuth0Id(
    auth0Id: string,
  ): Promise<SerializerClienteDto | null> {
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
  async findByUsuarioId(
    usuarioId: string,
  ): Promise<SerializerClienteDto | null> {
    try {
      const cliente = await this.clienteRepository.findOne({
        where: { usuario: { id: usuarioId } },
        relations: ['usuario', 'pedidos', 'productosFavoritos'],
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
   * Verifica si ya existe un cliente con el email proporcionado
   * @param email Email a verificar
   * @param excludeId ID opcional a excluir de la verificación (para actualizaciones)
   * @returns true si existe, false si no
   */
  async existsByEmail(email: string, excludeId?: string): Promise<boolean> {
    const query = this.clienteRepository
      .createQueryBuilder('cliente')
      .where('LOWER(cliente.email) = LOWER(:email)', { email })
      .andWhere('cliente.deletedAt IS NULL');

    if (excludeId) {
      query.andWhere('cliente.id != :id', { id: excludeId });
    }

    const count = await query.getCount();
    return count > 0;
  }

  /**
   * Crea un cliente asociado a un usuario
   * @param dto Datos del cliente
   * @returns Cliente creado
   */
  async createWithUser(dto: CreateClienteDto): Promise<SerializerClienteDto> {
    try {
      this.logger.debug(`Creando cliente con datos: ${JSON.stringify(dto)}`);

      // Verificar email único si se proporciona
      if (dto.email) {
        const emailExists = await this.existsByEmail(dto.email);
        if (emailExists) {
          throw new BadRequestException(
            `Ya existe un cliente con el email: ${dto.email}`,
          );
        }
      }

      // Verificar si se proporcionó un ID de usuario
      if (dto.usuarioId) {
        this.logger.log(`Buscando usuario con ID: ${dto.usuarioId}`);

        const user = await this.userRepository.findOne({
          where: { id: dto.usuarioId },
        });

        if (!user) {
          throw new BadRequestException(
            `Usuario con ID ${dto.usuarioId} no encontrado`,
          );
        }

        this.logger.log(`Usuario encontrado: ${user.username}`);

        // Verificar si ya existe un cliente con este usuario
        const existingCliente = await this.clienteRepository.findOne({
          where: { usuario: { id: dto.usuarioId } },
        });

        if (existingCliente) {
          throw new BadRequestException(
            `Ya existe un cliente asociado al usuario con ID ${dto.usuarioId}`,
          );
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
          relations: ['usuario', 'pedidos', 'productosFavoritos'],
        });

        if (!clienteConRelaciones) {
          throw new NotFoundException(
            `No se pudo cargar el cliente recién creado con ID: ${savedCliente.id}`,
          );
        }

        return this.mapToDto(clienteConRelaciones);
      }

      // Si no se proporcionó usuario, crear solo el cliente
      this.logger.log('Creando cliente sin usuario asociado');
      return this.mapToDto(await super.create(dto));
    } catch (error) {
      this.logger.error(`Error al crear cliente: ${(error as Error).message}`);
      if (error instanceof BadRequestException) {
        throw error instanceof Error ? error : new Error(String(error));
      }
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Asigna un domicilio como principal para un cliente
   * @param clienteId ID del cliente
   * @param domicilioId ID del domicilio a asignar como principal
   * @returns Cliente actualizado
   */
  async asignarDomicilio(
    clienteId: string,
    domicilioId: string,
  ): Promise<SerializerClienteDto> {
    try {
      // Verificar que el cliente existe
      const cliente = await this.clienteRepository.findOne({
        where: { id: clienteId, deletedAt: IsNull() },
      });

      if (!cliente) {
        throw new NotFoundException(
          `Cliente con ID ${clienteId} no encontrado`,
        );
      }

      // Verificar que el domicilio existe y pertenece al cliente
      const domicilio = await this.domicilioRepository.findOne({
        where: {
          id: domicilioId,
          cliente: { id: clienteId },
          deletedAt: IsNull(),
        },
      });

      if (!domicilio) {
        throw new BadRequestException(
          `Domicilio con ID ${domicilioId} no encontrado o no pertenece al cliente`,
        );
      }

      // Devolver el cliente actualizado
      return this.mapToDto(cliente);
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Sobrescribe el método update para agregar validación de email único
   * @param id ID del cliente a actualizar
   * @param dto DTO de actualización
   * @returns Cliente actualizado
   */
  async updateWithValidation(
    id: string,
    dto: UpdateClienteDto,
  ): Promise<SerializerClienteDto> {
    try {
      // Si viene email, verificar que sea único
      if (dto.email) {
        const exists = await this.existsByEmail(dto.email, id);
        if (exists) {
          throw new BadRequestException(
            `Ya existe otro cliente con el email: ${dto.email}`,
          );
        }
      }

      const entity = await super.update(id, dto);
      return this.mapToDto(entity);
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error instanceof Error ? error : new Error(String(error));
      }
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
        relations: ['pedidos', 'pedidos.detallesPedido'],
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
  public mapToDto(entity: Cliente): SerializerClienteDto {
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
    dto.productosFavoritosIds =
      entity.productosFavoritos?.map((p) => p.id) || [];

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
        relations: ['usuario', 'pedidos', 'productosFavoritos'],
      });

      return Promise.all(clientes.map((cliente) => this.mapToDto(cliente)));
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
        relations: ['usuario', 'pedidos', 'productosFavoritos'],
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
  async toggleProductoFavorito(
    clienteId: string,
    productoId: string,
    agregar: boolean,
  ): Promise<SerializerClienteDto> {
    try {
      const cliente = await this.clienteRepository.findOne({
        where: { id: clienteId },
        relations: ['productosFavoritos'],
      });

      if (!cliente) {
        throw new NotFoundException(
          `Cliente con ID ${clienteId} no encontrado`,
        );
      }

      if (agregar) {
        // Verificar si ya existe
        const yaExiste = cliente.productosFavoritos?.some(
          (p) => p.id === productoId,
        );

        if (!yaExiste) {
          if (!cliente.productosFavoritos) {
            cliente.productosFavoritos = [];
          }

          cliente.productosFavoritos.push({
            id: productoId,
          } as ArticuloManufacturado);
        }
      } else {
        // Quitar de favoritos
        if (cliente.productosFavoritos) {
          cliente.productosFavoritos = cliente.productosFavoritos.filter(
            (p) => p.id !== productoId,
          );
        }
      }

      const savedCliente = await this.clienteRepository.save(cliente);
      return this.mapToDto(savedCliente);
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }
}
