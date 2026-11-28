-- Script para crear un registro de delivery para el usuario autenticado
-- Usuario: google-oauth2|110032098692580768027

-- Primero verificar que el usuario existe
SELECT 'Verificando usuario existente...' as mensaje;
SELECT id, "auth0Id", username, role
FROM users
WHERE "auth0Id" = 'google-oauth2|110032098692580768027';

-- Verificar si ya existe un delivery para este usuario
SELECT 'Verificando si ya existe delivery...' as mensaje;
SELECT d.id, d.nombre, d.apellido, d.email, u.username
FROM delivery d
JOIN users u ON d.id_usuario = u.id
WHERE u."auth0Id" = 'google-oauth2|110032098692580768027';

-- Crear el registro de delivery si no existe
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
  '550e8400-e29b-41d4-a716-446655440081',
  'Juan Carlos',
  'Delivery',
  '261-555-1234',
  '87654321',
  'juan.delivery@sabroso.com',
  'DISPONIBLE',
  'Moto Yamaha',
  'XYZ789',
  CURRENT_DATE,
  (SELECT id FROM users WHERE "auth0Id" = 'google-oauth2|110032098692580768027'),
  NOW(),
  NOW()
)
ON CONFLICT (id) DO UPDATE SET
  nombre = EXCLUDED.nombre,
  apellido = EXCLUDED.apellido,
  telefono = EXCLUDED.telefono,
  email = EXCLUDED.email,
  updated_at = NOW();

-- Verificar que se creó correctamente
SELECT 'Delivery creado/verificado:' as mensaje;
SELECT d.id, d.nombre, d.apellido, d.email, d.estado, u.username, u."auth0Id"
FROM delivery d
JOIN users u ON d.id_usuario = u.id
WHERE u."auth0Id" = 'google-oauth2|110032098692580768027';

SELECT '✅ Script ejecutado exitosamente' as resultado;
