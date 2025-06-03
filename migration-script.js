#!/usr/bin/env node

/**
 * Script de migración automática para actualizar imports y usos de requests antiguos
 * a los nuevos servicios centralizados.
 * 
 * Uso: node migration-script.js
 */

const fs = require('fs');
const path = require('path');

// Configuración de mapeo de migrations
const MIGRATION_MAP = {
  // ClienteRequests
  'getCliente': {
    newImport: 'ClienteService',
    newMethod: 'ClienteService.getById',
    parameterChanges: ['id', 'token'] // parámetros en orden
  },
  'updateCliente': {
    newImport: 'ClienteService', 
    newMethod: 'ClienteService.update',
    parameterChanges: ['id', 'data', 'token']
  },
  'createCliente': {
    newImport: 'ClienteService',
    newMethod: 'ClienteService.create', 
    parameterChanges: ['data', 'token']
  },
  
  // PedidoRequests
  'postPedido': {
    newImport: 'PedidoService',
    newMethod: 'PedidoService.create',
    parameterChanges: ['data', 'token']
  },
  'getPedidos': {
    newImport: 'PedidoService',
    newMethod: 'PedidoService.getByUserId', // o getByClienteId dependiendo del contexto
    parameterChanges: ['userId', 'token']
  },
  'getPedido': {
    newImport: 'PedidoService',
    newMethod: 'PedidoService.getById',
    parameterChanges: ['id', 'token']
  },
  'updatePedido': {
    newImport: 'PedidoService',
    newMethod: 'PedidoService.update',
    parameterChanges: ['id', 'data', 'token']
  },
  'deletePedido': {
    newImport: 'PedidoService',
    newMethod: 'PedidoService.softDelete',
    parameterChanges: ['id', 'token']
  },

  // IngredienteRequests
  'createIngrediente': {
    newImport: 'IngredienteService',
    newMethod: 'IngredienteService.create',
    parameterChanges: ['data', 'token'],
    customLogic: 'handleImageUpload'
  },
  'updateIngrediente': {
    newImport: 'IngredienteService', 
    newMethod: 'IngredienteService.update',
    parameterChanges: ['id', 'data', 'token'],
    customLogic: 'handleImageUpload'
  },
  'getIngredientes': {
    newImport: 'IngredienteService',
    newMethod: 'IngredienteService.getAll',
    parameterChanges: ['token']
  },

  // BaseRequests - estos necesitan ser reemplazados por servicios específicos
  'getAll': {
    newImport: 'SpecificService', // Depende del contexto
    newMethod: 'SpecificService.getAll',
    parameterChanges: ['token'],
    needsManualReview: true
  },
  'getOne': {
    newImport: 'SpecificService',
    newMethod: 'SpecificService.getById', 
    parameterChanges: ['id', 'token'],
    needsManualReview: true
  }
};

