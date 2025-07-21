import { Injectable, NotFoundException, BadRequestException, HttpStatus, HttpException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull } from 'typeorm';
import { ArticuloInsumo } from '../../domain/entities/articulo-insumo.entity';
import { CreateArticuloInsumoDto, UpdateArticuloInsumoDto } from '../../domain/dtos/articulo-insumo/articulo-insumo.dto';
import { SerializerArticuloInsumoDto } from '../../domain/dtos/articulo-insumo/articulo-insumo-serializer.dto';
import { BaseService } from 'src/common/bases/base.service';
import { RubroArticuloService } from '../rubro-articulo/rubro-articulo.service';
import { UnidadMedidaService } from '../unidad-medida/unidad-medida.service';
import { ErrorManager } from 'src/common/exception/error.manager';
import { ArticuloManufacturado } from 'src/domain/entities/articulo-manufacturado.entity';
import { DetalleArticuloManufacturado } from 'src/domain/entities/detalle-articulo-manufacturado.entity';
import { DetallePedido } from 'src/domain/entities/detalle-pedido.entity';
import { ImagenService } from 'src/common/services/imagen.service';

@Injectable()
export class ArticuloInsumoService extends BaseService<
  ArticuloInsumo,
  CreateArticuloInsumoDto,
  UpdateArticuloInsumoDto
