-- Script para crear usuarios de prueba para desarrollo
-- Ejecutar este script después de tener la base de datos configurada

-- Limpiar usuarios de prueba existentes (opcional)
-- DELETE FROM users WHERE auth0Id LIKE 'auth0|%test%' OR username LIKE '%test%';

-- Insertar usuarios de prueba
INSERT INTO users (id, "auth0Id", username, role, created_at, updated_at) 
VALUES 
  (
    '550e8400-e29b-41d4-a716-446655440070',
    'auth0|admin001',
    'admin',
    'administrador',
    NOW()::VARCHAR,
    NOW()::VARCHAR
  ),
  (
    '550e8400-e29b-41d4-a716-446655440071', 
    'auth0|cajero001',
    'cajero1',
    'cajero',
    NOW()::VARCHAR,
    NOW()::VARCHAR
  ),
  (
    '550e8400-e29b-41d4-a716-446655440074',
    'auth0|cocinero001',
    'cocinero1',
    'cocinero',
    NOW()::VARCHAR,
    NOW()::VARCHAR
  ),
  (
    '550e8400-e29b-41d4-a716-446655440072',
    'auth0|cliente001', 
    'cliente1',
    'cliente',
    NOW()::VARCHAR,
    NOW()::VARCHAR
  ),
  (
    '550e8400-e29b-41d4-a716-446655440073',
    'auth0|delivery001',
    'delivery1', 
    'delivery',
    NOW()::VARCHAR,
    NOW()::VARCHAR
  )
ON CONFLICT ("auth0Id") DO UPDATE SET
  username = EXCLUDED.username,
  role = EXCLUDED.role,
  updated_at = NOW()::VARCHAR;

-- Crear cliente asociado para el usuario cliente de prueba
INSERT INTO cliente (
  id, 
  nombre, 
  apellido, 
  telefono, 
  email, 
  "fechaNacimiento",
  id_usuario,
  created_at,
  updated_at
) VALUES (
  '550e8400-e29b-41d4-a716-446655440090',
  'Carlos',
  'Cliente',
  '351-123-4567',
  'cliente@sabroso.com',
  '1990-01-01',
  '550e8400-e29b-41d4-a716-446655440072',
  NOW()::VARCHAR,
  NOW()::VARCHAR
)
ON CONFLICT (id) DO UPDATE SET
  nombre = EXCLUDED.nombre,
  apellido = EXCLUDED.apellido,
  telefono = EXCLUDED.telefono,
  email = EXCLUDED.email,
  updated_at = NOW()::VARCHAR;

-- Crear domicilio para el cliente de prueba
INSERT INTO domicilio (
  id,
  calle,
  numero,
  codigo_postal,
  localidad,
  numero_vivienda,
  piso_vivienda,
  id_cliente,
  created_at,
  updated_at
) VALUES (
  '550e8400-e29b-41d4-a716-446655440100',
  'Calle de Prueba',
  123,
  '5000',
  'Córdoba',
  1,
  NULL,
  '550e8400-e29b-41d4-a716-446655440090',
  NOW()::VARCHAR,
  NOW()::VARCHAR
)
ON CONFLICT (id) DO UPDATE SET
  calle = EXCLUDED.calle,
  numero = EXCLUDED.numero,
  codigo_postal = EXCLUDED.codigo_postal,
  localidad = EXCLUDED.localidad,
  updated_at = NOW()::VARCHAR;

-- Crear delivery asociado para el usuario delivery de prueba
INSERT INTO delivery (
  id,
  nombre,
  apellido,
  telefono,
  dni,
  email,
  estado,
  vehiculo,
  patente,
  fecha_inicio,
  id_usuario,
  created_at,
  updated_at
) VALUES (
  '550e8400-e29b-41d4-a716-446655440080',
  'Ana',
  'Delivery',
  '351-987-6543',
  '12345678',
  'delivery@sabroso.com',
  'DISPONIBLE',
  'Moto Honda',
  'ABC123',
  CURRENT_DATE,
  '550e8400-e29b-41d4-a716-446655440073',
  NOW()::VARCHAR,
  NOW()::VARCHAR
)
ON CONFLICT (id) DO UPDATE SET
  nombre = EXCLUDED.nombre,
  apellido = EXCLUDED.apellido,
  telefono = EXCLUDED.telefono,
  email = EXCLUDED.email,
  updated_at = NOW()::VARCHAR;

-- Verificar que los usuarios se crearon correctamente
SELECT 'Usuarios de prueba creados correctamente:' as mensaje;
SELECT username, role, "auth0Id" FROM users WHERE "auth0Id" LIKE 'auth0|%001';

SELECT 'Cliente de prueba:' as mensaje;
SELECT c.nombre, c.apellido, c.email, u.username as usuario
FROM cliente c 
JOIN users u ON c.id_usuario = u.id 
WHERE u."auth0Id" = 'auth0|cliente001';

SELECT 'Delivery de prueba:' as mensaje;
SELECT d.nombre, d.apellido, d.email, u.username as usuario
FROM delivery d 
JOIN users u ON d.id_usuario = u.id 
WHERE u."auth0Id" = 'auth0|delivery001';

-- Mostrar mensaje de finalización
SELECT '✅ Script de usuarios de prueba ejecutado exitosamente' as resultado;
