import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getLlmProvider } from "@/lib/llmProvider";
import type OpenAI from "openai";

// Definición de herramientas disponibles para el chatbot
const tools: OpenAI.Chat.Completions.ChatCompletionTool[] = [
  {
    type: "function",
    function: {
      name: "get_expenses",
      description: "Obtiene la lista de gastos del usuario con filtros opcionales",
      parameters: {
        type: "object",
        properties: {
          startDate: {
            type: "string",
            description: "Fecha inicial en formato YYYY-MM-DD (opcional)",
          },
          endDate: {
            type: "string",
            description: "Fecha final en formato YYYY-MM-DD (opcional)",
          },
          categoryName: {
            type: "string",
            description: "Nombre de categoría para filtrar (opcional, ej: 'Alimentacion')",
          },
          limit: {
            type: "number",
            description: "Número máximo de resultados (por defecto 50)",
          },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_statistics",
      description: "Calcula estadísticas de gastos (total, promedio, por categoría)",
      parameters: {
        type: "object",
        properties: {
          month: {
            type: "number",
            description: "Mes (1-12, opcional)",
          },
          year: {
            type: "number",
            description: "Año (opcional)",
          },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "create_expense",
      description: "Crea un nuevo gasto para el usuario",
      parameters: {
        type: "object",
        properties: {
          amount: {
            type: "number",
            description: "Monto del gasto",
          },
          description: {
            type: "string",
            description: "Descripción del gasto",
          },
          categoryName: {
            type: "string",
            description: "Nombre de la categoría",
          },
          date: {
            type: "string",
            description: "Fecha en formato YYYY-MM-DD (opcional, usa hoy si no se especifica)",
          },
        },
        required: ["amount", "description", "categoryName"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_budgets",
      description: "Obtiene los presupuestos del usuario y su estado actual",
      parameters: {
        type: "object",
        properties: {
          month: {
            type: "number",
            description: "Mes (1-12, opcional, usa el mes actual si no se especifica)",
          },
          year: {
            type: "number",
            description: "Año (opcional, usa el año actual si no se especifica)",
          },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "generate_excel",
      description: "Genera un archivo Excel con los gastos del usuario según filtros",
      parameters: {
        type: "object",
        properties: {
          startDate: {
            type: "string",
            description: "Fecha inicial YYYY-MM-DD (opcional)",
          },
          endDate: {
            type: "string",
            description: "Fecha final YYYY-MM-DD (opcional)",
          },
          categoryName: {
            type: "string",
            description: "Categoría específica (opcional)",
          },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_categories",
      description: "Obtiene todas las categorías disponibles",
      parameters: {
        type: "object",
        properties: {},
      },
    },
  },
];

// Funciones de herramientas
async function getExpenses(userId: string, params: any) {
  const where: any = { userId };

  if (params.categoryName) {
    where.category = { name: { contains: params.categoryName, mode: "insensitive" } };
  }

  if (params.startDate || params.endDate) {
    where.date = {};
    if (params.startDate) where.date.gte = new Date(params.startDate);
    if (params.endDate) where.date.lte = new Date(params.endDate);
  }

  const expenses = await prisma.expense.findMany({
    where,
    include: { category: { select: { name: true, color: true } } },
    orderBy: { date: "desc" },
    take: params.limit || 50,
  });

  return expenses.map((e) => ({
    id: e.id,
    amount: e.amount,
    description: e.description,
    date: e.date.toISOString().split("T")[0],
    category: e.category.name,
    hasReceipt: !!e.receipt,
  }));
}

async function getStatistics(userId: string, params: any) {
  const now = new Date();
  const month = params.month || now.getMonth() + 1;
  const year = params.year || now.getFullYear();

  const startDate = new Date(year, month - 1, 1);
  const endDate = new Date(year, month, 0, 23, 59, 59);

  const expenses = await prisma.expense.findMany({
    where: {
      userId,
      date: { gte: startDate, lte: endDate },
    },
    include: { category: true },
  });

  const total = expenses.reduce((sum, e) => sum + e.amount, 0);
  const count = expenses.length;
  const average = count > 0 ? total / count : 0;

  const byCategory: Record<string, { total: number; count: number }> = {};
  expenses.forEach((e) => {
    if (!byCategory[e.category.name]) {
      byCategory[e.category.name] = { total: 0, count: 0 };
    }
    byCategory[e.category.name].total += e.amount;
    byCategory[e.category.name].count += 1;
  });

  return {
    month,
    year,
    total: Math.round(total * 100) / 100,
    count,
    average: Math.round(average * 100) / 100,
    byCategory: Object.entries(byCategory).map(([name, data]) => ({
      category: name,
      total: Math.round(data.total * 100) / 100,
      count: data.count,
      percentage: Math.round((data.total / total) * 100 * 10) / 10,
    })),
  };
}

async function createExpense(userId: string, params: any) {
  const category = await prisma.category.findFirst({
    where: { name: { contains: params.categoryName, mode: "insensitive" } },
  });

  if (!category) {
    return { error: `Categoría '${params.categoryName}' no encontrada` };
  }

  const expense = await prisma.expense.create({
    data: {
      userId,
      categoryId: category.id,
      amount: params.amount,
      description: params.description,
      date: params.date ? new Date(params.date) : new Date(),
    },
  });

  return {
    success: true,
    expense: {
      id: expense.id,
      amount: expense.amount,
      description: expense.description,
      date: expense.date.toISOString().split("T")[0],
      category: category.name,
    },
  };
}

async function getBudgets(userId: string, params: any) {
  const now = new Date();
  const month = params.month || now.getMonth() + 1;
  const year = params.year || now.getFullYear();

  const budgets = await prisma.budget.findMany({
    where: { userId, month, year },
    include: { category: true },
  });

  const startDate = new Date(year, month - 1, 1);
  const endDate = new Date(year, month, 0, 23, 59, 59);

  const results = await Promise.all(
    budgets.map(async (budget) => {
      const spent = await prisma.expense.aggregate({
        where: {
          userId,
          categoryId: budget.categoryId,
          date: { gte: startDate, lte: endDate },
        },
        _sum: { amount: true },
      });

      const spentAmount = spent._sum.amount || 0;
      const remaining = budget.amount - spentAmount;
      const percentage = Math.round((spentAmount / budget.amount) * 100);

      return {
        category: budget.category.name,
        budget: budget.amount,
        spent: Math.round(spentAmount * 100) / 100,
        remaining: Math.round(remaining * 100) / 100,
        percentage,
        status:
          percentage >= 100 ? "excedido" : percentage >= 80 ? "alerta" : "ok",
      };
    })
  );

  return { month, year, budgets: results };
}

async function getCategories() {
  const categories = await prisma.category.findMany({
    orderBy: { name: "asc" },
  });
  return categories.map((c) => ({ id: c.id, name: c.name, icon: c.icon, color: c.color }));
}

async function generateExcel(userId: string, params: any) {
  // Esta función devuelve un ID temporal que el frontend usará para descargar
  // El Excel se generará en otro endpoint dedicado
  const filterId = `excel_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  
  return {
    success: true,
    message: "Archivo Excel listo para descargar",
    downloadId: filterId,
    filters: params,
  };
}

// Ejecutar herramienta
async function executeTool(userId: string, name: string, args: any) {
  switch (name) {
    case "get_expenses":
      return await getExpenses(userId, args);
    case "get_statistics":
      return await getStatistics(userId, args);
    case "create_expense":
      return await createExpense(userId, args);
    case "get_budgets":
      return await getBudgets(userId, args);
    case "get_categories":
      return await getCategories();
    case "generate_excel":
      return await generateExcel(userId, args);
    default:
      return { error: "Herramienta no reconocida" };
  }
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  try {
    const { messages } = await req.json();

    if (!messages || !Array.isArray(messages)) {
      return NextResponse.json({ error: "Se requiere un array de mensajes" }, { status: 400 });
    }

    // Agregar contexto del sistema
    const systemMessage: OpenAI.Chat.Completions.ChatCompletionMessageParam = {
      role: "system",
      content: `Eres un asistente financiero inteligente integrado en la aplicación Expense Tracker.
Tu trabajo es ayudar al usuario a gestionar sus gastos, responder preguntas sobre sus finanzas y generar reportes.

Contexto:
- El usuario puede subir facturas y recibos para procesarlos con OCR
- Puedes consultar gastos, crear nuevos gastos, ver presupuestos y generar reportes Excel
- Siempre responde en español de forma amigable y profesional
- Cuando el usuario pida generar un Excel, usa la herramienta generate_excel
- Si necesitas fechas, el formato es YYYY-MM-DD
- Las categorías disponibles son: Alimentacion, Transporte, Entretenimiento, Salud, Educacion, Servicios, Compras, Otros

Hoy es ${new Date().toISOString().split("T")[0]}.`,
    };

    const allMessages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
      systemMessage,
      ...messages,
    ];

    // Usar el proveedor LLM configurado
    const llm = await getLlmProvider();
    let response = await llm.chat(allMessages, {
      tools,
      temperature: 0.7,
    });

    let assistantMessage = response.choices[0].message;

    // Procesar llamadas a herramientas
    while (assistantMessage.tool_calls && assistantMessage.tool_calls.length > 0) {
      allMessages.push(assistantMessage);

      for (const toolCall of assistantMessage.tool_calls) {
        const functionName = toolCall.function.name;
        const functionArgs = JSON.parse(toolCall.function.arguments);

        const result = await executeTool(session.userId, functionName, functionArgs);

        allMessages.push({
          role: "tool",
          tool_call_id: toolCall.id,
          content: JSON.stringify(result),
        });
      }

      response = await llm.chat(allMessages, {
        tools,
        temperature: 0.7,
      });

      assistantMessage = response.choices[0].message;
    }

    return NextResponse.json({
      message: assistantMessage.content,
      toolCalls: response.choices[0].message.tool_calls || [],
    });
  } catch (error: any) {
    console.error("Chatbot error:", error);
    return NextResponse.json(
      { error: error.message || "Error al procesar la solicitud" },
      { status: 500 }
    );
  }
}
