# 🔄 Changelog - Sistema Agnóstico

## v2.0.0 - 2026-04-30

### 🎯 Objetivo
Hacer el sistema completamente agnóstico y configurable mediante variables de entorno, permitiendo usar diferentes proveedores de almacenamiento y LLM.

---

## ✨ Cambios Principales

### 1. Sistema de Storage Agnóstico

**Archivos Nuevos:**
- `src/lib/storageProvider.ts` - Factory para proveedores de almacenamiento
- `src/lib/storageProviders/cloudinary.ts` - Provider de Cloudinary
- `src/lib/storageProviders/local.ts` - Provider de almacenamiento local
- `.env.example` - Plantilla completa de configuración

**Proveedores Disponibles:**
- ✅ **Cloudinary** - CDN cloud (producción)
- ✅ **Local** - Sistema de archivos (`public/uploads/`)
- ✅ **Disabled** - Sin almacenamiento (ideal para pruebas)

**Variable de Configuración:**
```env
STORAGE_PROVIDER="disabled"  # o "cloudinary" o "local"
```

---

### 2. Sistema de LLM Agnóstico

**Archivos Nuevos:**
- `src/lib/llmProviders/openrouter.ts` - Provider de OpenRouter
- `src/lib/llmProviders/generic.ts` - Provider genérico

**Archivos Modificados:**
- `src/lib/llmProvider.ts` - Factory mejorado con múltiples providers
- `src/lib/llmProviders/openai.ts` - Refactorizado con interface común

**Proveedores Disponibles:**
- ✅ **OpenAI** - GPT-4o, GPT-3.5-turbo, etc.
- ✅ **OpenRouter** - Claude, Llama, Gemini, Mixtral, etc.
- ✅ **Generic** - Cualquier API compatible con OpenAI

**Variables de Configuración:**
```env
LLM_PROVIDER="openai"  # o "openrouter" o "generic"
OPENAI_API_KEY="..."
OPENROUTER_API_KEY="..."
OPENROUTER_MODEL="anthropic/claude-3.5-sonnet"
```

---

### 3. Endpoints Actualizados

**src/app/api/ocr/route.ts:**
- ❌ Removed: Import directo de `cloudinary.ts`
- ✅ Added: `getStorageProvider()` dinámico
- ✅ Added: Logs informativos sobre proveedor usado
- ✅ Added: Validación de API keys según proveedor

**src/app/api/chatbot/route.ts:**
- ❌ Removed: Cliente OpenAI hardcodeado
- ✅ Added: `getLlmProvider()` dinámico
- ✅ Added: Soporte para múltiples modelos LLM

---

### 4. Documentación

**Archivos Nuevos:**
- `CONFIGURATION.md` - Guía completa de configuración (47 KB)
  - Ejemplos de todas las combinaciones
  - Comparación de costos
  - Solución de problemas
  - Recomendaciones por caso de uso

**Archivos Actualizados:**
- `README.md` - Actualizado con nuevas características
- `.env.example` - Plantilla completa con todos los providers

---

## 📊 Comparación Antes/Después

### ANTES (v1.x)

```env
# Configuración rígida
DATABASE_URL="postgresql://..."
OPENAI_API_KEY="sk-..."
CLOUDINARY_CLOUD_NAME="..."
CLOUDINARY_API_KEY="..."
CLOUDINARY_API_SECRET="..."
```

**Limitaciones:**
- ❌ Solo OpenAI
- ❌ Solo Cloudinary
- ❌ No se podía probar sin Cloudinary
- ❌ No se podía cambiar de modelo fácilmente

---

### DESPUÉS (v2.0)

```env
# Configuración flexible
DATABASE_URL="postgresql://..."

# Storage: Elige uno
STORAGE_PROVIDER="disabled"  # o "cloudinary" o "local"

# LLM: Elige uno
LLM_PROVIDER="openrouter"
OPENROUTER_MODEL="anthropic/claude-3.5-sonnet"
OPENROUTER_API_KEY="sk-or-..."
```

**Ventajas:**
- ✅ Múltiples proveedores LLM
- ✅ Múltiples opciones de storage
- ✅ Pruebas sin costos externos
- ✅ Cambio de proveedor sin código
- ✅ Configuración vía .env

---

## 🎯 Casos de Uso

### Caso 1: Desarrollo Local (Sin Costos)

```env
STORAGE_PROVIDER="disabled"
LLM_PROVIDER="openai"
OPENAI_MODEL="gpt-3.5-turbo"
```

**Resultado:**
- OCR funciona ✅
- Chatbot funciona ✅
- No se guardan archivos (receipt=null)
- Costo: Solo uso de API OpenAI

