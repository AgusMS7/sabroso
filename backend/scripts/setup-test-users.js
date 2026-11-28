const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

async function setupTestUsers() {
  const pool = new Pool({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    database: process.env.DB_NAME,
    user: process.env.DB_USERNAME,
    password: process.env.DB_PASSWORD,
  });

  try {
    console.log('🔧 Configurando usuarios de prueba...');

    // Leer el archivo SQL
    const sqlPath = path.join(__dirname, 'create-test-users.sql');
    const sqlScript = fs.readFileSync(sqlPath, 'utf8');

    // Ejecutar el script SQL
    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');
      
      // Dividir el script en comandos individuales
      const commands = sqlScript
        .split(';')
        .map(cmd => cmd.trim())
        .filter(cmd => cmd && !cmd.startsWith('--'));

      for (const command of commands) {
        if (command) {
          await client.query(command);
        }
      }

      await client.query('COMMIT');
      console.log('✅ Usuarios de prueba configurados exitosamente');

      // Verificar los usuarios creados
      const result = await client.query(`
        SELECT username, role, "auth0Id"
        FROM users
        WHERE "auth0Id" LIKE 'auth0|%001'
        ORDER BY role
      `);

      console.log('\n📋 Usuarios de prueba disponibles:');
      result.rows.forEach(user => {
        console.log(`  - ${user.username} (${user.role}) - ${user.auth0Id}`);
      });

      console.log('\n🚀 Ahora puedes usar estos usuarios en el frontend con el TestUserSelector');
      
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }

  } catch (error) {
    console.error('❌ Error al configurar usuarios de prueba:', error.message);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

// Ejecutar si es llamado directamente
if (require.main === module) {
  setupTestUsers();
}

module.exports = { setupTestUsers };
