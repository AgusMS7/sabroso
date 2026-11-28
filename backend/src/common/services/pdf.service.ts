import { Injectable } from '@nestjs/common';
import * as puppeteer from 'puppeteer';
import { PdfFacturaData } from '../util/pdf-factura.types';

@Injectable()
export class PdfService {
  private browser: puppeteer.Browser | null = null;

  /**
   * Inicializar browser de Puppeteer
   */
  private async initializeBrowser(): Promise<puppeteer.Browser> {
    try {
      if (!this.browser || !this.browser.connected) {
        console.log('🔧 PDF Service - Inicializando nuevo browser...');

        this.browser = await puppeteer.launch({
          headless: true, // Usar headless mode
          args: [
            '--no-sandbox',
            '--disable-setuid-sandbox',
            '--disable-dev-shm-usage',
            '--disable-gpu',
            '--no-first-run',
            '--no-zygote',
            '--single-process',
            '--disable-web-security',
            '--disable-features=VizDisplayCompositor',
            '--run-all-compositor-stages-before-draw',
            '--disable-background-timer-throttling',
            '--disable-backgrounding-occluded-windows',
            '--disable-renderer-backgrounding',
          ],
          timeout: 60000,
        });

        console.log('✅ PDF Service - Browser inicializado correctamente');
      }
      return this.browser;
    } catch (error) {
      console.error('❌ PDF Service - Error inicializando browser:', error);
      throw new Error(
        `Error al inicializar browser: ${(error as Error).message}`,
      );
    }
  }

  /**
   * Generar PDF de factura
   */
  async generateFacturaPdf(facturaData: PdfFacturaData): Promise<Buffer> {
    let browser: puppeteer.Browser | null = null;
    let page: puppeteer.Page | null = null;

    try {
      console.log(
        '🔧 PDF Service - Iniciando generación de PDF para factura:',
        facturaData.id,
      );

      // Validar datos de entrada
      if (!facturaData) {
        throw new Error('No se proporcionaron datos de factura');
      }

      browser = await this.initializeBrowser();
      console.log('✅ PDF Service - Browser inicializado');

      page = await browser.newPage();
      console.log('✅ PDF Service - Página creada');

      // Configurar el tamaño de página
      await page.setViewport({ width: 1200, height: 1600 });
      console.log('✅ PDF Service - Viewport configurado');

      // Generar HTML de la factura
      console.log('🔧 PDF Service - Generando HTML de factura...');
      const htmlContent = this.generateFacturaHtml(facturaData);
      console.log(
        '✅ PDF Service - HTML generado, longitud:',
        htmlContent.length,
      );

      // Configurar el HTML en la página
      console.log('🔧 PDF Service - Configurando contenido HTML...');
      await page.setContent(htmlContent, {
        waitUntil: 'load',
        timeout: 10000,
      });

      // Esperar un poco más para asegurar que todo esté renderizado
      await new Promise((resolve) => setTimeout(resolve, 1000));
      console.log('✅ PDF Service - Contenido HTML configurado');

      // Generar PDF
      console.log('🔧 PDF Service - Generando PDF...');
      const pdfBuffer = await page.pdf({
        format: 'A4',
        printBackground: true,
        preferCSSPageSize: false,
        margin: {
          top: '20px',
          right: '20px',
          bottom: '20px',
          left: '20px',
        },
      });
      console.log('✅ PDF Service - PDF generado, tamaño:', pdfBuffer.length);

      // Validar que el PDF no esté vacío
      if (!pdfBuffer || pdfBuffer.length === 0) {
        throw new Error('PDF generado está vacío');
      }

      return Buffer.from(pdfBuffer);
    } catch (error) {
      console.error('❌ PDF Service - Error generando PDF:', error);
      console.error('❌ PDF Service - Stack trace:', (error as Error).stack);

      // Más información de debug
      if ((error as Error).message.includes('Target closed')) {
        console.error('❌ PDF Service - El browser se cerró inesperadamente');
      } else if ((error as Error).message.includes('timeout')) {
        console.error('❌ PDF Service - Timeout al generar PDF');
      }

      throw new Error(`Error al generar PDF: ${(error as Error).message}`);
    } finally {
      if (page) {
        try {
          await page.close();
          console.log('✅ PDF Service - Página cerrada');
        } catch (closeError) {
          console.error(
            '⚠��� PDF Service - Error cerrando página:',
            closeError,
          );
        }
      }
      // No cerrar el browser para reutilizarlo
    }
  }

