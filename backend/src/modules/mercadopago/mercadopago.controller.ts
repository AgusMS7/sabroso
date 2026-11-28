import {
  Controller,
  Post,
  Body,
  Param,
  Get,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiBody,
} from '@nestjs/swagger';
import { MercadoPagoConfig, Preference } from 'mercadopago';
import {
  MercadoPagoService,
  type MercadoPagoWebhookData,
} from './mercadopago.service';
import { PedidoService } from '../pedido/pedido.service';
import {
  PreferenceMPDto,
  CreatePreferenceRequestDto,
} from 'src/domain/dtos/mercadopago/preference-mp.dto';

interface ControllerErrorDetails {
  message: string;
  status?: number;
  response?: unknown;
  cause?: unknown;
  stack?: string;
}

interface CheckConfigResponse {
  success: boolean;
  config?: Record<string, unknown>;
  error?: string;
}

interface PublicKeyInfoResponse {
  success: boolean;
  message?: string;
  error?: string;
  info?: Record<string, unknown>;
}

@ApiTags('MercadoPago')
@Controller('mercadopago')
export class MercadoPagoController {
  constructor(
    private readonly mercadoPagoService: MercadoPagoService,
    private readonly pedidoService: PedidoService,
  ) {}

  private getErrorDetails(error: unknown): ControllerErrorDetails {
    if (error instanceof Error) {
      const status = (error as Error & { status?: unknown }).status;
      const response = (error as Error & { response?: unknown }).response;
      const cause = (error as Error & { cause?: unknown }).cause;
      return {
        message: error.message,
        status: typeof status === 'number' ? status : undefined,
        response,
        cause,
        stack: error.stack,
      };
    }
    return { message: String(error) };
  }

  @Post('test-simple')
  @ApiOperation({
    summary: 'TEST - Crear preferencia mínima para diagnóstico',
    description:
      'Endpoint de prueba para diagnosticar problemas con MercadoPago',
  })
  async testSimplePreference(): Promise<any> {
    try {
      console.log('🧪 Iniciando prueba de preferencia mínima...');

      const result = await this.mercadoPagoService.createSimplePreference(
        null,
        100,
      );

      return {
        success: true,
        message: 'Preferencia creada exitosamente',
        data: result,
      };
    } catch (error: unknown) {
      const err = this.getErrorDetails(error);
      console.error('❌ Error en prueba de preferencia:', error);
      return {
        success: false,
        message: err.message,
        error: err.response || error,
      };
    }
  }

  @Post('test-ultra-basic')
  @ApiOperation({
    summary: 'TEST - Preferencia ultra básica para MercadoPago',
    description: 'Prueba con la configuración más básica posible',
  })
  async testUltraBasic(): Promise<any> {
    try {
      console.log('🔬 Iniciando prueba ultra básica...');

      const client = new MercadoPagoConfig({
        accessToken: process.env.MERCADOPAGO_ACCESS_TOKEN || 'TEST-token',
      });

      const preference = new Preference(client);

      // Configuración ultra básica
      const body = {
        items: [
          {
            id: '1',
            title: 'Test Product',
            quantity: 1,
            unit_price: 100,
            currency_id: 'ARS',
          },
        ],
        back_urls: {
          success: 'http://localhost:5173/MP_PostPago',
          failure: 'http://localhost:5173/payment/failure',
          pending: 'http://localhost:5173/payment/pending',
        },
        auto_return: 'approved',
      };

      console.log(
        '📤 Enviando configuración ultra básica:',
        JSON.stringify(body, null, 2),
      );

      const response = await preference.create({ body });

      console.log(
        '✅ Respuesta de MercadoPago:',
        JSON.stringify(
          {
            id: response.id,
            init_point: response.init_point,
            status: response.api_response?.status,
          },
          null,
          2,
        ),
      );

      return {
        success: true,
        message: 'Prueba ultra básica exitosa',
        data: {
          id: response.id,
          init_point: response.init_point,
          sandbox_init_point: response.sandbox_init_point,
        },
      };
    } catch (error: unknown) {
      const err = this.getErrorDetails(error);
      console.error('❌ Error en prueba ultra básica:', {
        message: err.message,
        status: err.status,
        cause: err.cause,
      });

      return {
        success: false,
        message: err.message,
        error: error,
      };
    }
  }

