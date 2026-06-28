# ⚙️ Guía de Configuración - Expense Tracker OCR

Este documento explica cómo configurar el sistema de forma agnóstica para usar diferentes proveedores de almacenamiento y LLM.

## 📋 Tabla de Contenidos

1. [Configuración Rápida](#configuración-rápida)
2. [Proveedores de Almacenamiento](#proveedores-de-almacenamiento)
3. [Proveedores LLM](#proveedores-llm)
4. [Ejemplos de Configuración](#ejemplos-de-configuración)
5. [Solución de Problemas](#solución-de-problemas)

---

## 🚀 Configuración Rápida

### 1. Copia el archivo de ejemplo

```bash
cp .env.example .env
```

### 2. Edita `.env` con tus credenciales

```env
DATABASE_URL="postgresql://usuario:password@localhost:5432/expense_tracker"
STORAGE_PROVIDER="disabled"  # Para pruebas sin almacenar archivos
LLM_PROVIDER="openai"
OPENAI_API_KEY="tu-api-key-aqui"
```

### 3. Sincroniza la base de datos

```bash
npx prisma db push
npx prisma db seed
```

### 4. Inicia el servidor

```bash
npm run dev
```

---

## 💾 Proveedores de Almacenamiento

El sistema soporta 3 modos de almacenamiento de archivos (recibos/facturas):

### Opción 1: **Disabled** (Sin almacenamiento) ⭐ Recomendado para pruebas

```env
STORAGE_PROVIDER="disabled"
```

**Características:**
- ✅ No requiere configuración adicional
- ✅ Ideal para desarrollo y pruebas
- ✅ No almacena archivos físicos
- ❌ Los recibos no se guardan (campo `receipt` será `null`)
- ✅ El OCR y análisis funcionan normalmente

**Cuándo usar:**
- Desarrollo local
- Pruebas de funcionalidad
- Cuando no necesitas guardar los archivos originales

---

### Opción 2: **Local** (Sistema de archivos)

```env
STORAGE_PROVIDER="local"
LOCAL_UPLOAD_DIR="uploads/receipts"
```

**Características:**
- ✅ No requiere servicios externos
- ✅ Archivos guardados en `public/uploads/receipts/`
- ✅ URLs relativas: `/uploads/receipts/archivo.jpg`
- ❌ No tiene CDN
- ❌ Backups manuales
- ⚠️  No recomendado para producción escalable

**Cuándo usar:**
- Desarrollo local con almacenamiento persistente
- Pruebas de integración
- Aplicaciones pequeñas sin necesidad de CDN

**Nota:** Asegúrate de agregar `/public/uploads/` a `.gitignore`

---

### Opción 3: **Cloudinary** (Cloud Storage) ⭐ Recomendado para producción

```env
STORAGE_PROVIDER="cloudinary"
CLOUDINARY_CLOUD_NAME="tu-cloud-name"
CLOUDINARY_API_KEY="123456789"
CLOUDINARY_API_SECRET="tu-secret"
```

**Características:**
- ✅ CDN global (acceso rápido desde cualquier lugar)
- ✅ Transformaciones automáticas (resize, optimize)
- ✅ Backups incluidos
- ✅ URLs públicas permanentes
- ✅ 25 GB gratis
- ❌ Requiere cuenta en Cloudinary

**Cuándo usar:**
- Producción
- Múltiples usuarios
- Necesitas CDN y optimización de imágenes

**Crear cuenta:** https://cloudinary.com/users/register/free

---

## 🤖 Proveedores LLM

El sistema soporta múltiples proveedores de IA para OCR y chatbot:

### Opción 1: **OpenAI** (Recomendado)

```env
LLM_PROVIDER="openai"
OPENAI_API_KEY="sk-..."
OPENAI_MODEL="gpt-4o"  # o "gpt-3.5-turbo", "gpt-4-turbo"
```

**Modelos disponibles:**
- `gpt-4o` - Mejor para OCR Vision (recomendado)
- `gpt-4-turbo` - Más preciso pero más caro
- `gpt-3.5-turbo` - Más económico, menos preciso

**Obtener API Key:** https://platform.openai.com/api-keys

---

### Opción 2: **OpenRouter** (Acceso a múltiples modelos) ⭐

```env
LLM_PROVIDER="openrouter"
OPENROUTER_API_KEY="sk-or-v1-..."
OPENROUTER_MODEL="anthropic/claude-3.5-sonnet"
```

**Modelos populares:**

| Modelo | Descripción | Costo |
|--------|-------------|-------|
| `anthropic/claude-3.5-sonnet` | Excelente balance calidad/precio | $$ |
| `meta-llama/llama-3.1-70b-instruct` | Open source, muy bueno | $ |
| `google/gemini-pro-1.5` | Vision capabilities | $$ |
| `openai/gpt-4-turbo` | OpenAI via OpenRouter | $$$ |
| `mistralai/mixtral-8x7b-instruct` | Económico y rápido | $ |

**Ver todos:** https://openrouter.ai/models

**Obtener API Key:** https://openrouter.ai/keys

**Ventajas:**
- ✅ Un solo API key para múltiples modelos
- ✅ Cambiar de modelo sin cambiar código
- ✅ Precios competitivos
- ✅ Pay-as-you-go

---

### Opción 3: **Generic** (Cualquier API compatible con OpenAI)

```env
LLM_PROVIDER="generic"
GENERIC_LLM_BASE_URL="https://api.ejemplo.com/v1"
GENERIC_LLM_API_KEY="tu-api-key"
GENERIC_LLM_MODEL="nombre-del-modelo"
```

**Proveedores compatibles:**
- Together AI
- Anyscale
- Perplexity
- Azure OpenAI
- Modelos locales con Ollama + OpenAI wrapper

---

## 📚 Ejemplos de Configuración

### Ejemplo 1: Desarrollo Local (Sin costos)

```env
# Base de datos local
DATABASE_URL="postgresql://postgres:password@localhost:5432/expense_tracker"

# Sin almacenamiento de archivos
STORAGE_PROVIDER="disabled"

# OpenAI para OCR
LLM_PROVIDER="openai"
OPENAI_API_KEY="sk-..."
OPENAI_MODEL="gpt-3.5-turbo"  # Más económico

LLM_TEMPERATURE="0.7"
LLM_MAX_TOKENS="1500"
```

---

### Ejemplo 2: Producción con Cloudinary + OpenAI

```env
DATABASE_URL="postgresql://usuario:pass@host:5432/expense_tracker"

# Cloudinary para archivos
STORAGE_PROVIDER="cloudinary"
CLOUDINARY_CLOUD_NAME="mi-cloud"
CLOUDINARY_API_KEY="123456789"
CLOUDINARY_API_SECRET="secret"

# OpenAI GPT-4o para mejor OCR
LLM_PROVIDER="openai"
OPENAI_API_KEY="sk-..."
OPENAI_MODEL="gpt-4o"

LLM_TEMPERATURE="0.5"  # Menos creativo, más preciso
LLM_MAX_TOKENS="2000"
```

---

### Ejemplo 3: OpenRouter + Almacenamiento Local

```env
DATABASE_URL="postgresql://..."

# Almacenamiento local
STORAGE_PROVIDER="local"
LOCAL_UPLOAD_DIR="uploads/receipts"

# OpenRouter con Claude Sonnet
LLM_PROVIDER="openrouter"
OPENROUTER_API_KEY="sk-or-v1-..."
OPENROUTER_MODEL="anthropic/claude-3.5-sonnet"

SITE_URL="http://localhost:3000"
LLM_TEMPERATURE="0.7"
LLM_MAX_TOKENS="1500"
```

---

### Ejemplo 4: Solo Base de Datos (Pruebas extremas)

```env
DATABASE_URL="postgresql://..."

# Sin archivos
STORAGE_PROVIDER="disabled"

# Sin IA (fallará OCR, chatbot no funcionará)
# Útil solo para probar CRUD básico de gastos
```

---

## 🔧 Configuración Avanzada

### Parámetros del LLM

```env
# Creatividad (0.0 = determinista, 2.0 = muy creativo)
LLM_TEMPERATURE="0.7"

# Longitud máxima de respuesta
LLM_MAX_TOKENS="1500"

# Habilitar logs detallados
DEBUG_MODE="true"
```

### Temperatura recomendada por tarea:

| Tarea | Temperatura | Razón |
|-------|-------------|-------|
| OCR parsing | 0.3 - 0.5 | Necesitas precisión |
| Chatbot conversacional | 0.7 - 0.9 | Más natural |
| Categorización | 0.5 | Balance |
| Generación de reportes | 0.3 | Consistencia |

---

## 🐛 Solución de Problemas

### Error: "OPENAI_API_KEY no configurada"

**Solución:**
```env
LLM_PROVIDER="openai"
OPENAI_API_KEY="sk-tu-api-key-aqui"
```

---

### Error: "Cloudinary no configurado"

Si ves en consola: `⚠️ Cloudinary no configurado, usando disabled`

**Opción 1:** Configurar Cloudinary
```env
STORAGE_PROVIDER="cloudinary"
CLOUDINARY_CLOUD_NAME="..."
CLOUDINARY_API_KEY="..."
CLOUDINARY_API_SECRET="..."
```

**Opción 2:** Cambiar a local o disabled
```env
STORAGE_PROVIDER="disabled"
```

---

### Los archivos no se guardan

**Verifica:**
1. `STORAGE_PROVIDER` está configurado correctamente
2. Si es "local", verifica permisos en carpeta `public/`
3. Revisa logs en consola del servidor

---

### OCR devuelve resultados vacíos

**Posibles causas:**
1. Imagen borrosa o ilegible
2. Modelo LLM inadecuado (usa gpt-4o para vision)
3. API key sin créditos

**Solución:**
```env
OPENAI_MODEL="gpt-4o"  # Asegurar modelo con vision
```

---

### Chatbot no funciona

**Verifica:**
1. LLM configurado correctamente
2. API key válida
3. Modelo soporta function calling (no todos lo hacen)

**Modelos recomendados con function calling:**
- `gpt-4o`
- `gpt-4-turbo`
- `anthropic/claude-3.5-sonnet` (OpenRouter)

---

## 🔐 Seguridad

### Variables sensibles

**NUNCA** commits estos valores al repositorio:
- `OPENAI_API_KEY`
- `OPENROUTER_API_KEY`
- `CLOUDINARY_API_SECRET`
- `DATABASE_URL` (con password real)
- `JWT_SECRET`

### .gitignore debe incluir:

```gitignore
.env
.env.local
.env.production
public/uploads/
```

---

## 📊 Comparación de Costos

### Estimación para 1000 recibos procesados:

| Configuración | Costo Mensual | Pros |
|---------------|---------------|------|
| Disabled + OpenAI | ~$5 | Solo IA |
| Local + OpenAI | ~$5 | Sin costos de storage |
| Cloudinary + OpenAI | ~$5 | Plan gratuito Cloudinary |
| OpenRouter (Claude) | ~$3 | Más económico |

**Nota:** Costos aproximados, dependen del uso real.

---

## 🎯 Recomendaciones Finales

### Para Desarrollo:
```env
STORAGE_PROVIDER="disabled"
LLM_PROVIDER="openai"
OPENAI_MODEL="gpt-3.5-turbo"
```

### Para Producción:
```env
STORAGE_PROVIDER="cloudinary"
LLM_PROVIDER="openai"
OPENAI_MODEL="gpt-4o"
```

### Para Máxima Flexibilidad:
```env
STORAGE_PROVIDER="local"  # o cloudinary según necesidad
LLM_PROVIDER="openrouter"
OPENROUTER_MODEL="anthropic/claude-3.5-sonnet"
```

---

## 📞 Soporte

Si tienes problemas:
1. Revisa los logs en consola del servidor
2. Verifica que `.env` esté en la raíz del proyecto
3. Reinicia el servidor después de cambiar `.env`
4. Consulta CHATBOT.md para detalles del chatbot

---

**Última actualización:** 2026-04-30