  /**
   * Generar HTML template para factura
   */
  private generateFacturaHtml(factura: PdfFacturaData): string {
    const fechaFacturacion = new Date(
      factura.fechaFacturacion,
    ).toLocaleDateString('es-AR');
    const totalVenta = new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency: 'ARS',
    }).format(factura.totalVenta);

    // Obtener información del cliente y pedido
    const cliente = factura.pedido?.cliente || factura.cliente;
    const pedido = factura.pedido;

    const empresa =
      factura.pedido?.sucursal?.empresa || factura.sucursal?.empresa;
    const sucursal = factura.pedido?.sucursal || factura.sucursal;
    const domicilioSucursal = sucursal?.domicilios?.[0];

    return `<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Factura ${factura.id.substring(0, 8)}</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            line-height: 1.5;
            color: #2d3748;
            background: white;
            padding: 40px;
        }

        .container {
            max-width: 100%;
            width: 100%;
        }

        .header {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            margin-bottom: 40px;
            border-bottom: 3px solid #00D2FF;
            padding-bottom: 30px;
        }

        .company-info {
            flex: 1;
        }

        .company-name {
            font-size: 32px;
            font-weight: bold;
            color: #00D2FF;
            margin-bottom: 8px;
        }

        .company-tagline {
            font-size: 16px;
            color: #718096;
            margin-bottom: 15px;
        }

        .company-details {
            font-size: 12px;
            color: #4a5568;
            line-height: 1.6;
        }

        .invoice-box {
            background: linear-gradient(135deg, #00D2FF, #004466);
            color: white;
            padding: 25px;
            border-radius: 10px;
            text-align: center;
            min-width: 200px;
        }

        .invoice-title {
            font-size: 24px;
            font-weight: bold;
            margin-bottom: 10px;
        }

        .invoice-number {
            font-size: 16px;
            margin-bottom: 8px;
            opacity: 0.9;
        }

        .invoice-date {
            font-size: 14px;
            opacity: 0.8;
        }

        .section {
            margin-bottom: 30px;
            background: #f7fafc;
            border-radius: 8px;
            padding: 20px;
            border-left: 4px solid #00D2FF;
        }

        .section-title {
            font-size: 18px;
            font-weight: bold;
            margin-bottom: 15px;
            color: #0369a1;
            display: flex;
            align-items: center;
        }

        .section-title:before {
            content: '';
            display: inline-block;
            width: 6px;
            height: 6px;
            background: #00D2FF;
            border-radius: 50%;
            margin-right: 10px;
        }

        .info-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
            gap: 15px;
        }

        .info-item {
            margin-bottom: 8px;
            font-size: 14px;
            display: flex;
        }

        .info-label {
            font-weight: 600;
            color: #2d3748;
            min-width: 120px;
        }

        .info-value {
            color: #4a5568;
        }

        table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 20px;
            background: white;
            border-radius: 8px;
            overflow: hidden;
            box-shadow: 0 2px 4px rgba(0,0,0,0.1);
            margin-bottom: 20px;
            border: 1px solid #333;
        }

        th {
            background: linear-gradient(135deg, #e0f2fe, #b3e5fc);
            font-weight: bold;
            padding: 15px;
            text-align: left;
            border-bottom: 2px solid #00D2FF;
            font-size: 14px;
            color: #01579b;
        }

        td {
            padding: 12px 15px;
            border-bottom: 1px solid #e5e7eb;
            font-size: 14px;
        }

        tr:nth-child(even) {
            background-color: #f8fafc;
        }

        .text-right {
            text-align: right;
        }

        .text-center {
            text-align: center;
        }

        .total-section {
            background: linear-gradient(135deg, #00D2FF, #004466);
            color: white;
            padding: 20px;
            border-radius: 10px;
            margin: 30px 0;
            text-align: center;
        }

        .total-amount {
            font-size: 24px;
            font-weight: bold;
            margin-top: 10px;
        }

        .address-section {
            background: #fff5f5;
            border-left: 4px solid #f56565;
            padding: 20px;
            margin: 20px 0;
            border-radius: 0 8px 8px 0;
        }

        .footer {
            text-align: center;
            margin-top: 50px;
            padding-top: 30px;
            border-top: 2px solid #00D2FF;
            color: #718096;
            font-size: 12px;
        }

        .company-details {
            font-size: 12px;
            color: #718096;
            margin-top: 5px;
        }
        </style>
    </head>
    <body>
        <div class="container">
        <!-- Header -->
        <div class="header">
            <div class="company-info">
                <div class="company-name">${empresa?.nombre || 'SABROSO'}</div>
                <div class="company-tagline">Restaurante & Delivery</div>
                <div class="company-details">
                    🏢 ${empresa?.razonSocial || 'Sabroso S.A.'}<br>
                    📍 ${domicilioSucursal ? `${domicilioSucursal.calle} ${domicilioSucursal.numero}, ${domicilioSucursal.localidad}` : 'Buenos Aires, Argentina'}<br>
                    📞 ${empresa?.telefono || 'Tel: (011) 1234-5678'}<br>
                    ✉️ ${empresa?.email || 'info@sabroso.com'}<br>
                    🌐 ${empresa?.sitioWeb || 'www.sabroso.com'}
                </div>
            </div>
            <div class="invoice-box">
                <div class="invoice-title">FACTURA</div>
                <div class="invoice-number">#${factura.id.substring(0, 8).toUpperCase()}</div>
                <div class="invoice-date">Fecha: ${fechaFacturacion}</div>
                <div class="invoice-date">Estado: ${factura.estado.toUpperCase()}</div>
            </div>
        </div>

        <!-- Información de la Sucursal -->
        ${
          sucursal
            ? `
        <div class="section">
            <div class="section-title">📍 INFORMACIÓN DE LA SUCURSAL</div>
            <div class="info-grid">
                <div>
                    <div class="info-item">
                        <span class="info-label">Sucursal:</span>
                        <span class="info-value">${sucursal.nombre}</span>
                    </div>
                    <div class="info-item">
                        <span class="info-label">Horario:</span>
                        <span class="info-value">${sucursal.horarioApertura} - ${sucursal.horarioCierre}</span>
                    </div>
                </div>
                ${
                  domicilioSucursal
                    ? `
                <div>
                    <div class="info-item">
                        <span class="info-label">Dirección:</span>
                        <span class="info-value">${domicilioSucursal.calle} ${domicilioSucursal.numero}</span>
                    </div>
                    <div class="info-item">
                        <span class="info-label">Localidad:</span>
                        <span class="info-value">${domicilioSucursal.localidad} (CP: ${domicilioSucursal.codigoPostal})</span>
                    </div>
                </div>
                `
                    : ''
                }
            </div>
        </div>
        `
            : ''
        }

        <!-- Información del Cliente -->
        <div class="section">
            <div class="section-title">👤 INFORMACIÓN DEL CLIENTE</div>
            ${
              cliente
                ? `
                <div class="info-grid">
                    <div>
                        <div class="info-item">
                            <span class="info-label">Nombre:</span>
                            <span class="info-value">${cliente.nombre} ${cliente.apellido || ''}</span>
                        </div>
                        <div class="info-item">
                            <span class="info-label">ID Cliente:</span>
                            <span class="info-value">#${cliente.id.substring(0, 8).toUpperCase()}</span>
                        </div>
                    </div>
                    <div>
                        ${
                          cliente.email
                            ? `
                        <div class="info-item">
                            <span class="info-label">Email:</span>
                            <span class="info-value">${cliente.email}</span>
                        </div>
                        `
                            : ''
                        }
                        ${
                          cliente.telefono
                            ? `
                        <div class="info-item">
                            <span class="info-label">Teléfono:</span>
                            <span class="info-value">${cliente.telefono}</span>
                        </div>
                        `
                            : ''
                        }
                    </div>
                </div>
            `
                : '<div class="info-item">No disponible</div>'
            }
        </div>

        <!-- Información del Pedido -->
        <div class="section">
            <div class="section-title">📦 INFORMACIÓN DEL PEDIDO</div>
            ${
              pedido
                ? `
                <div class="info-grid">
                    <div>
                        <div class="info-item">
                            <span class="info-label">Pedido ID:</span>
                            <span class="info-value">#${pedido.id.substring(0, 8).toUpperCase()}</span>
                        </div>
                        <div class="info-item">
                            <span class="info-label">Fecha Pedido:</span>
                            <span class="info-value">${new Date(pedido.fechaPedido).toLocaleDateString('es-AR')}</span>
                        </div>
                    </div>
                    <div>
                        <div class="info-item">
                            <span class="info-label">Tipo:</span>
                            <span class="info-value">${pedido.tipoEnvio === 'DELIVERY' ? '🚚 Delivery' : '🏪 Retiro en Local'}</span>
                        </div>
                        <div class="info-item">
                            <span class="info-label">Estado:</span>
                            <span class="info-value">${pedido.estado.replace('_', ' ')}</span>
                        </div>
                    </div>
                </div>
            `
                : '<div class="info-item">No disponible</div>'
            }
        </div>

        <!-- Información de Pago -->
        <div class="section">
            <div class="section-title">💳 INFORMACIÓN DE PAGO</div>
            <div class="info-grid">
                <div>
                    <div class="info-item">
                        <span class="info-label">Forma de Pago:</span>
                        <span class="info-value">${factura.formaPago.replace('_', ' ')}</span>
                    </div>
                </div>
                ${
                  factura.mpPaymentId || factura.mpPaymentType
                    ? `
                <div>
                    ${
                      factura.mpPaymentId
                        ? `
                    <div class="info-item">
                        <span class="info-label">ID Pago MP:</span>
                        <span class="info-value">${factura.mpPaymentId}</span>
                    </div>
                    `
                        : ''
                    }
                    ${
                      factura.mpPaymentType
                        ? `
                    <div class="info-item">
                        <span class="info-label">Tipo de Pago:</span>
                        <span class="info-value">${factura.mpPaymentType}</span>
                    </div>
                    `
                        : ''
                    }
                </div>
                `
                    : ''
                }
            </div>
        </div>

        <!-- Productos/Servicios -->
        ${
          pedido?.detallesPedido && pedido.detallesPedido.length > 0
            ? `
            <div class="section">
                <div class="section-title">🍽️ PRODUCTOS/SERVICIOS</div>
                <table>
                    <thead>
                        <tr>
                            <th>Producto/Servicio</th>
                            <th class="text-center">Cantidad</th>
                            <th class="text-right">Precio Unitario</th>
                            <th class="text-right">Subtotal</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${pedido.detallesPedido
                          .map((detalle) => {
                            const articulo =
                              detalle.articuloManufacturado ||
                              detalle.articuloInsumo;
                            const precioUnitario =
                              detalle.articuloManufacturado?.precioVenta ||
                              detalle.articuloInsumo?.precioVenta ||
                              0;
                            const subtotalFormatted = new Intl.NumberFormat(
                              'es-AR',
                              { style: 'currency', currency: 'ARS' },
                            ).format(detalle.subtotal);
                            const precioFormatted = new Intl.NumberFormat(
                              'es-AR',
                              { style: 'currency', currency: 'ARS' },
                            ).format(precioUnitario);

                            return `
                                <tr>
                                    <td>
                                        <strong>${articulo?.denominacion || 'Producto no especificado'}</strong>
                                        ${detalle.articuloManufacturado?.descripcion ? `<br><small style="color: #718096; font-style: italic;">${detalle.articuloManufacturado.descripcion}</small>` : ''}
                                    </td>
                                    <td class="text-center"><strong>${detalle.cantidad}</strong></td>
                                    <td class="text-right">${precioFormatted}</td>
                                    <td class="text-right"><strong>${subtotalFormatted}</strong></td>
                                </tr>
                            `;
                          })
                          .join('')}
                    </tbody>
                </table>
            </div>
            `
            : ''
        }

            <!-- Totales -->
            <div class="total-section">
                <div style="font-size: 18px; margin-bottom: 10px;">💰 TOTAL FACTURADO</div>
                <div class="total-amount">${totalVenta}</div>
            </div>

            <!-- Dirección de Entrega -->
            ${
              pedido?.domicilioEntrega && pedido.tipoEnvio === 'DELIVERY'
                ? `
                <div class="address-section">
                    <div class="section-title">🚚 DIRECCIÓN DE ENTREGA</div>
                    <div style="font-size: 14px; line-height: 1.6;">
                        <strong>${pedido.domicilioEntrega.calle} ${pedido.domicilioEntrega.numero}</strong>
                        ${pedido.domicilioEntrega.pisoDpto ? `, Piso ${pedido.domicilioEntrega.pisoDpto}` : ''}
                        ${pedido.domicilioEntrega.numeroDpto ? `, Depto ${pedido.domicilioEntrega.numeroDpto}` : ''}
                        <br>
                        ${pedido.domicilioEntrega.localidad}
                        ${pedido.domicilioEntrega.codigoPostal ? ` (CP: ${pedido.domicilioEntrega.codigoPostal})` : ''}
                    </div>
                </div>
            `
                : ''
            }

            <!-- Footer -->
            <div class="footer">
                <div style="color: #00D2FF; font-weight: bold; font-size: 14px; margin-bottom: 10px;">
                    ¡Gracias por elegirnos! | ${empresa?.nombre || 'SABROSO'} - ${new Date().getFullYear()}
                </div>
                <div>Este documento es una representación impresa de una factura electrónica</div>
                <div style="margin-top: 10px; font-size: 11px;">
                    Generado el: ${new Date().toLocaleString('es-AR')} | Sistema de Facturación ${empresa?.nombre || 'SABROSO'}
                </div>
            </div>
        </div>
    </body>
    </html>
    `;
  }

  /**
   * Cerrar browser al destruir el servicio
   */
  async onModuleDestroy() {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
    }
  }
}
