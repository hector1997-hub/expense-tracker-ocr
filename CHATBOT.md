# 🤖 Asistente Financiero IA - Documentación

## Descripción General

El Asistente Financiero IA es un chatbot inteligente integrado en Expense Tracker que utiliza **GPT-4o de OpenAI** con **Function Calling** para interactuar con tus datos financieros de forma natural.

## Características Principales

### 🎯 Capacidades del Chatbot

1. **Consulta de Gastos**
   - Listar gastos con filtros (fecha, categoría)
   - Buscar gastos específicos
   - Ver detalles de transacciones

2. **Estadísticas y Análisis**
   - Total gastado por mes/año
   - Promedio de gastos
   - Desglose por categoría con porcentajes
   - Comparativas temporales

3. **Gestión de Presupuestos**
   - Ver presupuestos del mes actual
   - Estado de cada categoría (ok, alerta, excedido)
   - Calcular cuánto queda disponible

4. **Creación de Gastos**
   - Crear gastos mediante lenguaje natural
   - "Añade un gasto de $50 en Alimentación"
   - Asignación automática de categorías

5. **Generación de Reportes Excel**
   - Hojas de cálculo con gastos detallados
   - Resumen por categoría
   - Filtrado por fechas y categorías
   - Descarga automática desde el chat

6. **Información de Categorías**
   - Listar todas las categorías disponibles
   - Ver iconos y colores

## Arquitectura Técnica

### Stack

- **Frontend**: React 19 + Next.js 16
- **API**: Next.js API Routes
- **IA**: OpenAI GPT-4o con Function Calling
- **Excel**: ExcelJS
- **Base de datos**: PostgreSQL + Prisma ORM

### Endpoints

#### `POST /api/chatbot`

Procesa mensajes del usuario y ejecuta herramientas según sea necesario.

**Request:**
```json
{
  "messages": [
    { "role": "user", "content": "¿Cuánto gasté este mes?" }
  ]
}
```

**Response:**
```json
{
  "message": "Este mes has gastado $1,234.56 en total...",
  "toolCalls": [...]
}
```

#### `POST /api/excel`

Genera un archivo Excel con los gastos filtrados.

**Request:**
```json
{
  "startDate": "2026-04-01",
  "endDate": "2026-04-30",
  "categoryName": "Alimentacion"
}
```

**Response:**
Binary Excel file (.xlsx)

### Herramientas (Functions) Disponibles

El chatbot tiene acceso a 6 herramientas:

| Herramienta | Descripción | Parámetros |
|-------------|-------------|------------|
| `get_expenses` | Obtiene lista de gastos | `startDate`, `endDate`, `categoryName`, `limit` |
| `get_statistics` | Calcula estadísticas | `month`, `year` |
| `create_expense` | Crea un nuevo gasto | `amount`, `description`, `categoryName`, `date` |
| `get_budgets` | Obtiene presupuestos y estado | `month`, `year` |
| `get_categories` | Lista todas las categorías | - |
| `generate_excel` | Genera reporte Excel | `startDate`, `endDate`, `categoryName` |

### Flujo de Function Calling

```mermaid
sequenceDiagram
    Usuario->>Frontend: Escribe mensaje
    Frontend->>API Chatbot: POST /api/chatbot
    API Chatbot->>OpenAI: Chat completion con tools
    OpenAI-->>API Chatbot: tool_calls
    API Chatbot->>Prisma: Ejecuta función (ej: get_expenses)
    Prisma-->>API Chatbot: Resultado
    API Chatbot->>OpenAI: Envía resultado de tool
    OpenAI-->>API Chatbot: Respuesta en lenguaje natural
    API Chatbot-->>Frontend: message
    Frontend-->>Usuario: Muestra respuesta
```

## Ejemplos de Uso

### Consultas de Información

```
Usuario: "¿Cuánto gasté en transporte este mes?"
Bot: "En abril 2026 has gastado $145.50 en Transporte, 
      distribuido en 8 gastos. El promedio por gasto es $18.19."
```

