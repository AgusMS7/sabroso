import { Injectable } from '@nestjs/common';
import * as path from 'path';
import * as fs from 'fs';
import * as PDFDocument from 'pdfkit';
import { PdfFacturaData } from '../util/pdf-factura.types';

type PdfDoc = PDFKit.PDFDocument;

@Injectable()
export class ReliablePdfService {
  private readonly ONE_PAGE_MODE = true; // Forzar 1 sola hoja (resume tabla si hace falta)

  private readonly COLORS = {
    ink: '#0f172a', // texto principal
    mute: '#475569', // subtítulos
    line: '#e2e8f0', // líneas
    chipBg: '#f8fafc', // header suave
    chipInk: '#0f172a',
    secCliente: '#eff6ff',
    secPedido: '#f0f9ff',
    secPago: '#f0fdf4',
    secSucursal: '#fefce8',
    secTabla: '#f8fafc',
    accent: '#1e293b',
    totalBg: '#1e293b',
    totalInk: '#ffffff',
    zebra: '#fbfdff',
  };

  private readonly MARGIN = 28; // márgen compacto
  private readonly ROW_H = 14; // altura base de fila
  private readonly FOOTER_H = 46; // reserva para el footer

  async generateFacturaPdf(facturaData: PdfFacturaData): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      try {
        const doc = new PDFDocument({ margin: this.MARGIN, size: 'A4' });

        // Registrar fuentes personalizadas NotoSans (fallback a Helvetica)
        try {
          const possiblePaths = [
            path.resolve(__dirname, '../../assets/fonts/'),
            path.resolve(__dirname, '../../../src/assets/fonts/'),
            path.resolve(process.cwd(), 'src/assets/fonts/'),
            path.resolve(process.cwd(), 'dist/assets/fonts/'),
          ];
          let fontsPath: string | null = null;
          for (const testPath of possiblePaths) {
            const regularPath = path.join(testPath, 'NotoSans-Regular.ttf');
            if (fs.existsSync(regularPath)) {
              fontsPath = testPath;
              break;
            }
          }
          if (fontsPath) {
            doc.registerFont(
              'Regular',
              path.join(fontsPath, 'NotoSans-Regular.ttf'),
            );
            doc.registerFont('Bold', path.join(fontsPath, 'NotoSans-Bold.ttf'));
          } else {
            // usa Helvetica interna si no encuentra NotoSans
            doc.registerFont('Regular', 'Helvetica');
            doc.registerFont('Bold', 'Helvetica-Bold');
          }
        } catch {
          doc.registerFont('Regular', 'Helvetica');
          doc.registerFont('Bold', 'Helvetica-Bold');
        }

        const chunks: Buffer[] = [];
        doc.on('data', (c) => chunks.push(c as Buffer));
        doc.on('end', () => resolve(Buffer.concat(chunks)));
        doc.on('error', (e) =>
          reject(e instanceof Error ? e : new Error(String(e))),
        );

        this.generatePdfContent(doc, facturaData);
        doc.end();
      } catch (error) {
        reject(error instanceof Error ? error : new Error(String(error)));
      }
    });
  }

  /** ---------- HELPERS ---------- */
  private pageWidth(doc: PdfDoc) {
    return doc.page.width - this.MARGIN * 2;
  }
  private pageBottom(doc: PdfDoc) {
    return doc.page.height - this.MARGIN - this.FOOTER_H;
  }
  /** Para secciones no-tabla. En ONE_PAGE_MODE jamás agrega nueva página. */
  private ensureSpace(doc: PdfDoc, currentY: number, needed: number) {
    const bottom = this.pageBottom(doc);
    if (currentY + needed > bottom) {
      if (this.ONE_PAGE_MODE) return Math.max(this.MARGIN, bottom - needed);
      doc.addPage();
      return this.MARGIN;
    }
    return currentY;
  }
  private line(doc: PdfDoc, y: number) {
    doc.save();
    doc
      .moveTo(this.MARGIN, y)
      .lineTo(this.MARGIN + this.pageWidth(doc), y)
      .lineWidth(0.8)
      .stroke(this.COLORS.line);
    doc.restore();
  }
  private chipHeader(doc: PdfDoc, title: string, y: number, bg: string) {
    const w = this.pageWidth(doc);
    doc.save();
    doc.rect(this.MARGIN, y, w, 18).fill(bg);
    doc.rect(this.MARGIN, y, 3, 18).fill(this.COLORS.accent);
    doc.fillColor(this.COLORS.chipInk).font('Bold').fontSize(9);
    doc.text(title.toUpperCase(), this.MARGIN + 8, y + 4, { width: w - 12 });
    doc.restore();
    return y + 18;
  }
  private labelValue(
    doc: PdfDoc,
    label: string,
    value: string,
    x: number,
    y: number,
    w: number,
  ) {
    doc
      .fillColor(this.COLORS.mute)
      .font('Bold')
      .fontSize(8)
      .text(label, x, y, { width: w });
    doc
      .fillColor(this.COLORS.ink)
      .font('Regular')
      .fontSize(9)
      .text(value || '-', x, y + 10, { width: w });
    return Math.max(y + this.ROW_H * 2, doc.y + 2);
  }
  private textClamp(
    doc: PdfDoc,
    text: string,
    x: number,
    y: number,
    w: number,
    maxLines = 2,
    fontSize = 9,
  ) {
    // imprime hasta maxLines, si hay más, agrega "…"
    doc.save();
    doc.font('Regular').fontSize(fontSize).fillColor(this.COLORS.ink);
    const words = (text || '').toString().split(/\s+/);
    let line = '';
    let printed = 0;
    for (let i = 0; i < words.length && printed < maxLines; i++) {
      const test = line ? `${line} ${words[i]}` : words[i];
      const h = doc.heightOfString(test, { width: w });
      const hLine = doc.heightOfString(line || 'X', { width: w });
      if (h > hLine * 1.2 && line) {
        doc.text(line, x, y + printed * hLine, { width: w });
        printed++;
        line = words[i];
      } else {
        line = test;
      }
    }
    if (printed < maxLines && line) {
      // última línea, quizá con "…"
      const full = words.join(' ');
      const willOverflow =
        doc.heightOfString(full, { width: w }) >
        doc.heightOfString(line, { width: w }) * maxLines;
      doc.text(
        willOverflow ? `${line}…` : line,
        x,
        y + printed * doc.heightOfString('X', { width: w }),
        { width: w },
      );
      printed++;
    }
    doc.restore();
    return y + printed * doc.heightOfString('X', { width: w }) + 2;
  }
  private fmtDate(d?: string | Date | null) {
    if (!d) return '-';
    try {
      return new Date(d).toLocaleDateString('es-AR');
    } catch {
      return '-';
    }
  }
  private fmtMoney(n: number) {
    try {
      return new Intl.NumberFormat('es-AR', {
        style: 'currency',
        currency: 'ARS',
      }).format(Number(n) || 0);
    } catch {
      return `$ ${(Number(n) || 0).toFixed(2).replace('.', ',')}`;
    }
  }
  private safe<T>(v: T | undefined | null, def: T): T {
    return v ?? def;
  }
  private clean(text?: string | number) {
    return (text ?? '').toString();
  }

  /** ---------- CONTENIDO ---------- */
  private generatePdfContent(doc: PdfDoc, factura: PdfFacturaData): void {
    const cliente = factura.pedido?.cliente || factura.cliente;
    const pedido = factura.pedido;
    const sucursal = pedido?.sucursal;
    const empresa = sucursal?.empresa;

    const nombreEmpresa = this.safe(empresa?.nombre, 'SABROSO');
    const descEmpresa = this.safe(
      empresa?.descripcion,
      'Restaurante & Delivery',
    );
    const telefono = this.safe(empresa?.telefono, '(011) 1234-5678');
    const email = this.safe(empresa?.email, 'info@sabroso.com.ar');
    const nombreSuc = this.safe(sucursal?.nombre, 'Sucursal Principal');

    const fechaFactura = this.fmtDate(factura.fechaFacturacion);
    const totalVentaStr = this.fmtMoney(factura.totalVenta);

    let y = this.MARGIN;

    /** HEADER + CUADRO FACTURA */
    const headerH = 76;
    const boxW = 205;
    const boxH = 58;
    const boxX = this.MARGIN + this.pageWidth(doc) - boxW;
    const boxY = 14;

    doc.save();
    // fondo de header
    doc.rect(0, 0, doc.page.width, headerH).fill(this.COLORS.chipBg);

    // título y datos (acotados para no invadir el cuadro)
    const leftTextW = boxX - this.MARGIN - 12;
    doc
      .fillColor(this.COLORS.ink)
      .font('Bold')
      .fontSize(18)
      .text(nombreEmpresa.toUpperCase(), this.MARGIN, 18, { width: leftTextW });
    doc
      .fillColor(this.COLORS.mute)
      .font('Regular')
      .fontSize(10)
      .text(descEmpresa, this.MARGIN, 38, { width: leftTextW });
    doc
      .fillColor(this.COLORS.mute)
      .fontSize(8)
      .text(`${nombreSuc}  •  ${telefono}  •  ${email}`, this.MARGIN, 54, {
        width: leftTextW,
      });

    // cuadro FACTURA (siempre encima y sin tapar)
    doc
      .roundedRect(boxX, boxY, boxW, boxH, 6)
      .fillAndStroke(this.COLORS.totalBg, this.COLORS.line);
    doc
      .fillColor(this.COLORS.totalInk)
      .font('Bold')
      .fontSize(12)
      .text('FACTURA', boxX + 12, boxY + 8);
    doc.font('Regular').fontSize(9);
    const idShort =
      (this.clean(factura.id) || '').substring(0, 8).toUpperCase() || '—';
    const estado =
      this.clean(factura.estado).replaceAll('_', ' ').toUpperCase() || '—';
    doc.text(`Nº ${idShort}`, boxX + 12, boxY + 24);
    doc.text(`Fecha: ${fechaFactura}`, boxX + 12, boxY + 36);
    doc.text(`Estado: ${estado}`, boxX + 12, boxY + 48);
    doc.restore();

    y = headerH + 6;
    this.line(doc, y);
    y += 8;

    /** CLIENTE */
    y = this.ensureSpace(doc, y, 18 + this.ROW_H * 3);
    y = this.chipHeader(
      doc,
      'Información del cliente',
      y,
      this.COLORS.secCliente,
    );
    if (cliente) {
      const colGap = 16;
      const colW = (this.pageWidth(doc) - colGap) / 2;
      let y1 = y + 6;
      y1 = this.labelValue(
        doc,
        'Nombre',
        `${this.clean(cliente.nombre)} ${this.clean(cliente.apellido)}`.trim(),
        this.MARGIN,
        y1,
        colW,
      );
      y1 = this.labelValue(
        doc,
        'Email',
        this.clean(cliente.email),
        this.MARGIN,
        y1,
        colW,
      );
      y1 = this.labelValue(
        doc,
        'Teléfono',
        this.clean(cliente.telefono),
        this.MARGIN,
        y1,
        colW,
      );
      let y2 = y + 6;
      const idCli = (this.clean(cliente.id) || '')
        .substring(0, 8)
        .toUpperCase();
      y2 = this.labelValue(
        doc,
        'ID Cliente',
        idCli,
        this.MARGIN + colW + colGap,
        y2,
        colW,
      );
      y = Math.max(y1, y2) + 2;
    } else {
      doc
        .fillColor(this.COLORS.mute)
        .font('Regular')
        .fontSize(9)
        .text('— Sin datos de cliente —', this.MARGIN, y + 6);
      y += this.ROW_H * 2;
    }

    /** PEDIDO */
    y = this.ensureSpace(doc, y, 18 + this.ROW_H * 3);
    y = this.chipHeader(
      doc,
      'Información del pedido',
      y,
      this.COLORS.secPedido,
    );
    if (pedido) {
      const colGap = 16;
      const colW = (this.pageWidth(doc) - colGap) / 2;
      let y1 = y + 6;
      const idPed = (this.clean(pedido.id) || '').substring(0, 8).toUpperCase();
      y1 = this.labelValue(
        doc,
        'Pedido ID',
        `#${idPed}`,
        this.MARGIN,
        y1,
        colW,
      );
      y1 = this.labelValue(
        doc,
        'Fecha',
        this.fmtDate(pedido.fechaPedido),
        this.MARGIN,
        y1,
        colW,
      );
      let y2 = y + 6;
      const tipo =
        pedido.tipoEnvio === 'DELIVERY' ? 'Delivery' : 'Retiro en local';
      y2 = this.labelValue(
        doc,
        'Tipo',
        tipo,
        this.MARGIN + colW + colGap,
        y2,
        colW,
      );
      y2 = this.labelValue(
        doc,
        'Estado',
        this.clean(pedido.estado).replaceAll('_', ' '),
        this.MARGIN + colW + colGap,
        y2,
        colW,
      );
      y = Math.max(y1, y2) + 2;
    } else {
      doc
        .fillColor(this.COLORS.mute)
        .font('Regular')
        .fontSize(9)
        .text('— Sin datos de pedido —', this.MARGIN, y + 6);
      y += this.ROW_H * 2;
    }

    /** PAGO */
    y = this.ensureSpace(doc, y, 18 + this.ROW_H * 2);
    y = this.chipHeader(doc, 'Información de pago', y, this.COLORS.secPago);
    {
      const colGap = 16;
      const colW = (this.pageWidth(doc) - colGap) / 2;
      let y1 = y + 6;
      y1 = this.labelValue(
        doc,
        'Forma de pago',
        this.clean(factura.formaPago).replaceAll('_', ' '),
        this.MARGIN,
        y1,
        colW,
      );
      if (this.clean(factura.mpPaymentId)) {
        y1 = this.labelValue(
          doc,
          'ID Mercado Pago',
          this.clean(factura.mpPaymentId),
          this.MARGIN,
          y1,
          colW,
        );
      }
      let y2 = y + 6;
      if (this.clean(factura.mpPaymentType)) {
        y2 = this.labelValue(
          doc,
          'Tipo de pago MP',
          this.clean(factura.mpPaymentType),
          this.MARGIN + colW + colGap,
          y2,
          colW,
        );
      }
      y = Math.max(y1, y2) + 2;
    }

    /** SUCURSAL */
    if (sucursal) {
      y = this.ensureSpace(doc, y, 18 + this.ROW_H * 3);
      y = this.chipHeader(
        doc,
        'Información de sucursal',
        y,
        this.COLORS.secSucursal,
      );
      let y1 = y + 6;
      y1 = this.labelValue(
        doc,
        'Sucursal',
        this.clean(sucursal.nombre),
        this.MARGIN,
        y1,
        240,
      );
      const dom = sucursal.domicilio;
      const dir = dom
        ? `${this.clean(dom.calle)} ${this.clean(dom.numero)}, ${this.clean(dom.localidad)}`
        : '-';
      y1 = this.labelValue(doc, 'Dirección', dir, this.MARGIN, y1, 240);
      let y2 = y + 6;
      const cp = dom?.codigoPostal ? this.clean(dom.codigoPostal) : '-';
      y2 = this.labelValue(
        doc,
        'Código Postal',
        cp,
        this.MARGIN + 260,
        y2,
        100,
      );
      y2 = this.labelValue(
        doc,
        'Horario',
        `${this.clean(sucursal.horarioApertura)} - ${this.clean(sucursal.horarioCierre)}`,
        this.MARGIN + 370,
        y2,
        120,
      );
      y = Math.max(y1, y2) + 2;
    }

    /** TABLA DE PRODUCTOS - FIT TO PAGE */
    const hasDetalles =
      Array.isArray(pedido?.detallesPedido) && pedido.detallesPedido.length > 0;
    if (hasDetalles) {
      y = this.ensureSpace(doc, y, 18 + this.ROW_H * 2);
      y = this.chipHeader(
        doc,
        'Productos / servicios',
        y,
        this.COLORS.secTabla,
      );
      y += 6;

      const col = { prod: 250, cant: 50, unit: 90, sub: 100 };
      const tableX = this.MARGIN;
      const tableW = col.prod + col.cant + col.unit + col.sub;

      // encabezados
      doc.save();
      doc.fillColor(this.COLORS.mute).font('Bold').fontSize(8);
      doc.text('Producto', tableX, y, { width: col.prod });
      doc.text('Cant.', tableX + col.prod, y, {
        width: col.cant,
        align: 'center',
      });
      doc.text('Precio Unit.', tableX + col.prod + col.cant, y, {
        width: col.unit,
        align: 'right',
      });
      doc.text('Subtotal', tableX + col.prod + col.cant + col.unit, y, {
        width: col.sub,
        align: 'right',
      });
      doc.restore();
      y += this.ROW_H;
      this.line(doc, y - 3);

      const detalles = pedido.detallesPedido ?? [];
      const reservedForTotals = 8 /*line*/ + 36 /*totalBox*/ + 10 /*gap*/ + 0;
      const bottomLimit = this.pageBottom(doc) - reservedForTotals;

      let i = 0;
      for (; i < detalles.length; i++) {
        const d = detalles[i];
        const art = d.articuloManufacturado || d.articuloInsumo;
        const nombre = this.clean(art?.denominacion) || 'Producto';
        const precioU = Number(art?.precioVenta ?? 0);
        const desc = this.clean(art?.descripcion);

        const descH = desc
          ? doc.heightOfString(desc, { width: col.prod - 8 })
          : 0;
        const rowH = Math.max(this.ROW_H, Math.ceil(descH) + (desc ? 4 : 0));
        const needed = rowH + 6;

        // Si no entra la siguiente fila completa, cortamos y mostramos "+N ítems más"
        if (y + needed > bottomLimit) break;

        // zebra
        if (i % 2 === 0) {
          doc.save();
          doc.rect(tableX, y - 3, tableW, needed).fill(this.COLORS.zebra);
          doc.restore();
        }

        doc.fillColor(this.COLORS.ink).font('Regular').fontSize(9);
        // nombre (máx 2 líneas + "…")
        const nameYAfter = this.textClamp(
          doc,
          nombre,
          tableX + 4,
          y,
          col.prod - 8,
          2,
          9,
        );
        let rowBaseH = Math.max(this.ROW_H, Math.round(nameYAfter - y));

        // descripción (si hay espacio dentro de la misma fila, 1 línea)
        if (desc) {
          const descY = y + rowBaseH - 2;
          const descEnd = this.textClamp(
            doc,
            desc,
            tableX + 4,
            descY,
            col.prod - 8,
            1,
            8,
          );
          rowBaseH = Math.max(rowBaseH, Math.round(descEnd - y));
        }

        doc.text(String(d.cantidad ?? 1), tableX + col.prod, y, {
          width: col.cant,
          align: 'center',
        });
        doc.text(this.fmtMoney(precioU), tableX + col.prod + col.cant, y, {
          width: col.unit,
          align: 'right',
        });
        doc.text(
          this.fmtMoney(d.subtotal ?? precioU * (d.cantidad || 1)),
          tableX + col.prod + col.cant + col.unit,
          y,
          { width: col.sub, align: 'right' },
        );

        y += rowBaseH + 6;
      }

      // si quedaron items sin mostrar, agregamos un renglón resumen
      if (i < detalles.length) {
        const restantes = detalles.length - i;
        doc.save();
        doc.fillColor(this.COLORS.mute).font('Regular').fontSize(8);
        doc.text(
          `+ ${restantes} ítem${restantes > 1 ? 's' : ''} más`,
          tableX,
          y,
          { width: tableW, align: 'right' },
        );
        doc.restore();
        y += this.ROW_H;
      }
    }

    /** TOTAL (siempre visible y alineado) */
    y = Math.min(y, this.pageBottom(doc) - 50);
    this.line(doc, y);
    y += 8;
    const totalBoxW = 200;
    const totalBoxH = 36;
    const totalBoxX = this.MARGIN + this.pageWidth(doc) - totalBoxW;
    doc.save();
    doc
      .roundedRect(totalBoxX, y, totalBoxW, totalBoxH, 6)
      .fill(this.COLORS.totalBg);
    doc
      .fillColor(this.COLORS.totalInk)
      .font('Bold')
      .fontSize(11)
      .text('TOTAL FACTURADO', totalBoxX + 12, y + 8);
    doc.fontSize(14).text(totalVentaStr, totalBoxX + 12, y + 18, {
      width: totalBoxW - 24,
      align: 'right',
    });
    doc.restore();
    y += totalBoxH + 6;

    /** FOOTER (forzado en la misma página) */
    const footerY = doc.page.height - this.FOOTER_H + 10;
    doc.save();
    this.line(doc, footerY - 10);
    doc
      .fillColor(this.COLORS.ink)
      .font('Bold')
      .fontSize(9)
      .text(
        `¡Gracias por su compra!  |  ${nombreEmpresa.toUpperCase()}`,
        this.MARGIN,
        footerY,
        { width: this.pageWidth(doc), align: 'center' },
      );
    doc
      .fillColor(this.COLORS.mute)
      .font('Regular')
      .fontSize(7)
      .text(
        'Este documento es una representación impresa de una factura electrónica',
        this.MARGIN,
        footerY + 14,
        { width: this.pageWidth(doc), align: 'center' },
      );
    doc.text(
      `Generado el: ${new Date().toLocaleString('es-AR')}  |  Sistema de Gestión ${nombreEmpresa}`,
      this.MARGIN,
      footerY + 26,
      { width: this.pageWidth(doc), align: 'center' },
    );
    doc.restore();
  }
}
