# Expense Tracker OCR

Aplicacion de seguimiento de gastos con escaneo de recibos mediante IA (GPT-4o Vision). Construida con Next.js, Prisma y PostgreSQL.

![Screenshot](public/screenshot.png)

## Caracteristicas

- 🔐 Autenticacion de usuarios (registro/login con JWT)
- 💰 CRUD de gastos con categorias
- 📸 Escaneo de recibos con OCR (IA Vision)
- 📦 Soporte de archivos ZIP con selección múltiple
- 📄 Soporte de PDFs además de imágenes
- 🤖 Chatbot IA con 6 herramientas (consultas, estadísticas, creación de gastos)
- 📊 Generación de reportes Excel con 2 hojas
- 🏷️ Auto-categorizacion de gastos con IA
- ⚙️ Administracion de categorias (nombre, icono, color)
- 💵 Presupuestos mensuales por categoria con alertas
- 📈 Dashboard con 4 tipos de graficos (Recharts)
- ☁️ Almacenamiento configurable (Cloudinary, Local, Disabled)
- 🌓 Tema oscuro/claro con persistencia
- 📤 Exportacion de gastos (CSV + Excel)
- 🎯 Drag & drop para subir recibos

## Tech Stack

- **Frontend:** Next.js 16, React 19, Tailwind CSS 4
- **Backend:** Next.js API Routes
- **Base de datos:** PostgreSQL + Prisma ORM
- **IA/OCR:** Configurable (OpenAI, OpenRouter, Generic)
- **Almacenamiento:** Configurable (Cloudinary, Local, Disabled)
- **Graficos:** Recharts
- **Excel:** ExcelJS
- **Archivos:** AdmZip

## Instalacion

```bash
# Clonar el repositorio
git clone https://github.com/fazt/expense-tracker-ocr.git
cd expense-tracker-ocr

# Instalar dependencias
pnpm install

# Configurar variables de entorno
cp .env.example .env
# Editar .env con tus credenciales
```

## Variables de Entorno

El sistema es **completamente configurable**. Ver [CONFIGURATION.md](CONFIGURATION.md) para guía completa.

### Configuración Mínima (Desarrollo):

```env
DATABASE_URL="postgresql://usuario:password@localhost:5432/expense_tracker"
STORAGE_PROVIDER="disabled"  # Sin almacenar archivos
LLM_PROVIDER="openai"
OPENAI_API_KEY="tu-api-key"
```

### Configuración Producción:

```env
DATABASE_URL="postgresql://..."
STORAGE_PROVIDER="cloudinary"  # o "local"
CLOUDINARY_CLOUD_NAME="..."
CLOUDINARY_API_KEY="..."
CLOUDINARY_API_SECRET="..."
LLM_PROVIDER="openai"  # o "openrouter"
OPENAI_API_KEY="..."
```

**Ver `.env.example` para todas las opciones.**

## Base de Datos

```bash
# Sincronizar schema con la base de datos
npx prisma db push

# Ejecutar seed (categorias iniciales)
npx prisma db seed
```

## Desarrollo

```bash
pnpm dev
```

Abrir [http://localhost:3000](http://localhost:3000) en el navegador.

## Documentacion

- **[CONFIGURATION.md](CONFIGURATION.md)** - Guía completa de configuración (Storage, LLM, etc.)
- **[CHATBOT.md](CHATBOT.md)** - Documentación del Asistente IA

## Proveedores Soportados

### Almacenamiento:
- ☁️ **Cloudinary** (recomendado para producción)
- 💾 **Local** (sistema de archivos)
- 🚫 **Disabled** (sin almacenar archivos, ideal para pruebas)

### LLM/IA:
- 🤖 **OpenAI** (GPT-4o, GPT-3.5-turbo, etc.)
- 🌐 **OpenRouter** (acceso a Claude, Llama, Gemini, etc.)
- ⚡ **Generic** (cualquier API compatible con OpenAI)
