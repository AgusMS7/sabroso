import {
  Injectable,
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MercadoPagoConfig, Preference } from 'mercadopago';
import { Pedido } from 'src/domain/entities/pedido.entity';
import { PreferenceMPDto } from 'src/domain/dtos/mercadopago/preference-mp.dto';
import { envConfig } from 'src/config/envs';

interface MercadoPagoItem {
  id: string;
  title: string;
  description?: string;
  quantity: number;
  unit_price: number;
  currency_id: string;
}

interface MercadoPagoBackUrls {
  success?: string;
  failure?: string;
  pending?: string;
}

interface MercadoPagoPayer {
  name?: string;
  surname?: string;
  email?: string;
}

interface MercadoPagoPreferenceRequest {
  items: MercadoPagoItem[];
  external_reference?: string;
  back_urls?: MercadoPagoBackUrls;
  auto_return?: string;
  notification_url?: string;
  payer?: MercadoPagoPayer;
}

interface MercadoPagoErrorDetails {
  message: string;
  status?: number;
  cause?: unknown;
  stack?: string;
}

export interface MercadoPagoWebhookData {
  type?: string;
  action?: string;
  data?: {
    id?: string | number;
  };
}

@Injectable()
export class MercadoPagoService {
  private mercadoPago: MercadoPagoConfig;
  private preference: Preference;

  constructor(private configService: ConfigService) {
    try {
      // Configurar MercadoPago con el access token
      const accessToken =
        envConfig.MERCADOPAGO_ACCESS_TOKEN ||
        this.configService.get<string>('MERCADOPAGO_ACCESS_TOKEN');

      if (!accessToken) {
        throw new Error(
          '❌ MERCADOPAGO_ACCESS_TOKEN no está configurado en las variables de entorno. Verifica tu archivo .env',
        );
      }

      console.log('🔧 Configurando MercadoPago...');
      this.mercadoPago = new MercadoPagoConfig({
        accessToken: accessToken,
        options: {
          timeout: 10000, // Aumentar timeout a 10 segundos
          idempotencyKey: 'abc',
        },
      });

      this.preference = new Preference(this.mercadoPago);
      console.log('✅ MercadoPago configurado correctamente');
    } catch (error) {
      console.error(
        '❌ Error configurando MercadoPago:',
        (error as Error).message,
      );
      throw new InternalServerErrorException(
        `Error de configuración de MercadoPago: ${(error as Error).message}`,
      );
    }
  }

  private getErrorDetails(error: unknown): MercadoPagoErrorDetails {
    if (error instanceof Error) {
      const status = (error as Error & { status?: unknown }).status;
      const cause = (error as Error & { cause?: unknown }).cause;
      return {
        message: error.message,
        status: typeof status === 'number' ? status : undefined,
        cause,
        stack: error.stack,
      };
    }
    return { message: String(error) };
  }

  /**
   * Validar y obtener URLs de configuración
   */
  private getValidatedUrls(): { baseUrl: string; backendUrl: string } {
    const baseUrl =
      envConfig.FRONTEND_URL ||
      this.configService.get<string>('FRONTEND_URL') ||
      'http://localhost:5173';
    const backendUrl =
      envConfig.BACKEND_URL ||
      this.configService.get<string>('BACKEND_URL') ||
      'http://localhost:3000';

    // Validar que las URLs sean válidas
    try {
      new URL(baseUrl);
      new URL(backendUrl);
    } catch {
      console.error('❌ URLs inválidas detectadas:', { baseUrl, backendUrl });
      throw new BadRequestException(
        'URLs de configuración inválidas. Verificar FRONTEND_URL y BACKEND_URL',
      );
    }

    console.log('🔗 URLs configuradas correctamente:', { baseUrl, backendUrl });

    return { baseUrl, backendUrl };
  }

