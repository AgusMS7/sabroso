-- Migración para corregir insumos legacy sin sucursal asignada
-- Ejecutar después de confirmar que la corrección en código funciona

-- 1. Verificar insumos sin sucursal
SELECT 
    id, 
    denominacion, 
    id_sucursal,
    created_at
FROM articulo_insumo 
WHERE id_sucursal IS NULL 
ORDER BY created_at;

-- 2. Obtener ID de sucursal principal (ajustar según sea necesario)
SELECT id, nombre FROM sucursal WHERE activa = true LIMIT 1;

-- 3. Asignar sucursal principal a insumos legacy
-- NOTA: Reemplazar 'YOUR_SUCURSAL_ID' con el ID real de la sucursal principal
/*
UPDATE articulo_insumo 
SET id_sucursal = 'YOUR_SUCURSAL_ID'
WHERE id_sucursal IS NULL;
*/

-- 4. Verificar que todos los insumos tienen sucursal asignada
SELECT 
    COUNT(*) as total_insumos,
    COUNT(id_sucursal) as con_sucursal,
    COUNT(*) - COUNT(id_sucursal) as sin_sucursal
FROM articulo_insumo 
WHERE deleted_at IS NULL;

-- 5. Ver distribución de insumos por sucursal
SELECT 
    s.nombre as sucursal,
    COUNT(ai.id) as cantidad_insumos
FROM articulo_insumo ai
LEFT JOIN sucursal s ON ai.id_sucursal = s.id
WHERE ai.deleted_at IS NULL
GROUP BY s.id, s.nombre
ORDER BY cantidad_insumos DESC;