> {
  private readonly CLOUDINARY_FOLDER = 'insumos';

  constructor(
    @InjectRepository(ArticuloInsumo)
    private readonly articuloInsumoRepository: Repository<ArticuloInsumo>,
    
    @InjectRepository(ArticuloManufacturado)
    private readonly articuloManufacturadoRepository: Repository<ArticuloManufacturado>,
    
    @InjectRepository(DetalleArticuloManufacturado)
    private readonly detalleArticuloManufacturadoRepository: Repository<DetalleArticuloManufacturado>,
    
    private readonly rubroArticuloService: RubroArticuloService,
    private readonly unidadMedidaService: UnidadMedidaService,
    private readonly imagenService: ImagenService,
  ) {
    super(articuloInsumoRepository);
  }

  /**
   * Método helper privado para manejar imágenes (archivo o URL)
   * @param entity Entidad ArticuloInsumo
   * @param imagen Archivo de imagen opcional
   * @param imageUrl URL de imagen opcional
   * @returns URL final de la imagen o null
   */
  // Método helper privado para manejar imágenes (archivo o URL) - igual que artículos manufacturados
  private async handleImageUpload(entity: ArticuloInsumo, imagen?: Express.Multer.File, imageUrl?: string): Promise<string | null> {
    if (imagen) {
      const cloudinaryResponse = await this.imagenService.uploadImage(imagen, entity.id, this.CLOUDINARY_FOLDER);
      return cloudinaryResponse.url;
    } else if (imageUrl && imageUrl.trim() !== '') {
      return imageUrl;
    }
    return null;
  }

  /**
   * Crea un nuevo artículo insumo con imagen (soporta archivo o URL)
   * @param dto Datos del artículo insumo
   * @param imagen Archivo de imagen opcional
   * @param imageUrl URL de imagen opcional
   * @returns Artículo insumo creado
   */
  // Método helper privado para validar y obtener RubroArticulo
  private async validateAndGetRubroArticulo(rubroArticuloId: string) {
    const rubroArticulo = await this.rubroArticuloService.findOne(rubroArticuloId.toString());
    if (!rubroArticulo) {
      throw new NotFoundException(`RubroArticulo con ID ${rubroArticuloId} no encontrado`);
    }
    return rubroArticulo;
  }

  // Método helper privado para validar y obtener UnidadMedida
  private async validateAndGetUnidadMedida(unidadMedidaId: string) {
    const unidadMedida = await this.unidadMedidaService.findOne(unidadMedidaId.toString());
    if (!unidadMedida) {
      throw new NotFoundException(`UnidadMedida con ID ${unidadMedidaId} no encontrada`);
    }
    return unidadMedida;
  }

  // Método unificado para creación (igual que artículos manufacturados)
  async createUnificado(dto: CreateArticuloInsumoDto, imagen?: Express.Multer.File, imageUrl?: string): Promise<SerializerArticuloInsumoDto> {
    try {
      // Validar y obtener relaciones
      const rubroArticulo = await this.validateAndGetRubroArticulo(dto.rubroArticuloId);
      const unidadMedida = await this.validateAndGetUnidadMedida(dto.unidadMedidaId);
      
      // Crear el artículo insumo
      const articuloInsumo = this.articuloInsumoRepository.create({
        denominacion: dto.denominacion,
        precioCompra: dto.precioCompra,
        stockActual: dto.stockActual,
        stockMinimo: dto.stockMinimo,
        stockMaximo: dto.stockMaximo,
        esParaElaborar: dto.esParaElaborar || false,
        precioVenta: dto.precioVenta, // Solo para insumos vendibles
        unidadMedida,
        rubroArticulo,
        urlImagen: null
      });
      
      let savedEntity = await this.articuloInsumoRepository.save(articuloInsumo);
      
      // Subir imagen a Cloudinary y guardar la URL
      const finalImageUrl = await this.handleImageUpload(savedEntity, imagen, imageUrl);
      if (finalImageUrl) {
        savedEntity.urlImagen = finalImageUrl;
        savedEntity = await this.articuloInsumoRepository.save(savedEntity);
      }
      
      // Retornar el DTO serializado
      const finalEntity = await this.articuloInsumoRepository.findOne({
        where: { id: savedEntity.id },
        relations: ['rubroArticulo', 'unidadMedida']
      });
      
      if (!finalEntity) {
        throw new NotFoundException('No se pudo cargar el artículo insumo recién creado');
      }
      
      return this.mapEntityToDto(finalEntity);
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  // Método de compatibilidad
  async saveWithImageOrUrl(dto: CreateArticuloInsumoDto, imagen?: Express.Multer.File, imageUrl?: string): Promise<SerializerArticuloInsumoDto> {
    return this.createUnificado(dto, imagen, imageUrl);
  }

  /**
   * Crea un nuevo artículo insumo con imagen (método de compatibilidad)
   * @param dto Datos del artículo insumo
   * @param imagen Archivo de imagen
   * @returns Artículo insumo creado
   */
  async saveWithImage(dto: CreateArticuloInsumoDto, imagen?: Express.Multer.File): Promise<SerializerArticuloInsumoDto> {
    return this.saveWithImageOrUrl(dto, imagen);
  }

  /**
   * Actualiza solo la imagen de un artículo insumo
   * @param id ID del artículo insumo
   * @param imagen Archivo de imagen opcional
   * @param imageUrl URL de imagen opcional
   * @returns Artículo insumo actualizado
   */
  async updateImage(id: string, imagen?: Express.Multer.File, imageUrl?: string): Promise<SerializerArticuloInsumoDto> {
    try {
      const articuloInsumo = await this.findOne(id);
      
      if (imagen) {
        // Si ya tenía una imagen, eliminar la anterior
        if (articuloInsumo.urlImagen) {
          try {
            await this.imagenService.deleteImage(articuloInsumo.id, this.CLOUDINARY_FOLDER);
          } catch (error) {
            console.warn(`No se pudo eliminar la imagen anterior de Cloudinary: ${(error as Error).message}`);
          }
        }
        const cloudinaryResponse = await this.imagenService.uploadImage(imagen, articuloInsumo.id, this.CLOUDINARY_FOLDER);
        articuloInsumo.urlImagen = cloudinaryResponse.url;
      } else if (imageUrl !== undefined) {
        if (imageUrl && imageUrl.trim() !== '') {
          articuloInsumo.urlImagen = imageUrl;
        } else {
          articuloInsumo.urlImagen = null;
        }
      }
      
      await this.articuloInsumoRepository.save(articuloInsumo);
      
      return this.mapEntityToDto(articuloInsumo);
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Actualiza un artículo insumo existente
   * @param id ID del artículo insumo
   * @param dto Datos a actualizar
   * @param imagen Archivo de imagen (opcional)
   * @returns Artículo insumo actualizado
   */
  async updateWithImage(id: string, dto: UpdateArticuloInsumoDto, imagen?: Express.Multer.File): Promise<SerializerArticuloInsumoDto> {
    try {
      const articuloInsumo = await this.findOne(id);
      
      // Guardar costo previo para comparar después
      const costoPrevio = articuloInsumo.precioCompra;
      
      // Actualizar relaciones si cambiaron
      if (dto.rubroArticuloId) {
        const rubroArticulo = await this.rubroArticuloService.findOne(dto.rubroArticuloId.toString());
        articuloInsumo.rubroArticulo = rubroArticulo;
      }
      
      if (dto.unidadMedidaId) {
        const unidadMedida = await this.unidadMedidaService.findOne(dto.unidadMedidaId.toString());
        articuloInsumo.unidadMedida = unidadMedida;
      }
      
      // Actualizar propiedades (excluyendo urlImagen que se maneja por separado)
      const { urlImagen, ...dtoWithoutImage } = dto;
      Object.assign(articuloInsumo, dtoWithoutImage);
      
      // Asegurar que precioVenta se actualiza correctamente
      if (dto.precioVenta !== undefined) {
        articuloInsumo.precioVenta = dto.precioVenta;
      }
      
      // Guardar cambios
      const updatedEntity = await this.articuloInsumoRepository.save(articuloInsumo);
      
      // Si el costo cambió, actualizar los artículos manufacturados
      if (costoPrevio !== updatedEntity.precioCompra) {
        await this.updateCosto(updatedEntity, costoPrevio);
      }
      
      // Actualizar imagen si se proporcionó archivo o URL
      if (imagen || dto.urlImagen !== undefined) {
        if (imagen) {
          // Si ya tenía una imagen, eliminar la anterior
          if (updatedEntity.urlImagen) {
            try {
              await this.imagenService.deleteImage(updatedEntity.id, this.CLOUDINARY_FOLDER);
            } catch (error) {
              console.warn(`No se pudo eliminar la imagen anterior de Cloudinary: ${(error as Error).message}`);
            }
          }
          const uploadResult = await this.imagenService.uploadImage(imagen, updatedEntity.id, this.CLOUDINARY_FOLDER);
          updatedEntity.urlImagen = uploadResult.url;
        } else if (dto.urlImagen !== undefined) {
          // Manejar URL de imagen
          if (dto.urlImagen && dto.urlImagen.trim() !== '') {
            updatedEntity.urlImagen = dto.urlImagen;
          } else {
            updatedEntity.urlImagen = null;
          }
        }
        await this.articuloInsumoRepository.save(updatedEntity);
      }
      
      // Mapear a DTO
      return this.mapEntityToDto(updatedEntity);
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Actualiza el costo de los artículos manufacturados que usan este insumo
   * @param articuloInsumo Insumo actualizado
   * @param costoPrevio Costo anterior del insumo
   */
  private async updateCosto(articuloInsumo: ArticuloInsumo, costoPrevio: number): Promise<void> {
    try {
      // Buscar los detalles que usan este insumo
      const detalles = await this.detalleArticuloManufacturadoRepository.find({
        where: { articuloInsumo: { id: articuloInsumo.id } },
        relations: ['articuloManufacturado']
      });
      
      // Agrupar por artículo manufacturado para no duplicar actualizaciones
      const articulosMap = new Map<string, ArticuloManufacturado>();
      
      for (const detalle of detalles) {
        const articuloManufacturado = detalle.articuloManufacturado;
        articulosMap.set(articuloManufacturado.id, articuloManufacturado);
        
        // Calcular nuevo costo
        const subtotalPrevio = detalle.cantidad * costoPrevio;
        const subtotalNuevo = detalle.cantidad * articuloInsumo.precioCompra;
        articuloManufacturado.costo = (articuloManufacturado.costo || 0) - subtotalPrevio + subtotalNuevo;
      }
      
      // Guardar todos los artículos manufacturados actualizados
      for (const articulo of articulosMap.values()) {
        await this.articuloManufacturadoRepository.save(articulo);
      }
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Elimina lógicamente un artículo insumo
   * @param id ID del artículo insumo
   */
  async softDelete(id: string): Promise<void> {
    try {
      await this.findOne(id); // Verificar que existe
      await this.articuloInsumoRepository.softDelete(id);
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Elimina permanentemente un artículo insumo y su imagen
   * @param id ID del artículo insumo
   */
  async hardDeleteWithImage(id: string): Promise<void> {
    try {
      const articuloInsumo = await this.findOne(id); // Verificar que existe
      
      // Verificar si está relacionado con algún artículo manufacturado
      const detalles = await this.detalleArticuloManufacturadoRepository.count({
        where: { articuloInsumo: { id } }
      });
      
      if (detalles > 0) {
        throw new BadRequestException('No se puede eliminar el insumo ya que pertenece a productos ya cargados.');
      }
      
      // Eliminar imagen de Cloudinary si existe
      if (articuloInsumo.urlImagen) {
        try {
          await this.imagenService.deleteImage(id, this.CLOUDINARY_FOLDER);
        } catch (error) {
          console.warn(`No se pudo eliminar la imagen de Cloudinary para ${id}: ${(error as Error).message}`);
          // Continuar con la eliminación de la base de datos incluso si falla la eliminación de Cloudinary
        }
      }
      
      // Eliminar entidad
      await this.articuloInsumoRepository.delete(id);
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Resta stock de los insumos usados en un artículo manufacturado
   * @param detallePedido Detalle del pedido
   */
  async restarStock(detallePedido: DetallePedido): Promise<void> {
    try {
      if (!detallePedido.articuloManufacturado) {
        throw new BadRequestException('El detalle debe tener un artículo manufacturado asociado.');
      }
      
      // Obtener ingredientes con todas las relaciones necesarias
      const ingredientes = await this.detalleArticuloManufacturadoRepository.find({
        where: { articuloManufacturado: { id: detallePedido.articuloManufacturado.id } },
        relations: ['articuloInsumo', 'articuloInsumo.rubroArticulo', 'articuloInsumo.unidadMedida']
      });
      
      // Verificar stock y restar
      for (const ingrediente of ingredientes) {
        const insumo = ingrediente.articuloInsumo;
        const stockActual = insumo.stockActual;
        const cantidadNecesaria = ingrediente.cantidad * detallePedido.cantidad;
        
        if (stockActual < cantidadNecesaria) {
          throw new BadRequestException(`No hay stock suficiente de ${insumo.denominacion}: se requieren ${cantidadNecesaria} y hay ${stockActual}.`);
        }
        
        // Restar stock
        insumo.stockActual = stockActual - cantidadNecesaria;
        await this.articuloInsumoRepository.save(insumo);
      }
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Devuelve el stock de los insumos usados en un artículo manufacturado
   * @param detallePedido Detalle del pedido
   */
  async retornarStock(detallePedido: DetallePedido): Promise<void> {
    try {
      if (!detallePedido.articuloManufacturado) {
        throw new BadRequestException('El detalle debe tener un artículo manufacturado asociado.');
      }
      
      // Obtener ingredientes con todas las relaciones necesarias
      const ingredientes = await this.detalleArticuloManufacturadoRepository.find({
        where: { articuloManufacturado: { id: detallePedido.articuloManufacturado.id } },
        relations: ['articuloInsumo', 'articuloInsumo.rubroArticulo', 'articuloInsumo.unidadMedida']
      });
      
      // Retornar stock
      for (const ingrediente of ingredientes) {
        const insumo = ingrediente.articuloInsumo;
        const stockActual = insumo.stockActual;
        const cantidadDevolver = ingrediente.cantidad * detallePedido.cantidad;
        
        // Aumentar stock
        insumo.stockActual = stockActual + cantidadDevolver;
        await this.articuloInsumoRepository.save(insumo);
      }
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Valida si hay suficiente stock para un pedido
   * @param detallePedido Detalle del pedido
   * @returns true si hay suficiente stock, false en caso contrario
   */
  async validarStock(detallePedido: DetallePedido): Promise<boolean> {
    try {
      if (!detallePedido.articuloManufacturado) {
        throw new BadRequestException('El detalle debe tener un artículo manufacturado asociado.');
      }
      
      // Obtener ingredientes con todas las relaciones necesarias
      const ingredientes = await this.detalleArticuloManufacturadoRepository.find({
        where: { articuloManufacturado: { id: detallePedido.articuloManufacturado.id } },
        relations: ['articuloInsumo', 'articuloInsumo.rubroArticulo', 'articuloInsumo.unidadMedida']
      });
      
      // Verificar stock suficiente
      for (const ingrediente of ingredientes) {
        const stockActual = ingrediente.articuloInsumo.stockActual;
        const cantidadNecesaria = ingrediente.cantidad * detallePedido.cantidad;
        
        if (stockActual < cantidadNecesaria) {
          return false;
        }
      }
      
      return true;
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Actualiza el stock y opcionalmente el precio de un insumo
   * @param idInsumo ID del insumo
   * @param stock Cantidad a añadir/restar al stock (negativo para restar)
   * @param precio Nuevo precio (opcional)
   * @returns Insumo actualizado
   */
  async updateStock(idInsumo: string, stock: number, precio?: number): Promise<SerializerArticuloInsumoDto> {
    try {
      const articuloInsumo = await this.findOne(idInsumo);
      
      // Asegurar que stockActual es un número
      articuloInsumo.stockActual = Number(articuloInsumo.stockActual) || 0;

      // Validar stock
      if (articuloInsumo.stockActual + Number(stock) < 0) {
        throw new BadRequestException('La operación resultaría en un stock negativo.');
      }
      
      // Actualizar stock
      articuloInsumo.stockActual += Number(stock);
      
      // Actualizar precio si se proporcionó
      if (precio !== undefined) {
        articuloInsumo.precioCompra = Number(precio);
      }
      
      // Guardar cambios
      const updatedEntity = await this.articuloInsumoRepository.save(articuloInsumo);
      
      // Mapear a DTO
      return this.mapEntityToDto(updatedEntity);
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Obtiene todos los artículos insumo activos
   * @returns Lista de artículos insumo
   */
  async findAllActive(): Promise<SerializerArticuloInsumoDto[]> {
    try {
      const entities = await this.articuloInsumoRepository.find({
        where: { deletedAt: IsNull() },
        relations: ['rubroArticulo', 'unidadMedida']
      });

      const validEntities = entities.filter(entity => {
        if (!entity.rubroArticulo) {
          console.warn(`[Data Integrity] Filtrando ArtículoInsumo con ID ${entity.id} porque su 'rubroArticulo' asociado es nulo. Este campo es obligatorio.`);
          return false;
        }
        if (!entity.unidadMedida) {
          // Aunque la entidad ArticuloInsumo podría permitir unidadMedida nula (si la FK lo permite),
          // mapEntityToDto y SerializerArticuloInsumoDto la requieren para unidadMedidaId.
          console.warn(`[Data Integrity] Filtrando ArtículoInsumo con ID ${entity.id} porque su 'unidadMedida' asociada es nula. Se necesita para 'unidadMedidaId'.`);
          return false;
        }
        return true;
      });
      
      // Mapear a DTOs solo las entidades válidas
      return validEntities.map(entity => this.mapEntityToDto(entity));
    } catch (error) {
      // Si el error persiste después del filtro (ej. un error en mapEntityToDto no relacionado con esto, o un error de DB), se manejará aquí.
      if (error instanceof ErrorManager || error instanceof HttpException) {
        throw error;
      }
      console.error("Error inesperado en findAllActive:", error);
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Mapea una entidad ArticuloInsumo a un DTO serializer
   * @param entity Entidad ArticuloInsumo
   * @returns DTO serializer
   */
  public mapEntityToDto(entity: ArticuloInsumo): SerializerArticuloInsumoDto {
    if (!entity) {
      console.error("mapEntityToDto fue llamado con una entidad nula.");
      throw new NotFoundException('Artículo insumo no encontrado para mapear.');
    }

    if (!entity.rubroArticulo) {
      console.error(`Error Crítico: ArtículoInsumo con ID ${entity.id} tiene rubroArticulo nulo, pero es non-nullable en la entidad.`);
      throw new ErrorManager(
        `Datos inconsistentes: ArtículoInsumo ID ${entity.id} no tiene rubro asociado.`,
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }

    if (!entity.unidadMedida) {
      console.warn(`Advertencia de Datos: ArtículoInsumo con ID ${entity.id} tiene unidadMedida nula. El DTO requiere unidadMedidaId.`);
      throw new ErrorManager(
        `Datos inconsistentes: ArtículoInsumo ID ${entity.id} no tiene unidad de medida asociada, pero es requerida por el DTO.`,
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }

    const dto: SerializerArticuloInsumoDto = {
      id: entity.id,
      createdAt: entity.createdAt,
      deletedAt: entity.deletedAt,

      denominacion: entity.denominacion,
      urlImagen: entity.urlImagen || undefined,
      precioCompra: entity.precioCompra,
      stockActual: entity.stockActual,
      stockMinimo: entity.stockMinimo,
      stockMaximo: entity.stockMaximo || undefined,
      esParaElaborar: entity.esParaElaborar || false,
      precioVenta: entity.precioVenta || undefined,

      rubroArticuloId: entity.rubroArticulo.id,
      unidadMedidaId: entity.unidadMedida.id,

      rubroArticulo: {
        id: entity.rubroArticulo.id,
        denominacion: entity.rubroArticulo.denominacion,
      },
      unidadMedida: {
        id: entity.unidadMedida.id,
        denominacion: entity.unidadMedida.denominacion,
        abreviatura: entity.unidadMedida.abreviatura,
      },
    };
    return dto;
  }

  /**
   * Verifica si hay insumos con stock por debajo del mínimo
   * @returns Array de insumos con stock bajo
   */
  async verificarStockBajo(): Promise<SerializerArticuloInsumoDto[]> {
    try {
      const insumos = await this.articuloInsumoRepository.find({
        where: { deletedAt: IsNull() },
        relations: ['rubroArticulo', 'unidadMedida']
      });
      
      const insumosStockBajo = insumos.filter(insumo => 
        insumo.stockActual <= insumo.stockMinimo
      );
      
      return insumosStockBajo.map(insumo => this.mapEntityToDto(insumo));
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Obtiene todos los artículos insumo que no son para elaborar (esParaElaborar = false)
   * Estos son productos que se pueden vender directamente al cliente
   * @returns Lista de artículos insumo vendibles
   */
  async findInsumosVendibles(): Promise<SerializerArticuloInsumoDto[]> {
    try {
      const entities = await this.articuloInsumoRepository.find({
        where: { 
          deletedAt: IsNull(),
          esParaElaborar: false // Solo insumos que NO son para elaborar
        },
        relations: ['rubroArticulo', 'unidadMedida']
      });

      const validEntities = entities.filter(entity => {
        if (!entity.rubroArticulo) {
          console.warn(`[Data Integrity] Filtrando ArtículoInsumo con ID ${entity.id} porque su 'rubroArticulo' asociado es nulo. Este campo es obligatorio.`);
          return false;
        }
        if (!entity.unidadMedida) {
          console.warn(`[Data Integrity] Filtrando ArtículoInsumo con ID ${entity.id} porque su 'unidadMedida' asociada es nula. Se necesita para 'unidadMedidaId'.`);
          return false;
        }
        return true;
      });
      
      // Mapear a DTOs solo las entidades válidas
      return validEntities.map(entity => this.mapEntityToDto(entity));
    } catch (error) {
      if (error instanceof ErrorManager || error instanceof HttpException) {
        throw error;
      }
      console.error("Error inesperado en findInsumosVendibles:", error);
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }
}