  /**
   * Crear y validar objeto de preferencia
   */
  private createPreferenceObject(
    items: MercadoPagoItem[],
    externalReference: string,
  ): MercadoPagoPreferenceRequest {
    const { baseUrl, backendUrl } = this.getValidatedUrls();

    // Validar que los items sean válidos
    if (!items || items.length === 0) {
      throw new BadRequestException(
        'Los items de la preferencia no pueden estar vacíos',
      );
    }

    // Validar que todos los items tengan los campos requeridos
    items.forEach((item, index) => {
      if (
        !item.title ||
        !item.unit_price ||
        !item.quantity ||
        !item.currency_id
      ) {
        throw new BadRequestException(
          `Item ${index} incompleto. Faltan campos requeridos: title, unit_price, quantity, currency_id`,
        );
      }
    });

    // Detectar si es token de producción o test
    const accessToken =
      envConfig.MERCADOPAGO_ACCESS_TOKEN ||
      this.configService.get<string>('MERCADOPAGO_ACCESS_TOKEN');
    const isProductionToken = accessToken && accessToken.startsWith('APP_USR-');

    // Estructura específica que requiere MercadoPago
    const preferenceData: MercadoPagoPreferenceRequest = {
      items: items,
      external_reference: externalReference,
    };

    // Para tokens de producción, no usar auto_return con localhost
    if (!isProductionToken) {
      // Solo para tokens de TEST - agregar back_urls y auto_return
      preferenceData.back_urls = {
        success: `${baseUrl}/MP_PostPago`,
        failure: `${baseUrl}/payment/failure`,
        pending: `${baseUrl}/payment/pending`,
      };
      preferenceData.auto_return = 'approved';
    } else {
      // Para tokens de producción - solo back_urls HTTPS si están disponibles
      console.log(
        '🏢 Token de producción detectado - omitiendo auto_return con localhost',
      );
      if (baseUrl.startsWith('https://') && !baseUrl.includes('localhost')) {
        preferenceData.back_urls = {
          success: `${baseUrl}/MP_PostPago`,
          failure: `${baseUrl}/payment/failure`,
          pending: `${baseUrl}/payment/pending`,
        };
      }
    }

    // Solo agregar notification_url si el backend es HTTPS o es test
    if (
      backendUrl &&
      (!isProductionToken || backendUrl.startsWith('https://'))
    ) {
      preferenceData.notification_url = `${backendUrl}/api/mercadopago/webhook`;
    }

    // Log para debugging - Mostrar TODA la estructura
    console.log(
      '📋 Estructura completa de preferencia para MercadoPago:',
      JSON.stringify(preferenceData, null, 2),
    );

    return preferenceData;
  }

  /**
   * Crear una preferencia de MercadoPago basada en un pedido
   */
  async createPreference(pedido: Pedido): Promise<PreferenceMPDto> {
    try {
      // Configurar los items del pedido
      const items: MercadoPagoItem[] = [];

      if (pedido.detallesPedido && pedido.detallesPedido.length > 0) {
        // Si el pedido tiene detalles, crear items individuales
        for (const detalle of pedido.detallesPedido) {
          if (detalle.articuloManufacturado) {
            items.push({
              id: detalle.articuloManufacturado.id,
              title: detalle.articuloManufacturado.denominacion,
              description:
                detalle.articuloManufacturado.descripcion ||
                'Producto manufacturado',
              quantity: detalle.cantidad,
              unit_price: Number(detalle.subtotal) / detalle.cantidad,
              currency_id: 'ARS',
            });
          } else if (detalle.articuloInsumo) {
            items.push({
              id: detalle.articuloInsumo.id,
              title: detalle.articuloInsumo.denominacion,
              description: 'Artículo insumo',
              quantity: detalle.cantidad,
              unit_price: Number(detalle.subtotal) / detalle.cantidad,
              currency_id: 'ARS',
            });
          }
        }
      } else {
        // Si no hay detalles, crear un item genérico con el total
        items.push({
          id: pedido.id || 'pedido-sin-id',
          title: 'Pedido Sabroso',
          description: 'Pedido en restaurante Sabroso',
          quantity: 1,
          unit_price: Number(pedido.total),
          currency_id: 'ARS',
        });
      }

      // Crear objeto de preferencia con validaciones
      const externalReference = pedido.id?.toString() || `pedido-${Date.now()}`;
      const preferenceData = this.createPreferenceObject(
        items,
        externalReference,
      );

      // Agregar información del cliente si está disponible
      if (pedido.cliente) {
        preferenceData.payer = {
          name: pedido.cliente.nombre || 'Cliente',
          surname: pedido.cliente.apellido || 'Sabroso',
          email: pedido.cliente.email || 'cliente@sabroso.com',
        };
      }

      // Crear la preferencia en MercadoPago
      console.log('🚀 Enviando preferencia a MercadoPago...');
      const response = await this.preference.create({ body: preferenceData });

      console.log('✅ Preferencia creada exitosamente:', {
        id: response.id,
        status: response.api_response?.status,
        init_point: response.init_point ? 'Definido' : 'No definido',
      });

      return {
        statusCode: response.api_response?.status || 201,
        id: response.id || '',
        init_point: response.init_point,
        sandbox_init_point: response.sandbox_init_point,
      };
    } catch (error) {
      const err = this.getErrorDetails(error);
      console.error('❌ Error creando preferencia de MercadoPago:', {
        message: err.message,
        status: err.status,
        cause: err.cause,
        stack: err.stack,
      });

      if (err.status) {
        throw new BadRequestException(`Error de MercadoPago: ${err.message}`);
      }

      throw new InternalServerErrorException(
        'Error interno al crear preferencia de MercadoPago',
      );
    }
  }

