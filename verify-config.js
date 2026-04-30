#!/usr/bin/env node
/**
 * Script de verificación de configuración
 * Ejecutar: node verify-config.js
 */

require('dotenv').config();

console.log('\n🔍 VERIFICACIÓN DE CONFIGURACIÓN - Expense Tracker OCR\n');
console.log('='.repeat(60));

let errors = 0;
let warnings = 0;

// Función helper
function checkEnv(key, required = false, expected = null) {
  const value = process.env[key];
  const exists = value !== undefined && value !== '';
  
  if (required && !exists) {
    console.log(`❌ ${key}: NO CONFIGURADO (OBLIGATORIO)`);
    errors++;
    return false;
  }
  
  if (exists) {
    // Ocultar valores sensibles
    const isSensitive = key.includes('KEY') || key.includes('SECRET') || key.includes('PASSWORD');
    const displayValue = isSensitive 
      ? `${value.substring(0, 8)}...` 
      : value;
    
    if (expected && value !== expected) {
      console.log(`⚠️  ${key}: "${displayValue}" (valor por defecto, cámbialo)`);
      warnings++;
    } else {
      console.log(`✅ ${key}: ${displayValue}`);
    }
    return true;
  } else {
    console.log(`ℹ️  ${key}: No configurado (opcional)`);
    return false;
  }
}

console.log('\n📊 BASE DE DATOS\n' + '-'.repeat(60));
checkEnv('DATABASE_URL', true);

console.log('\n🔐 AUTENTICACIÓN\n' + '-'.repeat(60));
checkEnv('JWT_SECRET', false, 'tu-secreto-super-seguro-cambialo-en-produccion');

console.log('\n💾 ALMACENAMIENTO\n' + '-'.repeat(60));
const storageProvider = process.env.STORAGE_PROVIDER || 'disabled';
checkEnv('STORAGE_PROVIDER');

if (storageProvider === 'cloudinary') {
  checkEnv('CLOUDINARY_CLOUD_NAME', true);
  checkEnv('CLOUDINARY_API_KEY', true);
  checkEnv('CLOUDINARY_API_SECRET', true);
} else if (storageProvider === 'local') {
  checkEnv('LOCAL_UPLOAD_DIR');
} else if (storageProvider === 'disabled') {
  console.log('ℹ️  Storage deshabilitado - Los archivos NO se guardarán');
}

console.log('\n🤖 PROVEEDOR LLM\n' + '-'.repeat(60));
const llmProvider = process.env.LLM_PROVIDER || 'openai';
checkEnv('LLM_PROVIDER');

if (llmProvider === 'openai') {
  checkEnv('OPENAI_API_KEY', true);
  checkEnv('OPENAI_MODEL');
} else if (llmProvider === 'openrouter') {
  checkEnv('OPENROUTER_API_KEY', true);
  checkEnv('OPENROUTER_MODEL');
  checkEnv('SITE_URL');
} else if (llmProvider === 'generic') {
  checkEnv('GENERIC_LLM_BASE_URL', true);
  checkEnv('GENERIC_LLM_API_KEY', true);
  checkEnv('GENERIC_LLM_MODEL', true);
}

console.log('\n📸 PROVEEDOR OCR\n' + '-'.repeat(60));
const ocrProvider = process.env.OCR_PROVIDER || 'llm';
checkEnv('OCR_PROVIDER');

if (ocrProvider === 'generic') {
  checkEnv('OCR_API_URL', true);
  checkEnv('OCR_API_KEY');
} else if (ocrProvider === 'llm') {
  console.log('✅ Usando LLM con vision para OCR (recomendado)');
}

console.log('\n⚙️  CONFIGURACIÓN AVANZADA\n' + '-'.repeat(60));
checkEnv('LLM_TEMPERATURE');
checkEnv('LLM_MAX_TOKENS');
checkEnv('DEBUG_MODE');

console.log('\n' + '='.repeat(60));
console.log('\n📋 RESUMEN:\n');

if (errors > 0) {
  console.log(`❌ ${errors} error(es) crítico(s) - Revisa las variables obligatorias`);
}

if (warnings > 0) {
  console.log(`⚠️  ${warnings} advertencia(s) - Considera cambiar valores por defecto`);
}

if (errors === 0 && warnings === 0) {
  console.log('✅ Configuración correcta - Todo listo para usar');
}

console.log('\n📚 Documentación:');
console.log('   - CONFIGURATION.md para guía completa');
console.log('   - CHATBOT.md para info del asistente IA');
console.log('   - .env.example para referencia de variables\n');

// Validación especial de DATABASE_URL
if (process.env.DATABASE_URL?.includes('usuario:password')) {
  console.log('⚠️  IMPORTANTE: Cambia DATABASE_URL con tus credenciales reales de PostgreSQL');
  console.log('   Ejemplo: postgresql://postgres:tu_password@localhost:5432/expense_tracker\n');
}

// Salir con código de error si hay problemas críticos
process.exit(errors > 0 ? 1 : 0);
