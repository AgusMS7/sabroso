# Script para arreglar el cálculo de promociones en pedido.service.ts

$filePath = "src/modules/pedido/pedido.service.ts"
$content = Get-Content $filePath -Raw

# Cambio 1: Fix en getValidDetallesPedido (línea 367)
$pattern1 = '        } else {\s*\n\s*detalle\.subtotal = Number\(precioPromo\) \* cantidad;\s*\n\s*}'
$replacement1 = @'
        } else {
          // Calcular según el tipo de promoción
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
          }
        }
'@

# Cambio 2: Fix en validarItemPromocion (línea 2234)
$pattern2 = '        itemDetalle\.precioUnitario = promocion\.precioPromocional;'
$replacement2 = @'
        // Calcular según el tipo de promoción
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
        }
'@

# Aplicar cambios
$content = $content -replace $pattern1, $replacement1
$content = $content -replace $pattern2, $replacement2

# Escribir archivo modificado
Set-Content $filePath $content -Encoding UTF8

Write-Host "✅ Fix aplicado exitosamente a pedido.service.ts"
