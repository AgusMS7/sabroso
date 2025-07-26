const fs = require('fs');
const path = require('path');

const filePath = 'src/modules/pedido/pedido.service.ts';

console.log('🔧 Aplicando fix para cálculo de promociones...');

try {
    let content = fs.readFileSync(filePath, 'utf8');
    
    // Fix 1: Reemplazar línea 367 (getValidDetallesPedido)
    const oldCode1 = '          detalle.subtotal = Number(precioPromo) * cantidad;';
    const newCode1 = `          // Calcular según el tipo de promoción
          if (promocion.tipoPromocion === 'PRECIO_FIJO') {
            // Para precio fijo, usar directamente el precio promocional
            detalle.subtotal = Number(precioPromo) * cantidad;
          } else if (promocion.tipoPromocion === 'DESCUENTO') {
            // Para descuento, calcular precio original y aplicar descuento
            const totalOriginal = promocion.detalles.reduce((acc, d) => acc + (d.articuloManufacturado?.precioVenta || 0) * d.cantidad, 0);
            const porcentajeDescuento = Number(precioPromo);
            const precioConDescuento = totalOriginal * (1 - porcentajeDescuento / 100);
            detalle.subtotal = precioConDescuento * cantidad;
          } else {
            // Fallback para otros tipos no definidos
            detalle.subtotal = Number(precioPromo) * cantidad;
          }`;
    
    // Fix 2: Reemplazar línea 2234 (validarItemPromocion)
    const oldCode2 = '        itemDetalle.precioUnitario = promocion.precioPromocional;';
    const newCode2 = `        // Calcular según el tipo de promoción
        if (promocion.tipoPromocion === 'PRECIO_FIJO') {
          // Para precio fijo, usar directamente el precio promocional
          itemDetalle.precioUnitario = promocion.precioPromocional;
        } else if (promocion.tipoPromocion === 'DESCUENTO') {
          // Para descuento, calcular precio original y aplicar descuento
          const totalOriginal = promocion.detalles.reduce(
            (total, detalle) => total + (detalle.articuloManufacturado?.precioVenta || 0) * detalle.cantidad, 
            0
          );
          const porcentajeDescuento = promocion.precioPromocional;
          const precioConDescuento = totalOriginal * (1 - porcentajeDescuento / 100);
          itemDetalle.precioUnitario = precioConDescuento;
        } else {
          // Fallback para otros tipos no definidos
          itemDetalle.precioUnitario = promocion.precioPromocional;
        }`;
    
    // Aplicar cambios
    if (content.includes(oldCode1)) {
        content = content.replace(oldCode1, newCode1);
        console.log('✅ Fix 1 aplicado: getValidDetallesPedido');
    } else {
        console.log('⚠️ No se encontró el código a reemplazar en Fix 1');
    }
    
    if (content.includes(oldCode2)) {
        content = content.replace(oldCode2, newCode2);
        console.log('✅ Fix 2 aplicado: validarItemPromocion');
    } else {
        console.log('⚠️ No se encontró el código a reemplazar en Fix 2');
    }
    
    // Escribir archivo modificado
    fs.writeFileSync(filePath, content, 'utf8');
    console.log('🎉 Fix aplicado exitosamente a pedido.service.ts');
    
} catch (error) {
    console.error('❌ Error aplicando fix:', error);
}