```
Usuario: "Muéstrame mis últimos 5 gastos"
Bot: "Aquí están tus últimos 5 gastos:
      1. $45.00 - Supermercado (Alimentación) - 28/04/2026
      2. $12.50 - Uber (Transporte) - 27/04/2026
      ..."
```

### Creación de Gastos

```
Usuario: "Crea un gasto de $30 en Entretenimiento por el cine de anoche"
Bot: "✓ Gasto creado exitosamente:
     • Monto: $30.00
     • Descripción: cine de anoche
     • Categoría: Entretenimiento
     • Fecha: 29/04/2026"
```

### Análisis y Estadísticas

```
Usuario: "¿Cómo van mis presupuestos?"
Bot: "Estado de tus presupuestos para abril 2026:
     
     ✓ Alimentación: $450/$500 (90%) - Alerta
     ⚠ Transporte: $320/$300 (107%) - Excedido
     ✓ Entretenimiento: $80/$200 (40%) - OK"
```

### Generación de Reportes

```
Usuario: "Genera un Excel con todos mis gastos de abril"
Bot: "He generado tu reporte Excel con 45 gastos del mes de abril 2026.
     
     📊 El archivo incluye:
     • Hoja 1: Gastos detallados
     • Hoja 2: Resumen por categoría
     
     [Botón: Descargar Excel]"
```

## Características del Excel Generado

### Hoja 1: Gastos Detallados

| Columna | Descripción |
|---------|-------------|
| Fecha | Fecha del gasto (YYYY-MM-DD) |
| Categoría | Nombre de la categoría |
| Descripción | Descripción del gasto |
| Monto | Cantidad gastada (formato moneda) |
| Recibo | "Sí" si tiene recibo adjunto |
| Texto OCR | Texto extraído del recibo (si aplica) |

