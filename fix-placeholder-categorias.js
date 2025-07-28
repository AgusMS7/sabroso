const { DataSource } = require('typeorm');
const path = require('path');

// Database configuration
const AppDataSource = new DataSource({
  type: 'postgres',
  host: 'localhost',
  port: 5432,
  username: 'sabroso_user',
  password: 'sabroso_pass',
  database: 'sabroso_db',
  synchronize: false,
  logging: true,
  entities: [path.join(__dirname, 'src/domain/entities/*.entity.{ts,js}')],
});

async function cleanupPlaceholderUrls() {
  try {
    console.log('🔧 Inicializando conexión a la base de datos...');
    await AppDataSource.initialize();
    console.log('✅ Conexión establecida');

    // Buscar todas las categorías con URLs de placeholder
    console.log('🔍 Buscando categorías con URLs de placeholder...');
    const categoriesWithPlaceholders = await AppDataSource.query(`
      SELECT id, denominacion, "urlImagen"
      FROM categoria 
      WHERE "urlImagen" LIKE '%placeholder.com%'
      AND "deletedAt" IS NULL
    `);

    console.log(`📋 Encontradas ${categoriesWithPlaceholders.length} categorías con URLs de placeholder:`);
    categoriesWithPlaceholders.forEach(cat => {
      console.log(`  - ${cat.denominacion} (${cat.id}): ${cat.urlImagen}`);
    });

    if (categoriesWithPlaceholders.length > 0) {
      console.log('🧹 Limpiando URLs de placeholder...');
      
      // Actualizar todas las categorías para remover URLs de placeholder
      const result = await AppDataSource.query(`
        UPDATE categoria 
        SET "urlImagen" = NULL
        WHERE "urlImagen" LIKE '%placeholder.com%'
        AND "deletedAt" IS NULL
      `);

      console.log(`✅ Limpieza completada. ${result[1]} categorías actualizadas.`);
      console.log('💡 Las categorías ahora pueden tener nuevas imágenes subidas correctamente a Cloudinary.');
    } else {
      console.log('✅ No se encontraron URLs de placeholder para limpiar.');
    }

  } catch (error) {
    console.error('❌ Error durante la limpieza:', error);
  } finally {
    if (AppDataSource.isInitialized) {
      await AppDataSource.destroy();
      console.log('🔌 Conexión cerrada');
    }
  }
}

// Ejecutar la limpieza
cleanupPlaceholderUrls()
  .then(() => {
    console.log('🎉 Proceso de limpieza finalizado');
    process.exit(0);
  })
  .catch(error => {
    console.error('💥 Error fatal:', error);
    process.exit(1);
  });
