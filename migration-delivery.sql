-- Migración para funcionalidades de Delivery
-- Fecha: 2024-01-15

-- 1. Crear tabla delivery
CREATE TABLE IF NOT EXISTS delivery (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nombre VARCHAR(100) NOT NULL,
    apellido VARCHAR(100) NOT NULL,
    telefono VARCHAR(20) NOT NULL,
    dni VARCHAR(20) NOT NULL UNIQUE,
    email VARCHAR(100) NOT NULL UNIQUE,
    estado VARCHAR(20) NOT NULL DEFAULT 'DISPONIBLE' CHECK (estado IN ('DISPONIBLE', 'OCUPADO', 'INACTIVO')),
    vehiculo VARCHAR(50),
    patente VARCHAR(10),
    fecha_inicio DATE NOT NULL,
    pedido_actual_id UUID,
    id_usuario UUID NOT NULL,
    fecha_alta TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    fecha_modificacion TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    fecha_baja TIMESTAMPTZ,
    FOREIGN KEY (id_usuario) REFERENCES users(id) ON DELETE CASCADE
);

-- 2. Agregar índices para optimizar consultas
CREATE INDEX IF NOT EXISTS idx_delivery_estado ON delivery(estado);
CREATE INDEX IF NOT EXISTS idx_delivery_usuario ON delivery(id_usuario);
CREATE INDEX IF NOT EXISTS idx_delivery_pedido_actual ON delivery(pedido_actual_id);
CREATE INDEX IF NOT EXISTS idx_delivery_fecha_baja ON delivery(fecha_baja);
CREATE INDEX IF NOT EXISTS idx_delivery_activos ON delivery(estado, fecha_baja) WHERE fecha_baja IS NULL;

-- 3. Agregar columna id_delivery a la tabla pedido
ALTER TABLE pedido ADD COLUMN IF NOT EXISTS id_delivery UUID;

-- 4. Agregar foreign key para la relación pedido-delivery
ALTER TABLE pedido ADD CONSTRAINT fk_pedido_delivery 
    FOREIGN KEY (id_delivery) REFERENCES delivery(id) ON DELETE SET NULL;

-- 5. Crear índice para la relación pedido-delivery
CREATE INDEX IF NOT EXISTS idx_pedido_delivery ON pedido(id_delivery);

-- 6. Insertar datos de ejemplo para testing (opcional - comentar en producción)
/*
INSERT INTO delivery (nombre, apellido, telefono, dni, email, vehiculo, patente, fecha_inicio, id_usuario)
SELECT 
    'Juan Carlos',
    'Delivery',
    '+5491123456789',
    '12345678',
    'delivery1@sabroso.com',
    'Motocicleta',
    'ABC123',
    CURRENT_DATE,
    u.id
FROM users u 
WHERE u.role = 'delivery' 
LIMIT 1;
*/

-- 7. Crear trigger para actualizar fecha_modificacion automáticamente
CREATE OR REPLACE FUNCTION update_delivery_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.fecha_modificacion = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_delivery_timestamp
    BEFORE UPDATE ON delivery
    FOR EACH ROW
    EXECUTE FUNCTION update_delivery_timestamp();

-- 8. Crear función para liberar delivery cuando se completa un pedido
CREATE OR REPLACE FUNCTION liberar_delivery_en_pedido_completado()
RETURNS TRIGGER AS $$
BEGIN
    -- Si el pedido cambia a COMPLETADO y tiene delivery asignado
    IF NEW.estado = 'COMPLETADO' AND OLD.estado != 'COMPLETADO' AND NEW.id_delivery IS NOT NULL THEN
        -- Liberar el delivery
        UPDATE delivery 
        SET 
            estado = 'DISPONIBLE',
            pedido_actual_id = NULL,
            fecha_modificacion = CURRENT_TIMESTAMP
        WHERE id = NEW.id_delivery;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_liberar_delivery_pedido_completado
    AFTER UPDATE ON pedido
    FOR EACH ROW
    EXECUTE FUNCTION liberar_delivery_en_pedido_completado();

-- 9. Crear función para asignar delivery a pedido
CREATE OR REPLACE FUNCTION asignar_delivery_a_pedido(
    p_delivery_id UUID,
    p_pedido_id UUID
)
RETURNS BOOLEAN AS $$
DECLARE
    delivery_disponible BOOLEAN;
    pedido_valido BOOLEAN;
BEGIN
    -- Verificar que el delivery está disponible
    SELECT (estado = 'DISPONIBLE' AND pedido_actual_id IS NULL AND fecha_baja IS NULL)
    INTO delivery_disponible
    FROM delivery
    WHERE id = p_delivery_id;
    
    -- Verificar que el pedido está en estado correcto
    SELECT (estado = 'PENDIENTE_ENTREGA' AND tipo_envio = 'DELIVERY' AND fecha_baja IS NULL)
    INTO pedido_valido
    FROM pedido
    WHERE id = p_pedido_id;
    
    -- Si ambas condiciones se cumplen, hacer la asignación
    IF delivery_disponible AND pedido_valido THEN
        -- Actualizar delivery
        UPDATE delivery 
        SET 
            estado = 'OCUPADO',
            pedido_actual_id = p_pedido_id,
            fecha_modificacion = CURRENT_TIMESTAMP
        WHERE id = p_delivery_id;
        
        -- Actualizar pedido
        UPDATE pedido 
        SET 
            id_delivery = p_delivery_id,
            estado = 'EN_CAMINO',
            fecha_modificacion = CURRENT_TIMESTAMP
        WHERE id = p_pedido_id;
        
        RETURN TRUE;
    ELSE
        RETURN FALSE;
    END IF;
END;
$$ LANGUAGE plpgsql;

-- 10. Comentarios para documentación
COMMENT ON TABLE delivery IS 'Tabla para gestionar los repartidores/deliveries del sistema';
COMMENT ON COLUMN delivery.estado IS 'Estado del delivery: DISPONIBLE, OCUPADO, INACTIVO';
COMMENT ON COLUMN delivery.pedido_actual_id IS 'ID del pedido actualmente asignado al delivery (si está ocupado)';
COMMENT ON COLUMN pedido.id_delivery IS 'ID del delivery asignado al pedido (para pedidos tipo DELIVERY)';

-- Fin de migración 