import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull, In } from 'typeorm';
import {
  Delivery,
  EstadoDelivery,
} from '../../domain/entities/delivery.entity';
import { Role } from '../../domain/enums/role.enum';
import { User } from '../../domain/entities/user.entity';
import { Pedido } from '../../domain/entities/pedido.entity';
import { EstadoPedido } from '../../domain/enums/estado-pedido.enum';
import { TipoEnvio } from '../../domain/enums/tipo-envio.enum';
import {
  CreateDeliveryDto,
  UpdateDeliveryDto,
  DeliveryResponseDto,
  AsignarPedidoDeliveryDto,
} from '../../domain/dtos/delivery';

@Injectable()
export class DeliveryService {
  constructor(
    @InjectRepository(Delivery)
    private readonly deliveryRepository: Repository<Delivery>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Pedido)
    private readonly pedidoRepository: Repository<Pedido>,
  ) {}

  async create(
    createDeliveryDto: CreateDeliveryDto,
  ): Promise<DeliveryResponseDto> {
    // Verificar que el usuario existe
    const usuario = await this.userRepository.findOne({
      where: { id: createDeliveryDto.idUsuario },
    });

    if (!usuario) {
      throw new NotFoundException('Usuario no encontrado');
    }

    // Verificar que no existe otro delivery con el mismo DNI o email
    const existingDelivery = await this.deliveryRepository.findOne({
      where: [
        { dni: createDeliveryDto.dni },
        { email: createDeliveryDto.email },
      ],
    });

    if (existingDelivery) {
      throw new ConflictException('Ya existe un delivery con este DNI o email');
    }

    const delivery = this.deliveryRepository.create({
      ...createDeliveryDto,
      usuario,
      fechaInicio: new Date(createDeliveryDto.fechaInicio),
      estado: EstadoDelivery.DISPONIBLE,
    });

    const savedDelivery = await this.deliveryRepository.save(delivery);
    return this.mapToResponseDto(savedDelivery);
  }

  async findAll(): Promise<DeliveryResponseDto[]> {
    const deliveries = await this.deliveryRepository.find({
      relations: ['usuario'],
      where: { deletedAt: IsNull() },
    });

    return deliveries.map((delivery) => this.mapToResponseDto(delivery));
  }

  async findOne(id: string): Promise<DeliveryResponseDto> {
    const delivery = await this.deliveryRepository.findOne({
      where: { id, deletedAt: IsNull() },
      relations: ['usuario'],
    });

    if (!delivery) {
      throw new NotFoundException('Delivery no encontrado');
    }

    return this.mapToResponseDto(delivery);
  }

  async findByUsuarioId(usuarioId: string): Promise<DeliveryResponseDto> {
    const delivery = await this.deliveryRepository.findOne({
      where: { usuario: { id: usuarioId }, deletedAt: IsNull() },
      relations: ['usuario'],
    });

    if (!delivery) {
      throw new NotFoundException('Delivery no encontrado para este usuario');
    }

    return this.mapToResponseDto(delivery);
  }

  async verificarOCrearDelivery(auth0Id: string): Promise<DeliveryResponseDto> {
    console.log(
      `🔍 [DeliveryService] Verificando/Creando delivery para auth0Id: ${auth0Id}`,
    );

    // Primero verificar que el usuario existe
    const usuario = await this.userRepository.findOne({
      where: { auth0Id, deletedAt: IsNull() },
    });

    if (!usuario) {
      console.log(
        `❌ [DeliveryService] Usuario no encontrado para auth0Id: ${auth0Id}`,
      );
      throw new NotFoundException(
        `Usuario no encontrado para auth0Id: ${auth0Id}`,
      );
    }

    console.log(
      `✅ [DeliveryService] Usuario encontrado: ${usuario.id} - ${usuario.username} - Role: ${usuario.role}`,
    );

    // Validar rol
    if (usuario.role !== Role.DELIVERY) {
      throw new BadRequestException('El usuario no posee rol DELIVERY');
    }

    // Buscar si ya existe un delivery para este usuario
    const delivery = await this.deliveryRepository.findOne({
      where: { usuario: { auth0Id }, deletedAt: IsNull() },
      relations: ['usuario'],
    });

    if (delivery) {
      console.log(
        `✅ [DeliveryService] Delivery ya existe: ${delivery.id} - ${delivery.nombre} ${delivery.apellido}`,
      );
      return this.mapToResponseDto(delivery);
    }

    // Si no existe, crear uno automáticamente
    console.log(
      `🔧 [DeliveryService] Creando delivery automáticamente para usuario: ${usuario.username}`,
    );

    try {
      const pseudoDni = `DLV-${usuario.id.substring(0, 8)}`;
      const emailGenerado = `delivery+${usuario.id.substring(0, 8)}@sabroso.local`;
      const nuevoDelivery = this.deliveryRepository.create({
        nombre: usuario.username || 'Delivery',
        apellido: 'Auto',
        telefono: '0000000000',
        dni: pseudoDni,
        email: emailGenerado,
        vehiculo: 'Vehículo pendiente',
        patente: 'PENDIENTE',
        fechaInicio: new Date().toISOString().split('T')[0], // Fecha actual
        estado: EstadoDelivery.DISPONIBLE,
        usuario,
      });

      const deliveryGuardado =
        await this.deliveryRepository.save(nuevoDelivery);
      console.log(
        `✅ [DeliveryService] Delivery creado exitosamente: ${deliveryGuardado.id} - ${deliveryGuardado.nombre} ${deliveryGuardado.apellido}`,
      );

      // Recargar con relaciones para devolver el DTO completo
      const deliveryCompleto = await this.deliveryRepository.findOne({
        where: { id: deliveryGuardado.id },
        relations: ['usuario'],
      });

      return this.mapToResponseDto(deliveryCompleto!);
    } catch (error) {
      console.log(
        `❌ [DeliveryService] Error al crear delivery: ${(error as Error).message}`,
      );
      throw new BadRequestException(
        `Error al crear delivery automáticamente: ${(error as Error).message}`,
      );
    }
  }

  async findByAuth0Id(auth0Id: string): Promise<DeliveryResponseDto> {
    console.log(
      `🔍 [DeliveryService] Buscando delivery para auth0Id: ${auth0Id}`,
    );

    // Primero verificar que el usuario existe
    const usuario = await this.userRepository.findOne({
      where: { auth0Id, deletedAt: IsNull() },
    });

    if (!usuario) {
      console.log(
        `❌ [DeliveryService] Usuario no encontrado para auth0Id: ${auth0Id}`,
      );
      throw new NotFoundException(
        `Usuario no encontrado para auth0Id: ${auth0Id}`,
      );
    }

    console.log(
      `✅ [DeliveryService] Usuario encontrado: ${usuario.id} - ${usuario.username} - Role: ${usuario.role}`,
    );

    if (usuario.role !== Role.DELIVERY) {
      throw new BadRequestException('El usuario no posee rol DELIVERY');
    }

    const delivery = await this.deliveryRepository.findOne({
      where: { usuario: { auth0Id }, deletedAt: IsNull() },
      relations: ['usuario'],
    });

    if (!delivery) {
      console.log(
        `⚠️ [DeliveryService] No se encontró delivery para auth0Id: ${auth0Id} (usuario: ${usuario.username})`,
      );
      console.log(
        `🔧 [DeliveryService] Intentando crear delivery automáticamente...`,
      );

      try {
        // Intentar crear el delivery automáticamente
        const deliveryResponse = await this.verificarOCrearDelivery(auth0Id);
        console.log(
          `✅ [DeliveryService] Delivery creado automáticamente en findByAuth0Id: ${deliveryResponse.id}`,
        );
        return deliveryResponse;
      } catch (createError) {
        console.log(
          `❌ [DeliveryService] Error al crear delivery automáticamente: ${(createError as Error).message}`,
        );

        // Listar todos los deliveries para debugging
        const allDeliveries = await this.deliveryRepository.find({
          relations: ['usuario'],
          where: { deletedAt: IsNull() },
        });

        console.log(`📋 [DeliveryService] Deliveries existentes:`);
        allDeliveries.forEach((d) => {
          console.log(
            `   - ${d.id}: ${d.nombre} ${d.apellido} - Usuario: ${d.usuario?.username} (${d.usuario?.auth0Id})`,
          );
        });

        throw new NotFoundException(
          `Delivery no encontrado y no se pudo crear automáticamente. Usuario: ${usuario.username}, Auth0Id: ${auth0Id}. Error: ${(createError as Error).message}`,
        );
      }
    }

    console.log(
      `✅ [DeliveryService] Delivery encontrado: ${delivery.id} - ${delivery.nombre} ${delivery.apellido} - Estado: ${delivery.estado}`,
    );
    return this.mapToResponseDto(delivery);
  }

  async findDisponibles(): Promise<DeliveryResponseDto[]> {
    const deliveriesDisponibles = await this.deliveryRepository.find({
      where: {
        estado: EstadoDelivery.DISPONIBLE,
        pedidoActualId: IsNull(),
        deletedAt: IsNull(),
      },
      relations: ['usuario'],
    });

    return deliveriesDisponibles.map((delivery) =>
      this.mapToResponseDto(delivery),
    );
  }

  async update(
    id: string,
    updateDeliveryDto: UpdateDeliveryDto,
  ): Promise<DeliveryResponseDto> {
    const delivery = await this.deliveryRepository.findOne({
      where: { id, deletedAt: IsNull() },
      relations: ['usuario'],
    });

    if (!delivery) {
      throw new NotFoundException('Delivery no encontrado');
    }

    // Si se está actualizando el usuario
    if (updateDeliveryDto.idUsuario) {
      const usuario = await this.userRepository.findOne({
        where: { id: updateDeliveryDto.idUsuario },
      });

      if (!usuario) {
        throw new NotFoundException('Usuario no encontrado');
      }

      delivery.usuario = usuario;
    }

    // Actualizar fecha de inicio si viene en el DTO
    if (updateDeliveryDto.fechaInicio) {
      delivery.fechaInicio = new Date(updateDeliveryDto.fechaInicio);
    }

    // Actualizar otros campos
    Object.assign(delivery, updateDeliveryDto);

    const updatedDelivery = await this.deliveryRepository.save(delivery);
    return this.mapToResponseDto(updatedDelivery);
  }

  async remove(id: string): Promise<void> {
    const delivery = await this.deliveryRepository.findOne({
      where: { id, deletedAt: IsNull() },
    });

    if (!delivery) {
      throw new NotFoundException('Delivery no encontrado');
    }

    // Verificar que no tenga pedidos asignados
    if (delivery.pedidoActualId) {
      throw new BadRequestException(
        'No se puede eliminar un delivery con pedidos asignados',
      );
    }

    delivery.deletedAt = new Date().toISOString();
    await this.deliveryRepository.save(delivery);
  }

  async asignarPedido(
    asignarPedidoDto: AsignarPedidoDeliveryDto,
  ): Promise<DeliveryResponseDto> {
    const { deliveryId, pedidoId } = asignarPedidoDto;

    // Verificar que el delivery existe y está disponible
    const delivery = await this.deliveryRepository.findOne({
      where: { id: deliveryId, deletedAt: IsNull() },
      relations: ['usuario'],
    });

    if (!delivery) {
      throw new NotFoundException('Delivery no encontrado');
    }

    if (delivery.estado !== EstadoDelivery.DISPONIBLE) {
      throw new BadRequestException('El delivery no está disponible');
    }

    if (delivery.pedidoActualId) {
      throw new BadRequestException('El delivery ya tiene un pedido asignado');
    }

    // Verificar que el pedido existe y está en estado PENDIENTE_ENTREGA
    const pedido = await this.pedidoRepository.findOne({
      where: { id: pedidoId, deletedAt: IsNull() },
    });

    if (!pedido) {
      throw new NotFoundException('Pedido no encontrado');
    }

    if (pedido.estado !== EstadoPedido.PENDIENTE_ENTREGA) {
      throw new BadRequestException(
        'El pedido debe estar en estado PENDIENTE_ENTREGA',
      );
    }

    if (pedido.tipoEnvio !== TipoEnvio.DELIVERY) {
      throw new BadRequestException('El pedido debe ser de tipo DELIVERY');
    }

    // Asignar pedido al delivery
    delivery.pedidoActualId = pedidoId;
    delivery.estado = EstadoDelivery.OCUPADO;

    // Asignar delivery al pedido y cambiar estado a EN_CAMINO
    pedido.delivery = delivery;
    pedido.estado = EstadoPedido.EN_CAMINO;

    await this.deliveryRepository.save(delivery);
    await this.pedidoRepository.save(pedido);

    return this.mapToResponseDto(delivery);
  }

  async completarEntrega(
    pedidoId: string,
    deliveryAuth0Id: string,
  ): Promise<void> {
    // Buscar el delivery por auth0Id
    const delivery = await this.deliveryRepository.findOne({
      where: { usuario: { auth0Id: deliveryAuth0Id }, deletedAt: IsNull() },
      relations: ['usuario'],
    });

    if (!delivery) {
      throw new NotFoundException('Delivery no encontrado');
    }

    // Verificar que el pedido pertenece a este delivery
    const pedido = await this.pedidoRepository.findOne({
      where: {
        id: pedidoId,
        delivery: { id: delivery.id },
        deletedAt: IsNull(),
      },
      relations: ['delivery'],
    });

    if (!pedido) {
      throw new NotFoundException(
        'Pedido no encontrado o no asignado a este delivery',
      );
    }

    if (pedido.estado !== EstadoPedido.EN_CAMINO) {
      throw new BadRequestException('El pedido debe estar en estado EN_CAMINO');
    }

    // Completar la entrega
    pedido.estado = EstadoPedido.COMPLETADO;
    delivery.pedidoActualId = null;
    delivery.estado = EstadoDelivery.DISPONIBLE;

    await this.pedidoRepository.save(pedido);
    await this.deliveryRepository.save(delivery);
  }

  async getPedidosAsignados(deliveryAuth0Id: string): Promise<any[]> {
    console.log(
      `🔍 [DeliveryService] Buscando pedidos asignados para delivery auth0Id: ${deliveryAuth0Id}`,
    );

    // Buscar el delivery por auth0Id
    let delivery = await this.deliveryRepository.findOne({
      where: { usuario: { auth0Id: deliveryAuth0Id }, deletedAt: IsNull() },
      relations: ['usuario'],
    });

    if (!delivery) {
      console.log(
        `⚠️ [DeliveryService] No se encontró delivery para auth0Id: ${deliveryAuth0Id}`,
      );
      console.log(
        `🔧 [DeliveryService] Intentando crear delivery automáticamente...`,
      );

      try {
        // Intentar crear el delivery automáticamente antes de buscar pedidos
        await this.verificarOCrearDelivery(deliveryAuth0Id);

        // Reintentar la búsqueda después de crear el delivery
        delivery = await this.deliveryRepository.findOne({
          where: { usuario: { auth0Id: deliveryAuth0Id }, deletedAt: IsNull() },
          relations: ['usuario'],
        });

        if (!delivery) {
          throw new NotFoundException(
            'No se pudo encontrar el delivery incluso después de crearlo',
          );
        }

        console.log(
          `✅ [DeliveryService] Delivery creado automáticamente en getPedidosAsignados: ${delivery.id}`,
        );
      } catch (createError) {
        console.log(
          `❌ [DeliveryService] Error al crear delivery automáticamente: ${(createError as Error).message}`,
        );
        throw new NotFoundException(
          `Delivery no encontrado y no se pudo crear automáticamente. Error: ${(createError as Error).message}`,
        );
      }
    }

    console.log(
      `✅ [DeliveryService] Delivery encontrado: ${delivery.id} - ${delivery.nombre} ${delivery.apellido} - Estado: ${delivery.estado} - Pedido actual: ${delivery.pedidoActualId || 'Ninguno'}`,
    );

    // Buscar pedidos asignados a este delivery (incluye pendientes de entrega y en camino)
    // 1) Si el delivery tiene pedidoActualId, priorizarlo aunque no exista relación en el pedido
    let pedidos = [] as Pedido[];
    const estadosVisibles = In([
      EstadoPedido.PENDIENTE_ENTREGA,
      EstadoPedido.EN_CAMINO,
    ]);

    if (delivery.pedidoActualId) {
      console.log(
        `🔍 [DeliveryService] Buscando pedido directo por pedidoActualId: ${delivery.pedidoActualId}`,
      );
      const pedidoDirecto = await this.pedidoRepository.findOne({
        where: {
          id: delivery.pedidoActualId,
          estado: estadosVisibles,
          deletedAt: IsNull(),
        },
        relations: [
          'cliente',
          'domicilioEntrega',
          'detallesPedido',
          'detallesPedido.articuloManufacturado',
          'factura',
        ],
      });
      if (pedidoDirecto) {
        console.log(
          `✅ [DeliveryService] Pedido directo encontrado: ${pedidoDirecto.id} - Estado: ${pedidoDirecto.estado}`,
        );
        pedidos = [pedidoDirecto];
      } else {
        console.log(
          `❌ [DeliveryService] Pedido directo no encontrado o no cumple criterios: ${delivery.pedidoActualId}`,
        );
      }
    }

    // 2) Respaldo: buscar por relación delivery si no se encontró por pedidoActualId
    if (pedidos.length === 0) {
      console.log(
        `🔍 [DeliveryService] Buscando pedidos por relación delivery ID: ${delivery.id}`,
      );
      pedidos = await this.pedidoRepository.find({
        where: {
          delivery: { id: delivery.id },
          estado: estadosVisibles,
          deletedAt: IsNull(),
        },
        relations: [
          'cliente',
          'domicilioEntrega',
          'detallesPedido',
          'detallesPedido.articuloManufacturado',
          'factura',
        ],
      });
      console.log(
        `📋 [DeliveryService] Pedidos encontrados por relación: ${pedidos.length}`,
      );
      pedidos.forEach((p) =>
        console.log(`   - Pedido ${p.id}: Estado ${p.estado}`),
      );
    }

    console.log(
      `📊 [DeliveryService] Total pedidos encontrados: ${pedidos.length}`,
    );

    return pedidos.map((pedido) => ({
      id: pedido.id,
      fechaPedido: pedido.fechaPedido,
      horaEstimadaFinalizacion: pedido.horaEstimadaFinalizacion,
      total: pedido.total,
      estado: pedido.estado,
      tipoEnvio: pedido.tipoEnvio,
      formaPago: pedido.formaPago,
      cliente: {
        id: pedido.cliente.id,
        nombre: pedido.cliente.nombre,
        apellido: pedido.cliente.apellido,
        telefono: pedido.cliente.telefono,
        email: pedido.cliente.email,
      },
      domicilioEntrega: pedido.domicilioEntrega
        ? {
            id: pedido.domicilioEntrega.id,
            calle: pedido.domicilioEntrega.calle,
            numero: pedido.domicilioEntrega.numero,
            localidad: pedido.domicilioEntrega.localidad,
            codigoPostal: pedido.domicilioEntrega.codigoPostal,
            pisoDpto: pedido.domicilioEntrega.pisoDpto,
            numeroDpto: pedido.domicilioEntrega.numeroDpto,
          }
        : null,
      detalles: pedido.detallesPedido.map((detalle) => ({
        id: detalle.id,
        cantidad: detalle.cantidad,
        subtotal: detalle.subtotal,
        articuloManufacturado: detalle.articuloManufacturado
          ? {
              id: detalle.articuloManufacturado.id,
              denominacion: detalle.articuloManufacturado.denominacion,
              descripcion: detalle.articuloManufacturado.descripcion,
              precioVenta: detalle.articuloManufacturado.precioVenta,
              urlImagen: detalle.articuloManufacturado.urlImagen,
            }
          : null,
      })),
      factura: pedido.factura
        ? {
            id: pedido.factura.id,
            formaPago: pedido.factura.formaPago,
            total: pedido.factura.totalVenta,
            fechaFacturacion: pedido.factura.fechaFacturacion,
          }
        : null,
    }));
  }

  async getDebugInfo(): Promise<any[]> {
    console.log(
      `🔍 [DeliveryService] Obteniendo información de debugging de todos los deliveries`,
    );

    const deliveries = await this.deliveryRepository.find({
      relations: ['usuario'],
      where: { deletedAt: IsNull() },
      order: { createdAt: 'DESC' },
    });

    console.log(
      `📊 [DeliveryService] Encontrados ${deliveries.length} deliveries para debugging`,
    );

    return deliveries.map((delivery) => ({
      id: delivery.id,
      nombre: delivery.nombre,
      apellido: delivery.apellido,
      email: delivery.email,
      telefono: delivery.telefono,
      dni: delivery.dni,
      estado: delivery.estado,
      vehiculo: delivery.vehiculo,
      patente: delivery.patente,
      fechaInicio: delivery.fechaInicio,
      pedidoActualId: delivery.pedidoActualId,
      createdAt: delivery.createdAt,
      updatedAt: delivery.updatedAt,
      usuario: {
        id: delivery.usuario?.id,
        username: delivery.usuario?.username,
        auth0Id: delivery.usuario?.auth0Id,
        role: delivery.usuario?.role,
      },
    }));
  }

  private mapToResponseDto(delivery: Delivery): DeliveryResponseDto {
    return {
      id: delivery.id,
      nombre: delivery.nombre,
      apellido: delivery.apellido,
      telefono: delivery.telefono,
      dni: delivery.dni,
      email: delivery.email,
      estado: delivery.estado,
      vehiculo: delivery.vehiculo,
      patente: delivery.patente,
      fechaInicio: delivery.fechaInicio,
      pedidoActualId: delivery.pedidoActualId,
      usuario: {
        id: delivery.usuario.id,
        username: delivery.usuario.username,
        auth0Id: delivery.usuario.auth0Id,
      },
      fechaAlta: new Date(delivery.createdAt),
      fechaModificacion: new Date(delivery.updatedAt),
    };
  }
}