**Características:**
- Header con color azul índigo y texto blanco
- Columna de monto con formato de moneda ($#,##0.00)
- Fila de TOTAL al final con fondo gris
- Bordes en todas las celdas
- Primera fila congelada para scroll

### Hoja 2: Resumen por Categoría

| Columna | Descripción |
|---------|-------------|
| Categoría | Nombre de la categoría |
| Cantidad | Número de gastos |
| Total | Suma total gastada |
| Promedio | Monto promedio por gasto |
| % del Total | Porcentaje respecto al total general |

**Características:**
- Header con color verde esmeralda
- Categorías ordenadas por total descendente
- Formatos de moneda aplicados

## Interfaz de Usuario

### Componentes

1. **Chat Container**
   - Área de mensajes con scroll automático
   - Mensajes del usuario (azul índigo, derecha)
   - Mensajes del bot (gris, izquierda)
   - Timestamps en cada mensaje

2. **Input Area**
   - Textarea con auto-resize
   - Enter para enviar
   - Shift+Enter para nueva línea
   - Botón de envío con icono

3. **Sugerencias Iniciales**
   - 5 sugerencias predefinidas
   - Se muestran solo al inicio
   - Click para autocompletar

4. **Indicador de Carga**
   - 3 puntos animados mientras el bot procesa

5. **Botón de Descarga Excel**
   - Aparece automáticamente cuando el bot menciona "Excel"
   - Descarga directa al hacer click

### Estados Visuales

- **Normal**: Fondo blanco/gris oscuro según tema
- **Loading**: Spinner en botón de envío
- **Error**: Mensaje en rojo del asistente
- **Success**: Confirmación con ✓

## Configuración

### Variables de Entorno Requeridas

```env
# OpenAI (obligatorio)
OPENAI_API_KEY=sk-...

# Base de datos (obligatorio)
DATABASE_URL=postgresql://...

# Cloudinary (opcional, para recibos)
CLOUDINARY_CLOUD_NAME=...
CLOUDINARY_API_KEY=...
CLOUDINARY_API_SECRET=...
```

### Modelo de IA

Por defecto usa `gpt-4o`. Puedes cambiarlo en `src/app/api/chatbot/route.ts`:

```typescript
const response = await openai.chat.completions.create({
  model: "gpt-4o", // Cambiar a gpt-4, gpt-3.5-turbo, etc.
  messages: allMessages,
  tools,
  temperature: 0.7, // Ajustar creatividad (0-2)
});
```

## Personalización

### Agregar Nueva Herramienta

1. **Definir la herramienta en `tools`:**

```typescript
{
  type: "function",
  function: {
    name: "delete_expense",
    description: "Elimina un gasto por su ID",
    parameters: {
      type: "object",
      properties: {
        expenseId: {
          type: "string",
          description: "ID del gasto a eliminar",
        },
      },
      required: ["expenseId"],
    },
  },
}
```

2. **Implementar la función:**

```typescript
async function deleteExpense(userId: string, params: any) {
  const expense = await prisma.expense.findFirst({
    where: { id: params.expenseId, userId },
  });
  
  if (!expense) {
    return { error: "Gasto no encontrado" };
  }
  
  await prisma.expense.delete({ where: { id: params.expenseId } });
  
  return { success: true, message: "Gasto eliminado" };
}
```

3. **Agregar al switch de `executeTool`:**

```typescript
case "delete_expense":
  return await deleteExpense(userId, args);
```

### Modificar el Prompt del Sistema

Edita el `systemMessage` en `src/app/api/chatbot/route.ts`:

```typescript
const systemMessage = {
  role: "system",
  content: `Tu personalización aquí...`,
};
```

## Mejores Prácticas

### Para Usuarios

1. **Sé específico**: "Gastos de transporte en marzo" mejor que "mis gastos"
2. **Usa lenguaje natural**: El bot entiende contexto conversacional
3. **Pide aclaraciones**: Si no entiendes algo, pregunta de nuevo
4. **Revisa antes de crear**: Cuando crees gastos, verifica los datos

### Para Desarrolladores

1. **Validación**: Siempre valida datos antes de operaciones destructivas
2. **Manejo de errores**: Captura excepciones en las funciones de herramientas
3. **Logs**: Usa `console.error` para debugging en producción
4. **Rate limiting**: Considera limitar llamadas a OpenAI por usuario
5. **Caché**: Implementa caché para consultas frecuentes (estadísticas, categorías)

## Limitaciones Conocidas

1. **No puede editar gastos existentes** (solo crear nuevos)
2. **No puede eliminar gastos**
3. **No procesa imágenes directamente** (usa el endpoint /api/ocr por separado)
4. **Límite de contexto**: Conversaciones muy largas pueden perder contexto
5. **Categorías fijas**: Debe usar las categorías existentes en la BD

## Roadmap Futuro

- [ ] Edición de gastos mediante chat
- [ ] Eliminación de gastos con confirmación
- [ ] Análisis de recibos enviados directamente al chat
- [ ] Gráficos generados en el chat (Chart.js)
- [ ] Exportación a PDF además de Excel
- [ ] Recordatorios y alertas proactivas
- [ ] Integración con calendario
- [ ] Sugerencias de ahorro basadas en patrones

## Troubleshooting

### El bot no responde

1. Verifica que `OPENAI_API_KEY` esté configurada
2. Revisa los logs del servidor (consola)
3. Chequea límites de rate limit de OpenAI

### Excel no se descarga

1. Verifica que haya gastos que cumplan los filtros
2. Revisa permisos de descarga del navegador
3. Comprueba que ExcelJS esté instalado

### Herramientas no se ejecutan

1. Verifica formato de parámetros en la definición
2. Revisa que el nombre en `executeTool` coincida
3. Comprueba logs de errores de Prisma

## Soporte

Para reportar bugs o solicitar features:
- GitHub Issues: [tu-repo]/issues
- Email: [tu-email]

---

**Desarrollado con ❤️ usando OpenAI GPT-4o y Next.js 16**