// Mapeo de imports antiguos a nuevos
const IMPORT_MIGRATIONS = [
  {
    from: /import.*from.*['"`].*\/Requests\/ClienteRequests\/ClienteRequests['"`]/g,
    to: "import { ClienteService } from '../API/Services';"
  },
  {
    from: /import.*from.*['"`].*\/Requests\/PedidoRequests\/PedidoRequests['"`]/g,
    to: "import { PedidoService } from '../API/Services';"
  },
  {
    from: /import.*from.*['"`].*\/Requests\/IngredienteRequests\/IngredienteRequests['"`]/g,
    to: "import { IngredienteService } from '../API/Services';"
  },
  {
    from: /import.*from.*['"`].*\/Requests\/BaseRequests['"`]/g,
    to: "// MIGRACIÓN PENDIENTE: Reemplazar con servicios específicos\n// import { ApiService } from '../API/Services';"
  }
];

// Función para encontrar archivos TypeScript/React
function findTSXFiles(dir, fileList = []) {
  const files = fs.readdirSync(dir);
  
  files.forEach(file => {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);
    
    if (stat.isDirectory() && !file.includes('node_modules') && !file.includes('.git')) {
      findTSXFiles(filePath, fileList);
    } else if (file.endsWith('.tsx') || file.endsWith('.ts')) {
      fileList.push(filePath);
    }
  });
  
  return fileList;
}

// Función para migrar imports
function migrateImports(content) {
  let migrated = content;
  
  IMPORT_MIGRATIONS.forEach(migration => {
    if (migration.from.test(migrated)) {
      console.log(`  ✓ Migrando import: ${migration.from} → ${migration.to}`);
      migrated = migrated.replace(migration.from, migration.to);
    }
  });
  
  return migrated;
}

// Función para migrar llamadas a funciones
function migrateFunctionCalls(content) {
  let migrated = content;
  const warnings = [];
  
  Object.entries(MIGRATION_MAP).forEach(([oldFunction, config]) => {
    const regex = new RegExp(`\\b${oldFunction}\\s*\\(`, 'g');
    
    if (regex.test(migrated)) {
      if (config.needsManualReview) {
        warnings.push(`⚠️  REVISIÓN MANUAL REQUERIDA: ${oldFunction} → ${config.newMethod}`);
        // Agregar comentario en lugar de migrar automáticamente
        migrated = migrated.replace(
          new RegExp(`\\b${oldFunction}\\s*\\(`, 'g'),
          `// TODO: MIGRAR MANUALMENTE: ${config.newMethod}(\n    ${oldFunction}(`
        );
      } else {
        console.log(`  ✓ Migrando función: ${oldFunction} → ${config.newMethod}`);
        // Migración simple - reemplazar nombre de función
        migrated = migrated.replace(
          new RegExp(`\\b${oldFunction}\\s*\\(`, 'g'),
          `${config.newMethod}(`
        );
      }
    }
  });
  
  return { migrated, warnings };
}

// Función para generar comentarios de migración
function addMigrationComments(content) {
  const timestamp = new Date().toISOString();
  const header = `
/**
 * MIGRACIÓN AUTOMÁTICA - ${timestamp}
 * 
 * Este archivo ha sido migrado automáticamente para usar los nuevos servicios.
 * Revisar y verificar que todo funcione correctamente.
 * 
 * Cambios realizados:
 * - Imports actualizados a nuevos servicios
 * - Llamadas a funciones migradas
 * - Manejo de errores mejorado (automático en servicios)
 */

`;
  
  return header + content;
}

// Función principal de migración
function migrateFile(filePath) {
  try {
    console.log(`\n📁 Procesando: ${filePath}`);
    
    const content = fs.readFileSync(filePath, 'utf8');
    
    // Verificar si el archivo necesita migración
    const needsMigration = IMPORT_MIGRATIONS.some(migration => 
      migration.from.test(content)
    ) || Object.keys(MIGRATION_MAP).some(func => 
      new RegExp(`\\b${func}\\s*\\(`).test(content)
    );
    
    if (!needsMigration) {
      console.log(`  ⏭️  No necesita migración`);
      return { success: true, warnings: [] };
    }
    
    let migrated = content;
    const allWarnings = [];
    
    // Migrar imports
    migrated = migrateImports(migrated);
    
    // Migrar llamadas a funciones
    const { migrated: migratedCalls, warnings } = migrateFunctionCalls(migrated);
    migrated = migratedCalls;
    allWarnings.push(...warnings);
    
    // Agregar comentarios de migración
    migrated = addMigrationComments(migrated);
    
    // Crear backup del archivo original
    const backupPath = filePath + '.backup';
    fs.writeFileSync(backupPath, content);
    
    // Escribir archivo migrado
    fs.writeFileSync(filePath, migrated);
    
    console.log(`  ✅ Migración completada (backup: ${backupPath})`);
    
    if (allWarnings.length > 0) {
      console.log(`  ⚠️  Advertencias:`);
      allWarnings.forEach(warning => console.log(`      ${warning}`));
    }
    
    return { success: true, warnings: allWarnings };
    
  } catch (error) {
    console.error(`  ❌ Error al migrar ${filePath}:`, error.message);
    return { success: false, error: error.message, warnings: [] };
  }
}

// Función principal
function main() {
  console.log('🚀 Iniciando migración de Requests a Servicios...\n');
  
  const projectRoot = process.cwd();
  const srcPath = path.join(projectRoot, 'src');
  
  if (!fs.existsSync(srcPath)) {
    console.error('❌ No se encontró la carpeta src. Ejecutar desde la raíz del proyecto.');
    process.exit(1);
  }
  
  const tsxFiles = findTSXFiles(srcPath);
  console.log(`📊 Encontrados ${tsxFiles.length} archivos TypeScript/React`);
  
  const results = {
    total: tsxFiles.length,
    migrated: 0,
    skipped: 0,
    errors: 0,
    warnings: []
  };
  
  tsxFiles.forEach(filePath => {
    const result = migrateFile(filePath);
    
    if (result.success) {
      if (result.warnings.length > 0) {
        results.migrated++;
        results.warnings.push(...result.warnings);
      } else {
        results.migrated++;
      }
    } else {
      results.errors++;
    }
  });
  
  // Resumen final
  console.log('\n📋 RESUMEN DE MIGRACIÓN:');
  console.log(`   Total de archivos: ${results.total}`);
  console.log(`   ✅ Migrados: ${results.migrated}`);
  console.log(`   ⏭️  Sin cambios: ${results.total - results.migrated - results.errors}`);
  console.log(`   ❌ Errores: ${results.errors}`);
  
  if (results.warnings.length > 0) {
    console.log(`\n⚠️  ADVERTENCIAS (${results.warnings.length}):`);
    [...new Set(results.warnings)].forEach(warning => {
      console.log(`   ${warning}`);
    });
  }
  
  console.log('\n📝 PRÓXIMOS PASOS:');
  console.log('   1. Revisar archivos con advertencias');
  console.log('   2. Probar la aplicación completamente');
  console.log('   3. Eliminar archivos .backup una vez verificado');
  console.log('   4. Eliminar carpetas de Requests antiguos');
  
  console.log('\n🎉 Migración completada!');
}

// Ejecutar script
if (require.main === module) {
  main();
}

module.exports = { migrateFile, findTSXFiles, MIGRATION_MAP };
