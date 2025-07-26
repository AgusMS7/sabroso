import { Injectable } from '@nestjs/common';
import * as PDFDocument from 'pdfkit';

@Injectable()
export class ReliablePdfService {
  
  /**
   * Generar PDF confiable de factura usando PDFKit
   */
  async generateFacturaPdf(facturaData: any): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      try {
        console.log('📄 Reliable PDF Service - Generando PDF para factura:', facturaData.id);
        
        // Crear nuevo documento PDF
        const doc = new PDFDocument({
          margin: 50,
          size: 'A4'
        });

        // Array para almacenar los chunks del PDF
        const chunks: Buffer[] = [];

        // Capturar los datos del PDF
        doc.on('data', (chunk) => {
          chunks.push(chunk);
        });

        // Cuando termina, resolver con el buffer completo
        doc.on('end', () => {
          const pdfBuffer = Buffer.concat(chunks);
          console.log('✅ Reliable PDF Service - PDF generado, tamaño:', pdfBuffer.length);
          resolve(pdfBuffer);
        });

        // Error handling
        doc.on('error', (error) => {
          console.error('❌ Reliable PDF Service - Error:', error);
          reject(error);
        });

        // Generar contenido del PDF
        this.generatePdfContent(doc, facturaData);

        // Finalizar el documento
        doc.end();

      } catch (error) {
        console.error('❌ Reliable PDF Service - Error generando PDF:', error);
        reject(error);
      }
    });
  }

  /**
   * Generar contenido del PDF
   */
  private generatePdfContent(doc: PDFKit.PDFDocument, factura: any): void {
    const fechaFacturacion = new Date(factura.fechaFacturacion).toLocaleDateString('es-AR');
    const totalVenta = new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency: 'ARS'
    }).format(factura.totalVenta);

    const cliente = factura.pedido?.cliente || factura.cliente;
    const pedido = factura.pedido;

    // Header - Logo y Empresa
    doc.fontSize(28).fillColor('#00D2FF').text('SABROSO', 50, 50);
    doc.fontSize(14).fillColor('#666').text('Restaurante & Delivery', 50, 85);
    doc.fontSize(11).fillColor('#666').text('🏢 Buenos Aires, Argentina', 50, 105);
    doc.fontSize(11).fillColor('#666').text('📞 Tel: (011) 1234-5678', 50, 120);
    doc.fontSize(11).fillColor('#666').text('✉️ info@sabroso.com.ar', 50, 135);

    // Box para el título de factura
    doc.rect(380, 45, 170, 80).fillAndStroke('#00D2FF', '#004466');
    doc.fontSize(22).fillColor('white').text('FACTURA', 420, 60);
    doc.fontSize(14).fillColor('white').text(`#${factura.id.substring(0, 8).toUpperCase()}`, 390, 85);
    doc.fontSize(10).fillColor('white').text(`Fecha: ${fechaFacturacion}`, 390, 105);
    doc.fontSize(10).fillColor('white').text(`Estado: ${factura.estado.toUpperCase()}`, 390, 115);

    // Línea separadora decorativa
    doc.moveTo(50, 150).lineTo(550, 150).lineWidth(2).stroke('#00D2FF');

    let currentY = 170;

    // Información del Cliente con fondo
    doc.rect(50, currentY - 5, 500, 20).fill('#f0f9ff');
    doc.fontSize(14).fillColor('#0369a1').text('👤 INFORMACIÓN DEL CLIENTE', 55, currentY);
    currentY += 25;
    
    if (cliente) {
      doc.fontSize(11).fillColor('black');
      doc.text(`Nombre: ${cliente.nombre} ${cliente.apellido || ''}`, 50, currentY);
      currentY += 15;
      
      if (cliente.email) {
        doc.text(`Email: ${cliente.email}`, 50, currentY);
        currentY += 15;
      }
      
      if (cliente.telefono) {
        doc.text(`Teléfono: ${cliente.telefono}`, 50, currentY);
        currentY += 15;
      }
      
      doc.text(`ID Cliente: ${cliente.id.substring(0, 8).toUpperCase()}`, 50, currentY);
      currentY += 15;
    } else {
      doc.fontSize(11).text('Información del cliente no disponible', 50, currentY);
      currentY += 15;
    }

    currentY += 15;

    // Información del Pedido con fondo
    doc.rect(50, currentY - 5, 500, 20).fill('#f0f9ff');
    doc.fontSize(14).fillColor('#0369a1').text('📦 INFORMACIÓN DEL PEDIDO', 55, currentY);
    currentY += 25;
    
    if (pedido) {
      doc.fontSize(11).fillColor('black');
      doc.text(`Pedido ID: #${pedido.id.substring(0, 8).toUpperCase()}`, 50, currentY);
      currentY += 15;
      
      doc.text(`Fecha Pedido: ${new Date(pedido.fechaPedido).toLocaleDateString('es-AR')}`, 50, currentY);
      currentY += 15;
      
      doc.text(`Tipo: ${pedido.tipoEnvio === 'DELIVERY' ? 'Delivery' : 'Retiro en Local'}`, 50, currentY);
      currentY += 15;
      
      doc.text(`Estado: ${pedido.estado.replace('_', ' ')}`, 50, currentY);
      currentY += 15;
    } else {
      doc.fontSize(11).text('Información del pedido no disponible', 50, currentY);
      currentY += 15;
    }

    currentY += 15;

    // Información de Pago con fondo
    doc.rect(50, currentY - 5, 500, 20).fill('#f0f9ff');
    doc.fontSize(14).fillColor('#0369a1').text('💳 INFORMACIÓN DE PAGO', 55, currentY);
    currentY += 25;
    
    doc.fontSize(11).fillColor('black');
    doc.text(`Forma de Pago: ${factura.formaPago.replace('_', ' ')}`, 50, currentY);
    currentY += 15;
    
    if (factura.mpPaymentId) {
      doc.text(`ID Pago MercadoPago: ${factura.mpPaymentId}`, 50, currentY);
      currentY += 15;
    }
    
    if (factura.mpPaymentType) {
      doc.text(`Tipo de Pago MP: ${factura.mpPaymentType}`, 50, currentY);
      currentY += 15;
    }

    currentY += 20;

    // Productos/Servicios
    if (pedido?.detallesPedido && pedido.detallesPedido.length > 0) {
      // Header de productos con fondo
      doc.rect(50, currentY - 5, 500, 20).fill('#f0f9ff');
      doc.fontSize(14).fillColor('#0369a1').text('🍽️ PRODUCTOS/SERVICIOS', 55, currentY);
      currentY += 30;

      // Headers de tabla con fondo
      doc.rect(50, currentY - 5, 500, 20).fill('#e0f2fe');
      doc.fontSize(11).fillColor('#01579b');
      doc.text('Producto/Servicio', 55, currentY);
      doc.text('Cant.', 340, currentY);
      doc.text('Precio Unit.', 390, currentY);
      doc.text('Subtotal', 470, currentY);

      currentY += 20;

      // Línea separadora
      doc.moveTo(50, currentY).lineTo(550, currentY).lineWidth(1).stroke('#00D2FF');
      currentY += 10;

      // Productos
      pedido.detallesPedido.forEach(detalle => {
        const articulo = detalle.articuloManufacturado || detalle.articuloInsumo;
        const precioUnitario = detalle.articuloManufacturado?.precioVenta || detalle.articuloInsumo?.precioVenta || 0;
        const subtotalFormatted = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' }).format(detalle.subtotal);
        const precioFormatted = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' }).format(precioUnitario);
        
        // Verificar si necesitamos nueva página
        if (currentY > 700) {
          doc.addPage();
          currentY = 50;
        }
        
        // Fila alternada de color
        if (pedido.detallesPedido.indexOf(detalle) % 2 === 0) {
          doc.rect(50, currentY - 3, 500, 25).fill('#f8fafc');
        }

        doc.fontSize(10).fillColor('black');
        doc.text(articulo?.denominacion || 'Producto no especificado', 55, currentY, { width: 270 });
        doc.text(detalle.cantidad.toString(), 340, currentY, { width: 40, align: 'center' });
        doc.text(precioFormatted, 380, currentY, { width: 80, align: 'right' });
        doc.text(subtotalFormatted, 470, currentY, { width: 80, align: 'right' });

        currentY += 22;
        
        if (detalle.articuloManufacturado?.descripcion) {
          doc.fontSize(8).fillColor('#666');
          doc.text(detalle.articuloManufacturado.descripcion, 70, currentY, { width: 260 });
          doc.fillColor('black');
          currentY += 15;
        }
      });

      currentY += 20;
    }

    // Total con fondo destacado
    doc.moveTo(50, currentY).lineTo(550, currentY).lineWidth(2).stroke('#00D2FF');
    currentY += 10;

    doc.rect(300, currentY - 5, 250, 30).fill('#e0f2fe');
    doc.fontSize(14).fillColor('#01579b');
    doc.text('TOTAL FACTURADO:', 310, currentY + 5);
    doc.fontSize(16).fillColor('#00695c');
    doc.text(totalVenta, 460, currentY + 5, { width: 80, align: 'right' });

    currentY += 40;

    // Dirección de entrega (si es delivery)
    if (pedido?.domicilioEntrega && pedido.tipoEnvio === 'DELIVERY') {
      // Header de dirección con fondo
      doc.rect(50, currentY - 5, 500, 20).fill('#f0f9ff');
      doc.fontSize(14).fillColor('#0369a1').text('🚚 DIRECCIÓN DE ENTREGA', 55, currentY);
      currentY += 25;
      
      doc.fontSize(10).fillColor('black');
      const direccion = `${pedido.domicilioEntrega.calle} ${pedido.domicilioEntrega.numero}${pedido.domicilioEntrega.pisoDpto ? `, Piso ${pedido.domicilioEntrega.pisoDpto}` : ''}${pedido.domicilioEntrega.numeroDpto ? `, Depto ${pedido.domicilioEntrega.numeroDpto}` : ''}`;
      doc.text(direccion, 50, currentY);
      currentY += 15;
      
      const localidad = `${pedido.domicilioEntrega.localidad}${pedido.domicilioEntrega.codigoPostal ? ` (CP: ${pedido.domicilioEntrega.codigoPostal})` : ''}`;
      doc.text(localidad, 50, currentY);
      currentY += 30;
    }

    // Footer con línea separadora
    const footerY = doc.page.height - 110;
    doc.moveTo(50, footerY - 20).lineTo(550, footerY - 20).lineWidth(1).stroke('#00D2FF');

    doc.fontSize(12).fillColor('#00D2FF');
    doc.text('Gracias por su compra | SABROSO - 2025', 50, footerY, { align: 'center', width: 500 });
    doc.fontSize(9).fillColor('#666');
    doc.text('Este documento es una representación impresa de una factura electrónica', 50, footerY + 15, { align: 'center', width: 500 });
    doc.text(`Generado el: ${new Date().toLocaleString('es-AR')}`, 50, footerY + 28, { align: 'center', width: 500 });
  }
}
