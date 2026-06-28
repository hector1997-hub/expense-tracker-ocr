"use client";

import { useState, useRef, useEffect } from "react";

interface Message {
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
  downloadAction?: {
    filters: any;
  };
}

export default function ChatbotPage() {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content:
        "¡Hola! Soy tu asistente financiero inteligente. Puedo ayudarte a:\n\n• Consultar tus gastos y estadísticas\n• Crear nuevos gastos\n• Revisar el estado de tus presupuestos\n• Generar reportes y hojas de cálculo Excel\n• Responder preguntas sobre tus finanzas\n\n¿En qué puedo ayudarte hoy?",
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  async function handleSend() {
    if (!input.trim() || loading) return;

    const userMessage: Message = {
      role: "user",
      content: input.trim(),
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setLoading(true);

    try {
      const chatHistory = [...messages, userMessage].map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const res = await fetch("/api/chatbot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: chatHistory }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Error al comunicarse con el chatbot");
      }

      // Detectar si el mensaje incluye generación de Excel
      let downloadAction = undefined;
      if (data.message && data.message.includes("downloadId")) {
        try {
          const match = data.message.match(/downloadId[":]+([^"}\s]+)/);
          if (match) {
            // Extraer filtros del mensaje
            downloadAction = { filters: {} };
          }
        } catch (e) {
          console.error("Error parsing download action", e);
        }
      }

      const assistantMessage: Message = {
        role: "assistant",
        content: data.message || "Lo siento, no pude procesar tu solicitud.",
        timestamp: new Date(),
        downloadAction,
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (error: any) {
      console.error(error);
      const errorMessage: Message = {
        role: "assistant",
        content: `Error: ${error.message}. Por favor, intenta de nuevo.`,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  function formatTime(date: Date): string {
    return date.toLocaleTimeString("es-ES", {
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  const suggestions = [
    "¿Cuánto gasté este mes?",
    "Muéstrame mis gastos de alimentación",
    "¿Cómo van mis presupuestos?",
    "Crea un gasto de $50 en Transporte",
    "Genera un Excel con todos mis gastos",
  ];

  function handleSuggestion(text: string) {
    setInput(text);
    inputRef.current?.focus();
  }

  function clearChat() {
    setMessages([
      {
        role: "assistant",
        content:
          "Chat reiniciado. ¿En qué puedo ayudarte?",
        timestamp: new Date(),
      },
    ]);
  }

  async function downloadExcel(filters: any = {}) {
    try {
      const res = await fetch("/api/excel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(filters),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Error al generar Excel");
      }

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `gastos_${new Date().toISOString().split("T")[0]}.xlsx`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error: any) {
      alert(`Error: ${error.message}`);
    }
  }

  return (
    <div className="flex flex-col h-[calc(100vh-120px)]">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-2xl font-bold">Asistente Financiero IA</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Consulta gastos, crea reportes y gestiona tus finanzas con IA
          </p>
        </div>
        <button
          onClick={clearChat}
          className="px-4 py-2 text-sm bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg transition"
        >
          Limpiar chat
        </button>
      </div>

      {/* Chat Container */}
      <div className="flex-1 bg-white dark:bg-gray-800 rounded-xl shadow-sm border dark:border-gray-700 flex flex-col overflow-hidden">
        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                  msg.role === "user"
                    ? "bg-indigo-600 text-white"
                    : "bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                }`}
              >
                <div className="flex items-start gap-2">
                  <div className="text-lg">
                    {msg.role === "user" ? "👤" : "🤖"}
                  </div>
                  <div className="flex-1">
                    <p className="text-sm whitespace-pre-wrap leading-relaxed">
                      {msg.content}
                    </p>
                    {msg.role === "assistant" && msg.content.includes("Excel") && (
                      <button
                        onClick={() => downloadExcel(msg.downloadAction?.filters || {})}
                        className="mt-3 px-4 py-2 bg-green-600 hover:bg-green-700 text-white text-sm rounded-lg transition flex items-center gap-2"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                        Descargar Excel
                      </button>
                    )}
                    <p
                      className={`text-xs mt-1 ${
                        msg.role === "user"
                          ? "text-indigo-200"
                          : "text-gray-500 dark:text-gray-400"
                      }`}
                    >
                      {formatTime(msg.timestamp)}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex justify-start">
              <div className="max-w-[80%] rounded-2xl px-4 py-3 bg-gray-100 dark:bg-gray-700">
                <div className="flex items-center gap-2">
                  <div className="text-lg">🤖</div>
                  <div className="flex gap-1">
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                  </div>
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Suggestions (solo al inicio) */}
        {messages.length === 1 && !loading && (
          <div className="px-6 pb-4">
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">
              Sugerencias:
            </p>
            <div className="flex flex-wrap gap-2">
              {suggestions.map((suggestion, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSuggestion(suggestion)}
                  className="text-xs px-3 py-1.5 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-full transition"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Input */}
        <div className="border-t dark:border-gray-700 p-4">
          <div className="flex gap-3">
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Escribe tu pregunta o solicitud..."
              disabled={loading}
              className="flex-1 px-4 py-3 border dark:border-gray-600 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 bg-white dark:bg-gray-700 dark:text-gray-100 resize-none disabled:opacity-50"
              rows={1}
              style={{
                minHeight: "48px",
                maxHeight: "120px",
              }}
              onInput={(e) => {
                const target = e.target as HTMLTextAreaElement;
                target.style.height = "48px";
                target.style.height = `${Math.min(target.scrollHeight, 120)}px`;
              }}
            />
            <button
              onClick={handleSend}
              disabled={!input.trim() || loading}
              className="px-6 py-3 bg-indigo-600 text-white rounded-xl font-medium hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition flex items-center gap-2"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <span>Enviar</span>
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"
                    />
                  </svg>
                </>
              )}
            </button>
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
            Presiona Enter para enviar, Shift+Enter para nueva línea
          </p>
        </div>
      </div>

      {/* Features info */}
      <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-white dark:bg-gray-800 p-3 rounded-lg border dark:border-gray-700 text-center">
          <div className="text-2xl mb-1">📊</div>
          <p className="text-xs font-medium">Estadísticas</p>
        </div>
        <div className="bg-white dark:bg-gray-800 p-3 rounded-lg border dark:border-gray-700 text-center">
          <div className="text-2xl mb-1">💰</div>
          <p className="text-xs font-medium">Presupuestos</p>
        </div>
        <div className="bg-white dark:bg-gray-800 p-3 rounded-lg border dark:border-gray-700 text-center">
          <div className="text-2xl mb-1">📄</div>
          <p className="text-xs font-medium">Generar Excel</p>
        </div>
        <div className="bg-white dark:bg-gray-800 p-3 rounded-lg border dark:border-gray-700 text-center">
          <div className="text-2xl mb-1">✨</div>
          <p className="text-xs font-medium">Crear gastos</p>
        </div>
      </div>
    </div>
  );
}
