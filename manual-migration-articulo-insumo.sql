-- Migración manual para agregar campos stockMaximo y esParaElaborar a la tabla articulo_insumo
-- Ejecutar este script en la base de datos para agregar los nuevos campos

-- Agregar columna stock_maximo
ALTER TABLE articulo_insumo 
ADD COLUMN stock_maximo DECIMAL(10,2) NULL 
COMMENT 'Stock máximo permitido para el insumo';

-- Agregar columna es_para_elaborar
ALTER TABLE articulo_insumo 
ADD COLUMN es_para_elaborar BOOLEAN NOT NULL DEFAULT false 
COMMENT 'Indica si el insumo es para elaboración';

-- Opcional: Actualizar valores existentes si es necesario
-- UPDATE articulo_insumo SET es_para_elaborar = false WHERE es_para_elaborar IS NULL;

-- Verificar que las columnas se agregaron correctamente
-- SELECT COLUMN_NAME, DATA_TYPE, IS_NULLABLE, COLUMN_DEFAULT 
-- FROM INFORMATION_SCHEMA.COLUMNS 
-- WHERE TABLE_NAME = 'articulo_insumo' 
-- AND COLUMN_NAME IN ('stock_maximo', 'es_para_elaborar'); 