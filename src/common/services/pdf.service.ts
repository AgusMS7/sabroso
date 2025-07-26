import { Injectable } from '@nestjs/common';
import * as puppeteer from 'puppeteer';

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
            '--disable-renderer-backgrounding'
          ],
          timeout: 60000
        });

        console.log('✅ PDF Service - Browser inicializado correctamente');
      }
      return this.browser;
    } catch (error) {
      console.error('❌ PDF Service - Error inicializando browser:', error);
      throw new Error(`Error al inicializar browser: ${error.message}`);
    }
  }

  /**
   * Generar PDF de factura
   */
  async generateFacturaPdf(facturaData: any): Promise<Buffer> {
    let browser: puppeteer.Browser | null = null;
    let page: puppeteer.Page | null = null;

    try {
      console.log('🔧 PDF Service - Iniciando generación de PDF para factura:', facturaData.id);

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
      console.log('✅ PDF Service - HTML generado, longitud:', htmlContent.length);

      // Configurar el HTML en la página
      console.log('🔧 PDF Service - Configurando contenido HTML...');
      await page.setContent(htmlContent, {
        waitUntil: 'load',
        timeout: 10000
      });

      // Esperar un poco más para asegurar que todo esté renderizado
      await new Promise(resolve => setTimeout(resolve, 1000));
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
        }
      });
      console.log('✅ PDF Service - PDF generado, tamaño:', pdfBuffer.length);

      // Validar que el PDF no esté vacío
      if (!pdfBuffer || pdfBuffer.length === 0) {
        throw new Error('PDF generado está vacío');
      }

      return Buffer.from(pdfBuffer);
    } catch (error) {
      console.error('❌ PDF Service - Error generando PDF:', error);
      console.error('❌ PDF Service - Stack trace:', error.stack);

      // Más información de debug
      if (error.message.includes('Target closed')) {
        console.error('❌ PDF Service - El browser se cerró inesperadamente');
      } else if (error.message.includes('timeout')) {
        console.error('❌ PDF Service - Timeout al generar PDF');
      }

      throw new Error(`Error al generar PDF: ${error.message}`);
    } finally {
      if (page) {
        try {
          await page.close();
          console.log('✅ PDF Service - Página cerrada');
        } catch (closeError) {
          console.error('⚠��� PDF Service - Error cerrando página:', closeError);
        }
      }
      // No cerrar el browser para reutilizarlo
    }
  }

  /**
   * Generar HTML template para factura
   */
  private generateFacturaHtml(factura: any): string {
    const fechaFacturacion = new Date(factura.fechaFacturacion).toLocaleDateString('es-AR');
    const totalVenta = new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency: 'ARS'
    }).format(factura.totalVenta);

    // Obtener información del cliente y pedido
    const cliente = factura.pedido?.cliente || factura.cliente;
    const pedido = factura.pedido;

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
            font-family: Arial, sans-serif;
            line-height: 1.4;
            color: #333;
            background: white;
            padding: 20px;
        }

        .container {
            max-width: 100%;
            width: 100%;
        }
            
        .header {
            margin-bottom: 30px;
            border-bottom: 2px solid #333;
            padding-bottom: 20px;
        }

        .company-name {
            font-size: 24px;
            font-weight: bold;
            color: #333;
            margin-bottom: 10px;
        }

        .invoice-title {
            font-size: 20px;
            font-weight: bold;
            margin: 10px 0;
        }

        .invoice-number {
            font-size: 16px;
            font-weight: bold;
            margin-bottom: 10px;
        }
            
        .section {
            margin-bottom: 25px;
        }

        .section-title {
            font-size: 16px;
            font-weight: bold;
            margin-bottom: 10px;
            border-bottom: 1px solid #ccc;
            padding-bottom: 5px;
        }

        .info-item {
            margin-bottom: 5px;
            font-size: 14px;
        }

        .info-label {
            font-weight: bold;
        }
            
        table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 20px;
            border: 1px solid #333;
        }

        th {
            background-color: #f0f0f0;
            font-weight: bold;
            padding: 10px;
            text-align: left;
            border-bottom: 1px solid #333;
            font-size: 14px;
        }

        td {
            padding: 10px;
            border-bottom: 1px solid #ccc;
            font-size: 14px;
        }

        .text-right {
            text-align: right;
        }

        .text-center {
            text-align: center;
        }
            
            .total-section {
                display: flex;
                justify-content: flex-end;
                margin-bottom: 30px;
            }
            
            .total-table {
                border-collapse: collapse;
                min-width: 300px;
            }
            
            .total-table td {
                padding: 8px 12px;
                border-bottom: 1px solid #e5e7eb;
                font-size: 14px;
            }
            
            .total-label {
                font-weight: bold;
                color: #4b5563;
                text-align: right;
            }
            
            .total-amount {
                text-align: right;
                font-weight: bold;
            }
            
            .final-total {
                background-color: #2563eb;
                color: white;
                font-size: 18px;
                font-weight: bold;
            }
            
            .payment-info {
                background-color: #f0f9ff;
                border: 1px solid #0ea5e9;
                border-radius: 8px;
                padding: 15px;
                margin-bottom: 20px;
            }
            
            .payment-title {
                font-weight: bold;
                color: #0369a1;
                margin-bottom: 8px;
            }
            
            .estado-badge {
                display: inline-block;
                padding: 6px 12px;
                border-radius: 20px;
                font-size: 12px;
                font-weight: bold;
                text-transform: uppercase;
            }
            
            .estado-pagada {
                background-color: #dcfce7;
                color: #166534;
            }
            
            .estado-pendiente {
                background-color: #fef3c7;
                color: #92400e;
            }
            
            .estado-anulada {
                background-color: #fee2e2;
                color: #991b1b;
            }
            
            .footer {
                text-align: center;
                margin-top: 40px;
                padding-top: 20px;
                border-top: 1px solid #e5e7eb;
                color: #6b7280;
                font-size: 12px;
            }
        </style>
    </head>
    <body>
        <div class="container">
        <!-- Header -->
        <div class="header">
            <div class="company-name">BUEN SABOR</div>
            <div>Restaurante & Delivery - Buenos Aires, Argentina - Tel: (011) 1234-5678</div>
            <br>
            <div class="invoice-title">FACTURA</div>
            <div class="invoice-number">#${factura.id.substring(0, 8).toUpperCase()}</div>
            <div><strong>Fecha:</strong> ${fechaFacturacion}</div>
            <div><strong>Estado:</strong> ${factura.estado.toUpperCase()}</div>
        </div>

        <!-- Información del Cliente -->
        <div class="section">
            <div class="section-title">INFORMACIÓN DEL CLIENTE</div>
            ${cliente ? `
                <div class="info-item"><span class="info-label">Nombre:</span> ${cliente.nombre} ${cliente.apellido || ''}</div>
                ${cliente.email ? `<div class="info-item"><span class="info-label">Email:</span> ${cliente.email}</div>` : ''}
                ${cliente.telefono ? `<div class="info-item"><span class="info-label">Teléfono:</span> ${cliente.telefono}</div>` : ''}
                <div class="info-item"><span class="info-label">ID Cliente:</span> ${cliente.id.substring(0, 8).toUpperCase()}</div>
            ` : '<div class="info-item">No disponible</div>'}
        </div>

        <!-- Información del Pedido -->
        <div class="section">
            <div class="section-title">INFORMACIÓN DEL PEDIDO</div>
            ${pedido ? `
                <div class="info-item"><span class="info-label">Pedido ID:</span> #${pedido.id.substring(0, 8).toUpperCase()}</div>
                <div class="info-item"><span class="info-label">Fecha Pedido:</span> ${new Date(pedido.fechaPedido).toLocaleDateString('es-AR')}</div>
                <div class="info-item"><span class="info-label">Tipo:</span> ${pedido.tipoEnvio === 'DELIVERY' ? 'Delivery' : 'Retiro en Local'}</div>
                <div class="info-item"><span class="info-label">Estado:</span> ${pedido.estado.replace('_', ' ')}</div>
            ` : '<div class="info-item">No disponible</div>'}
        </div>

        <!-- Información de Pago -->
        <div class="section">
            <div class="section-title">INFORMACIÓN DE PAGO</div>
            <div class="info-item"><span class="info-label">Forma de Pago:</span> ${factura.formaPago.replace('_', ' ')}</div>
            ${factura.mpPaymentId ? `<div class="info-item"><span class="info-label">ID Pago MercadoPago:</span> ${factura.mpPaymentId}</div>` : ''}
            ${factura.mpPaymentType ? `<div class="info-item"><span class="info-label">Tipo de Pago MP:</span> ${factura.mpPaymentType}</div>` : ''}
        </div>

        <!-- Productos/Servicios -->
        ${pedido?.detallesPedido && pedido.detallesPedido.length > 0 ? `
            <div class="section">
                <div class="section-title">PRODUCTOS/SERVICIOS</div>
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
                        ${pedido.detallesPedido.map(detalle => {
                            const articulo = detalle.articuloManufacturado || detalle.articuloInsumo;
                            const precioUnitario = detalle.articuloManufacturado?.precioVenta || detalle.articuloInsumo?.precioVenta || 0;
                            const subtotalFormatted = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' }).format(detalle.subtotal);
                            const precioFormatted = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' }).format(precioUnitario);
                            
                            return `
                                <tr>
                                    <td>
                                        <strong>${articulo?.denominacion || 'Producto no especificado'}</strong>
                                        ${detalle.articuloManufacturado?.descripcion ? `<br><small style="color: #666;">${detalle.articuloManufacturado.descripcion}</small>` : ''}
                                    </td>
                                    <td class="text-center">${detalle.cantidad}</td>
                                    <td class="text-right">${precioFormatted}</td>
                                    <td class="text-right"><strong>${subtotalFormatted}</strong></td>
                                </tr>
                            `;
                        }).join('')}
                    </tbody>
                </table>
            ` : factura.detallesFactura && factura.detallesFactura.length > 0 ? `
                <table class="items-table">
                    <thead>
                        <tr>
                            <th>Descripción</th>
                            <th class="text-center">Cantidad</th>
                            <th class="text-right">Precio Unitario</th>
                            <th class="text-right">Subtotal</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${factura.detallesFactura.map(detalle => {
                            const subtotalFormatted = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' }).format(detalle.subtotal);
                            const precioFormatted = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' }).format(detalle.precioUnitario);
                            
                            return `
                                <tr>
                                    <td><strong>${detalle.descripcionArticulo}</strong></td>
                                    <td class="text-center">${detalle.cantidad}</td>
                                    <td class="text-right">${precioFormatted}</td>
                                    <td class="text-right"><strong>${subtotalFormatted}</strong></td>
                                </tr>
                            `;
                        }).join('')}
                    </tbody>
                </table>
            ` : ''}

            <!-- Totales -->
            <div class="total-section">
                <table class="total-table">
                    <tr class="final-total">
                        <td class="total-label">TOTAL FACTURADO:</td>
                        <td class="total-amount">${totalVenta}</td>
                    </tr>
                </table>
            </div>

            <!-- Dirección de Entrega -->
            ${pedido?.domicilioEntrega && pedido.tipoEnvio === 'DELIVERY' ? `
                <div class="payment-info">
                    <div class="payment-title">Dirección de Entrega</div>
                    <div>
                        ${pedido.domicilioEntrega.calle} ${pedido.domicilioEntrega.numero}
                        ${pedido.domicilioEntrega.pisoDpto ? `, Piso ${pedido.domicilioEntrega.pisoDpto}` : ''}
                        ${pedido.domicilioEntrega.numeroDpto ? `, Depto ${pedido.domicilioEntrega.numeroDpto}` : ''}
                        <br>
                        ${pedido.domicilioEntrega.localidad}
                        ${pedido.domicilioEntrega.codigoPostal ? ` (CP: ${pedido.domicilioEntrega.codigoPostal})` : ''}
                    </div>
                </div>
            ` : ''}

            <!-- Footer -->
            <div class="footer">
                <p>Gracias por su compra | Buen Sabor - ${new Date().getFullYear()}</p>
                <p>Este documento es una representación impresa de una factura electrónica</p>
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
