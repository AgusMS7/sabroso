import { Injectable } from '@nestjs/common';
import { PdfFacturaData } from '../util/pdf-factura.types';

@Injectable()
export class SimplePdfService {
  /**
   * Generar PDF simple de factura (fallback)
   */
  generateSimpleFacturaPdf(facturaData: PdfFacturaData): Buffer {
    try {
      console.log(
        '📄 Simple PDF Service - Generando PDF simple para factura:',
        facturaData.id,
      );

      // Crear un PDF simple como texto plano (fallback)
      const pdfContent = this.generateSimpleFacturaText(facturaData);

      // Por ahora retornamos el contenido como texto convertido a buffer
      // En producción deberías usar una librería como PDFKit o jsPDF
      const textBuffer = Buffer.from(pdfContent, 'utf-8');

      console.log('✅ Simple PDF Service - PDF simple generado');
      return textBuffer;
    } catch (error) {
      console.error('❌ Simple PDF Service - Error:', error);
      throw new Error(
        `Error generando PDF simple: ${(error as Error).message}`,
      );
    }
  }

  /**
   * Generar contenido de texto para factura
   */
  private generateSimpleFacturaText(factura: PdfFacturaData): string {
    const fechaFacturacion = new Date(
      factura.fechaFacturacion,
    ).toLocaleDateString('es-AR');
    const totalVenta = new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency: 'ARS',
    }).format(factura.totalVenta);

    const cliente = factura.pedido?.cliente || factura.cliente;
    const pedido = factura.pedido;
    const empresa =
      factura.pedido?.sucursal?.empresa || factura.sucursal?.empresa;
    const sucursal = factura.pedido?.sucursal || factura.sucursal;
    const domicilioSucursal = sucursal?.domicilios?.[0];

    return `
===============================================
           ${empresa?.nombre || 'SABROSO'}
         ${empresa?.razonSocial || 'Sabroso S.A.'}
         Restaurante & Delivery
===============================================
📍 ${domicilioSucursal ? `${domicilioSucursal.calle} ${domicilioSucursal.numero}, ${domicilioSucursal.localidad}` : 'Buenos Aires, Argentina'}
📞 ${empresa?.telefono || 'Tel: (011) 1234-5678'}
✉️ ${empresa?.email || 'info@sabroso.com'}
🌐 ${empresa?.sitioWeb || 'www.sabroso.com'}
===============================================

FACTURA: #${factura.id.substring(0, 8).toUpperCase()}
Fecha: ${fechaFacturacion}
Estado: ${factura.estado.toUpperCase()}

${
  sucursal
    ? `
-----------------------------------------------
📍 INFORMACIÓN DE LA SUCURSAL
-----------------------------------------------
Sucursal: ${sucursal.nombre}
Horario: ${sucursal.horarioApertura} - ${sucursal.horarioCierre}
${
  domicilioSucursal
    ? `Dirección: ${domicilioSucursal.calle} ${domicilioSucursal.numero}
Localidad: ${domicilioSucursal.localidad} (CP: ${domicilioSucursal.codigoPostal})`
    : ''
}
`
    : ''
}

-----------------------------------------------
👤 INFORMACIÓN DEL CLIENTE
-----------------------------------------------
${
  cliente
    ? `
Nombre: ${cliente.nombre} ${cliente.apellido || ''}
${cliente.email ? `Email: ${cliente.email}` : ''}
${cliente.telefono ? `Teléfono: ${cliente.telefono}` : ''}
ID Cliente: #${cliente.id.substring(0, 8).toUpperCase()}
`
    : 'Información del cliente no disponible'
}

-----------------------------------------------
📦 INFORMACIÓN DEL PEDIDO
-----------------------------------------------
${
  pedido
    ? `
Pedido ID: #${pedido.id.substring(0, 8).toUpperCase()}
Fecha Pedido: ${new Date(pedido.fechaPedido).toLocaleDateString('es-AR')}
Tipo: ${pedido.tipoEnvio === 'DELIVERY' ? '🚚 Delivery' : '🏪 Retiro en Local'}
Estado: ${pedido.estado.replace('_', ' ')}
`
    : 'Información del pedido no disponible'
}

-----------------------------------------------
💳 INFORMACIÓN DE PAGO
-----------------------------------------------
Forma de Pago: ${factura.formaPago.replace('_', ' ')}
${factura.mpPaymentId ? `ID Pago MercadoPago: ${factura.mpPaymentId}` : ''}
${factura.mpPaymentType ? `Tipo de Pago MP: ${factura.mpPaymentType}` : ''}

-----------------------------------------------
🍽️ PRODUCTOS/SERVICIOS
-----------------------------------------------
${
  pedido?.detallesPedido && pedido.detallesPedido.length > 0
    ? pedido.detallesPedido
        .map((detalle) => {
          const articulo =
            detalle.articuloManufacturado || detalle.articuloInsumo;
          const precioUnitario =
            detalle.articuloManufacturado?.precioVenta ||
            detalle.articuloInsumo?.precioVenta ||
            0;
          const subtotalFormatted = new Intl.NumberFormat('es-AR', {
            style: 'currency',
            currency: 'ARS',
          }).format(detalle.subtotal);
          const precioFormatted = new Intl.NumberFormat('es-AR', {
            style: 'currency',
            currency: 'ARS',
          }).format(precioUnitario);

          return `${articulo?.denominacion || 'Producto no especificado'}
Cantidad: ${detalle.cantidad} | Precio Unit.: ${precioFormatted}
Subtotal: ${subtotalFormatted}
${detalle.articuloManufacturado?.descripcion ? `Descripción: ${detalle.articuloManufacturado.descripcion}` : ''}
`;
        })
        .join('\n-----------------------------------------------\n')
    : factura.detallesFactura && factura.detallesFactura.length > 0
      ? factura.detallesFactura
          .map((detalle) => {
            const subtotalFormatted = new Intl.NumberFormat('es-AR', {
              style: 'currency',
              currency: 'ARS',
            }).format(detalle.subtotal);
            const precioFormatted = new Intl.NumberFormat('es-AR', {
              style: 'currency',
              currency: 'ARS',
            }).format(detalle.precioUnitario);

            return `${detalle.descripcionArticulo}
Cantidad: ${detalle.cantidad} | Precio Unit.: ${precioFormatted}
Subtotal: ${subtotalFormatted}`;
          })
          .join('\n-----------------------------------------------\n')
      : 'No hay productos registrados'
}

===============================================
💰 TOTAL FACTURADO: ${totalVenta}
===============================================

${
  pedido?.domicilioEntrega && pedido.tipoEnvio === 'DELIVERY'
    ? `
-----------------------------------------------
🚚 DIRECCIÓN DE ENTREGA
-----------------------------------------------
${pedido.domicilioEntrega.calle} ${pedido.domicilioEntrega.numero}
${pedido.domicilioEntrega.pisoDpto ? `Piso ${pedido.domicilioEntrega.pisoDpto}` : ''}
${pedido.domicilioEntrega.numeroDpto ? `Depto ${pedido.domicilioEntrega.numeroDpto}` : ''}
${pedido.domicilioEntrega.localidad}
${pedido.domicilioEntrega.codigoPostal ? `CP: ${pedido.domicilioEntrega.codigoPostal}` : ''}
`
    : ''
}

===============================================
¡Gracias por elegirnos!
${empresa?.nombre || 'SABROSO'} - ${new Date().getFullYear()}
===============================================
Este documento es una representación de una
factura electrónica

Generado el: ${new Date().toLocaleString('es-AR')}
Sistema de Facturación ${empresa?.nombre || 'SABROSO'}
===============================================
    `;
  }
}