  @Post('create-preference')
  @ApiOperation({
    summary: 'Crear preferencia de MercadoPago',
    description:
      'Crea una preferencia de pago en MercadoPago con el monto especificado',
  })
  @ApiResponse({
    status: 200,
    description: 'Preferencia creada exitosamente',
    type: PreferenceMPDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Error en los datos de entrada',
  })
  @ApiResponse({
    status: 500,
    description: 'Error interno del servidor',
  })
  @ApiBody({ type: CreatePreferenceRequestDto })
  async createPreference(
    @Body() requestData: CreatePreferenceRequestDto,
  ): Promise<PreferenceMPDto> {
    try {
      const { id, montoTotal } = requestData;

      // Validar monto
      if (!montoTotal || montoTotal <= 0) {
        throw new Error('El monto total debe ser mayor a 0');
      }

      // Crear preferencia con datos simples
      const preference = await this.mercadoPagoService.createSimplePreference(
        id && id > 0 ? id : null,
        montoTotal,
      );

      return preference;
    } catch (error) {
      console.error('Error en create-preference:', error);
      throw error instanceof Error ? error : new Error(String(error));
    }
  }

  @Post('pedido/:id/create-preference')
  @ApiOperation({
    summary: 'Crear preferencia de MercadoPago para un pedido existente',
    description:
      'Crea una preferencia de pago en MercadoPago basada en un pedido específico',
  })
  @ApiResponse({
    status: 200,
    description: 'Preferencia creada exitosamente',
    type: PreferenceMPDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Pedido no encontrado',
  })
  @ApiParam({
    name: 'id',
    description: 'ID del pedido',
    type: 'string',
  })
  async createPreferenceForPedido(
    @Param('id') pedidoId: string,
  ): Promise<PreferenceMPDto> {
    try {
      // Obtener el pedido completo
      const pedido = await this.pedidoService.findOneWithRelations(pedidoId, [
        'detallesPedido',
        'detallesPedido.articuloManufacturado',
        'detallesPedido.articuloInsumo',
        'cliente',
      ]);

      if (!pedido) {
        throw new Error('Pedido no encontrado');
      }

      // Crear preferencia basada en el pedido
      const preference = await this.mercadoPagoService.createPreference(pedido);

      return preference;
    } catch (error) {
      console.error('Error en create-preference-for-pedido:', error);
      throw error instanceof Error ? error : new Error(String(error));
    }
  }