  /**
   * Crear una preferencia simple con solo el monto total
   */
  async createSimplePreference(
    id: number | null,
    montoTotal: number,
  ): Promise<PreferenceMPDto> {
    try {
      console.log('🔄 Iniciando creación de preferencia simple:', {
        id,
        montoTotal,
      });

      // Validar monto
      if (!montoTotal || montoTotal <= 0) {
        throw new BadRequestException('El monto total debe ser mayor a 0');
      }

      // Asegurar que el monto sea un número válido con máximo 2 decimales
      const montoRedondeado = Math.round(montoTotal * 100) / 100;

      const items: MercadoPagoItem[] = [
        {
          id: id?.toString() || `temp-${Date.now()}`,
          title: 'Pedido Sabroso',
          description: 'Pedido en restaurante Sabroso',
          quantity: 1,
          unit_price: montoRedondeado, // Usar el monto redondeado
          currency_id: 'ARS',
        },
      ];

      console.log(
        '📦 Items creados para MercadoPago:',
        JSON.stringify(items, null, 2),
      );

      // Crear objeto de preferencia con validaciones
      const externalReference = id?.toString() || `temp-${Date.now()}`;
      const preferenceData = this.createPreferenceObject(
        items,
        externalReference,
      );

      console.log('🚀 Enviando preferencia simple a MercadoPago...');

      // Intentar crear la preferencia
      const response = await this.preference.create({ body: preferenceData });

      console.log(
        '✅ Respuesta completa de MercadoPago:',
        JSON.stringify(
          {
            id: response.id,
            status: response.api_response?.status,
            init_point: response.init_point,
            sandbox_init_point: response.sandbox_init_point,
          },
          null,
          2,
        ),
      );

      return {
        statusCode: response.api_response?.status || 201,
        id: response.id || '',
        init_point: response.init_point,
        sandbox_init_point: response.sandbox_init_point,
      };
    } catch (error) {
      const err = this.getErrorDetails(error);
      console.error('❌ Error creando preferencia simple de MercadoPago:', {
        message: err.message,
        status: err.status,
        cause: err.cause,
        stack: err.stack?.split('\n').slice(0, 5), // Solo las primeras 5 líneas del stack
        monto: montoTotal,
        id: id,
      });

      // Si es un error de validación de BadRequest, no lo envolvemos
      if (error instanceof BadRequestException) {
        throw error;
      }

      if (err.status) {
        throw new BadRequestException(`Error de MercadoPago: ${err.message}`);
      }

      throw new InternalServerErrorException(
        'Error interno al crear preferencia de MercadoPago',
      );
    }
  }

  /**
   * Procesar webhook de MercadoPago
   */
  processWebhook(data: MercadoPagoWebhookData): void {
    try {
      console.log('📨 Webhook recibido de MercadoPago:', data);

      // TODO: Implementar lógica de webhook según necesidades
      // Por ejemplo, actualizar estado del pedido basado en el pago

      if (data.type === 'payment') {
        const paymentId = data.data?.id;
        // Aquí podrías consultar el estado del pago y actualizar el pedido
        console.log(`💳 Pago ID: ${paymentId} - Estado actualizado`);
      }
    } catch (error) {
      console.error('❌ Error procesando webhook de MercadoPago:', error);
      throw error instanceof Error ? error : new Error(String(error));
    }
  }
}