---

### Caso 2: Usar Claude en vez de GPT

```env
STORAGE_PROVIDER="local"
LLM_PROVIDER="openrouter"
OPENROUTER_MODEL="anthropic/claude-3.5-sonnet"
```

**Resultado:**
- OCR con Claude ✅
- Chatbot con Claude ✅
- Archivos en `public/uploads/`
- Costo: ~40% más barato que GPT-4

---

### Caso 3: Producción Tradicional

```env
STORAGE_PROVIDER="cloudinary"
LLM_PROVIDER="openai"
OPENAI_MODEL="gpt-4o"
```

**Resultado:**
- Setup original pero configurable
- Máxima calidad OCR
- CDN global

---

## 🔧 Cambios en el Código

### Interface Común para Storage

```typescript
export interface StorageProvider {
  name: string;
  upload(buffer: Buffer, mimeType: string): Promise<string | null>;
}
```

Implementaciones:
- `CloudinaryStorageProvider`
- `LocalStorageProvider`
- Provider disabled (inline)

---

### Interface Común para LLM

```typescript
export interface LlmProvider {
  name: string;
  generate(prompt: string): Promise<string>;
  chat(messages: any[], options?: any): Promise<any>;
}
```

Implementaciones:
- `OpenAiLlmProvider`
- `OpenRouterLlmProvider`
- `GenericLlmProvider`

---

## 🚀 Migración desde v1.x

### Paso 1: Actualizar .env

**ANTES:**
```env
OPENAI_API_KEY="sk-..."
CLOUDINARY_CLOUD_NAME="..."
```

**DESPUÉS:**
```env
STORAGE_PROVIDER="cloudinary"
CLOUDINARY_CLOUD_NAME="..."

LLM_PROVIDER="openai"
OPENAI_API_KEY="sk-..."
```

### Paso 2: Sin cambios en código

El sistema es retrocompatible. Si no defines `STORAGE_PROVIDER` ni `LLM_PROVIDER`, usa valores por defecto.

---

## 📦 Dependencias Agregadas

No hay nuevas dependencias npm. Todo usa las existentes:
- `openai` - Compatible con OpenRouter y otros
- `cloudinary` - Opcional ahora
- `fs/promises` - Built-in de Node.js

---

## ⚠️ Breaking Changes

### Ninguno

El sistema es **retrocompatible**. Los .env antiguos siguen funcionando con warnings informativos en consola.

**Ejemplo de warning:**
```
⚠️  Cloudinary no configurado, usando modo disabled
```

---

## 🐛 Bugs Corregidos

1. ✅ Error cuando Cloudinary no está configurado
2. ✅ Hardcoded "gpt-4o" en chatbot (ahora configurable)
3. ✅ No se podía usar otros LLMs
4. ✅ No se podía probar sin servicios externos

---

## 📈 Mejoras de Performance

- ✅ Modo "disabled" elimina latencia de upload a Cloudinary
- ✅ Storage local más rápido que CDN en desarrollo
- ✅ Lazy loading de providers (solo carga el que uses)

---

## 🔐 Mejoras de Seguridad

- ✅ API keys opcionales por proveedor
- ✅ Validación de configuración al inicio
- ✅ Logs informativos sin exponer secretos
- ✅ .env.example sin valores reales

---

## 📚 Documentación Agregada

1. **CONFIGURATION.md** (nuevo)
   - 400+ líneas de documentación
   - Ejemplos de cada configuración
   - Troubleshooting
   - Comparación de costos

2. **README.md** (actualizado)
   - Nuevas características destacadas
   - Links a documentación específica
   - Emojis para mejor UX

3. **.env.example** (nuevo)
   - Todas las variables disponibles
   - Comentarios explicativos
   - Valores de ejemplo

---

## 🎉 Resumen

Este release convierte Expense Tracker OCR en un sistema:

- ✅ **Agnóstico** - No depende de proveedores específicos
- ✅ **Flexible** - Configurable 100% vía .env
- ✅ **Testeable** - Modo disabled para pruebas
- ✅ **Económico** - Usa proveedores más baratos
- ✅ **Escalable** - Fácil agregar nuevos providers
- ✅ **Documentado** - Guías completas

---

## 🔮 Próximos Pasos Sugeridos

- [ ] Agregar provider para AWS S3
- [ ] Agregar provider para Azure Blob Storage
- [ ] Agregar soporte para modelos locales (Ollama)
- [ ] UI para cambiar provider desde dashboard
- [ ] Métricas de uso por provider

---

**Desarrollado por:** [Tu nombre]
**Fecha:** 2026-04-30
**Versión:** 2.0.0