  @Post('webhook')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Webhook de MercadoPago',
    description: 'Endpoint para recibir notificaciones de MercadoPago',
  })
  @ApiResponse({
    status: 200,
    description: 'Webhook procesado exitosamente',
  })
  webhook(@Body() webhookData: MercadoPagoWebhookData): { status: string } {
    try {
      this.mercadoPagoService.processWebhook(webhookData);
      return { status: 'ok' };
    } catch (error) {
      console.error('Error procesando webhook:', error);
      throw error instanceof Error ? error : new Error(String(error));
    }
  }

  @Get('health')
  @ApiOperation({
    summary: 'Health check del módulo MercadoPago',
    description:
      'Verifica que el módulo de MercadoPago esté funcionando correctamente',
  })
  @ApiResponse({
    status: 200,
    description: 'Módulo funcionando correctamente',
  })
  healthCheck(): { status: string; timestamp: string } {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
    };
  }

  @Get('check-config')
  @ApiOperation({
    summary: 'Verificar configuración de MercadoPago',
    description:
      'Verifica que las variables de entorno estén configuradas correctamente',
  })
  checkConfig(): CheckConfigResponse {
    try {
      const accessToken = process.env.MERCADOPAGO_ACCESS_TOKEN;
      const frontendUrl = process.env.FRONTEND_URL;
      const backendUrl = process.env.BACKEND_URL;

      return {
        success: true,
        config: {
          hasAccessToken: !!accessToken,
          accessTokenPrefix: accessToken
            ? accessToken.substring(0, 10) + '...'
            : 'NO CONFIGURADO',
          frontendUrl: frontendUrl || 'NO CONFIGURADO',
          backendUrl: backendUrl || 'NO CONFIGURADO',
          nodeEnv: process.env.NODE_ENV || 'NO CONFIGURADO',
        },
      };
    } catch (error) {
      return {
        success: false,
        error: (error as Error).message,
      };
    }
  }

  @Post('test-without-autoreturn')
  @ApiOperation({
    summary: 'TEST - Sin auto_return',
    description: 'Prueba sin auto_return para diagnóstico',
  })
  async testWithoutAutoReturn(): Promise<any> {
    try {
      console.log('🔬 Prueba sin auto_return...');

      const client = new MercadoPagoConfig({
        accessToken: process.env.MERCADOPAGO_ACCESS_TOKEN || 'TEST-token',
      });

      const preference = new Preference(client);

      // Configuración sin auto_return
      const body = {
        items: [
          {
            id: '1',
            title: 'Test Product',
            quantity: 1,
            unit_price: 100,
            currency_id: 'ARS',
          },
        ],
        back_urls: {
          success: 'https://your-domain.com/success',
          failure: 'https://your-domain.com/failure',
          pending: 'https://your-domain.com/pending',
        },
        // SIN auto_return
      };

      console.log(
        '📤 Configuración sin auto_return:',
        JSON.stringify(body, null, 2),
      );

      const response = await preference.create({ body });

      return {
        success: true,
        message: 'Prueba sin auto_return exitosa',
        data: {
          id: response.id,
          init_point: response.init_point,
        },
      };
    } catch (error: unknown) {
      console.error('❌ Error sin auto_return:', error);
      return {
        success: false,
        message: (error as Error).message,
        error: error,
      };
    }
  }

  @Post('test-minimal')
  @ApiOperation({
    summary: 'TEST - Configuración mínima absoluta',
    description: 'Solo items, sin back_urls ni auto_return',
  })
  async testMinimal(): Promise<any> {
    try {
      console.log('🔬 Prueba mínima absoluta...');

      const client = new MercadoPagoConfig({
        accessToken: process.env.MERCADOPAGO_ACCESS_TOKEN || 'TEST-token',
      });

      const preference = new Preference(client);

      // Solo lo esencial
      const body = {
        items: [
          {
            id: '1',
            title: 'Test Product',
            quantity: 1,
            unit_price: 100,
            currency_id: 'ARS',
          },
        ],
      };

      console.log('📤 Configuración mínima:', JSON.stringify(body, null, 2));

      const response = await preference.create({ body });

      return {
        success: true,
        message: 'Prueba mínima exitosa',
        data: {
          id: response.id,
          init_point: response.init_point,
        },
      };
    } catch (error: unknown) {
      console.error('❌ Error configuración mínima:', error);
      return {
        success: false,
        message: (error as Error).message,
        error: error,
      };
    }
  }

  @Get('get-public-key-info')
  @ApiOperation({
    summary: 'Información sobre PUBLIC_KEY para frontend',
    description:
      'Explica cómo obtener la PUBLIC_KEY necesaria para el componente Wallet',
  })
  getPublicKeyInfo(): PublicKeyInfoResponse {
    try {
      const accessToken = process.env.MERCADOPAGO_ACCESS_TOKEN;

      if (!accessToken) {
        return {
          success: false,
          message: 'ACCESS_TOKEN no configurado en backend',
        };
      }

      const isProductionToken = accessToken.startsWith('APP_USR-');
      const isTestToken = accessToken.startsWith('TEST-');

      return {
        success: true,
        info: {
          backend_access_token_type: isProductionToken
            ? 'PRODUCCIÓN'
            : isTestToken
              ? 'TEST'
              : 'DESCONOCIDO',
          backend_access_token_prefix: accessToken.substring(0, 10) + '...',
          frontend_needs: {
            public_key_type: isProductionToken
              ? 'PROD-tu_public_key'
              : 'TEST-tu_public_key',
            variable_name: 'VITE_MERCADOPAGO_PUBLIC_KEY',
            file_location: 'sabroso-front/.env',
            where_to_get:
              'https://www.mercadopago.com.ar/developers/ → Tu aplicación → Credenciales',
          },
          instructions: [
            '1. Ve a https://www.mercadopago.com.ar/developers/',
            '2. Selecciona tu aplicación',
            '3. Ve a la sección "Credenciales"',
            '4. Copia la PUBLIC_KEY (diferente al ACCESS_TOKEN)',
            '5. Agrégala a sabroso-front/.env como VITE_MERCADOPAGO_PUBLIC_KEY',
          ],
        },
      };
    } catch (error) {
      return {
        success: false,
        error: (error as Error).message,
      };
    }
  }
}
