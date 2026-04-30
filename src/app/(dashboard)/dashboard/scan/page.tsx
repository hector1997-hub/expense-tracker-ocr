"use client";

import { useCallback, useEffect, useRef, useState } from "react";

interface Category {
  id: string;
  name: string;
}

interface ExtractedFile {
  name: string;
  mimeType: string;
  size: number;
  base64: string;
}

export default function ScanPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [ocrText, setOcrText] = useState("");
  const [processing, setProcessing] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [form, setForm] = useState({ amount: "", description: "", categoryId: "", date: "" });
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [dragging, setDragging] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Estados para archivos comprimidos
  const [extractedFiles, setExtractedFiles] = useState<ExtractedFile[]>([]);
  const [selectedFiles, setSelectedFiles] = useState<Set<number>>(new Set());
  const [extracting, setExtracting] = useState(false);
  const [currentFileIndex, setCurrentFileIndex] = useState<number | null>(null);

  useEffect(() => {
    fetch("/api/categories").then((r) => r.json()).then(setCategories);
  }, []);

  function isArchive(filename: string): boolean {
    return /\.(zip|rar|7z|tar|gz|tgz)$/i.test(filename);
  }

  async function extractArchive(file: File) {
    setExtracting(true);
    setError("");
    setExtractedFiles([]);
    setSelectedFiles(new Set());

    try {
      const formData = new FormData();
      formData.append("archive", file);

      const res = await fetch("/api/archive/extract", { method: "POST", body: formData });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Error al extraer archivo");
        return;
      }

      setExtractedFiles(data.files);
    } catch (err) {
      console.error(err);
      setError("Error al procesar el archivo comprimido");
    } finally {
      setExtracting(false);
    }
  }

  const processFile = useCallback(async (file: File | ExtractedFile) => {
    let blob: Blob;

    if (file instanceof File) {
      blob = file;
    } else {
      const binary = atob(file.base64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      blob = new Blob([bytes], { type: file.mimeType });
    }

    setPreview(URL.createObjectURL(blob));
    setProcessing(true);
    setOcrText("");
    setSaved(false);
    setError("");

    try {
      const formData = new FormData();
      formData.append("image", blob, "file" in file ? (file as File).name : file.name);

      const res = await fetch("/api/ocr", { method: "POST", body: formData });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Error al procesar");
        return;
      }

      setOcrText(data.ocrText || "");
      setImageUrl(data.imageUrl || null);

      const catMatch = categories.find((c) => c.name === data.category);
      setForm({
        amount: data.amount ? String(data.amount) : "",
        description: data.description || "Recibo escaneado",
        categoryId: catMatch?.id || "",
        date: data.date || new Date().toISOString().split("T")[0],
      });
    } catch (err) {
      console.error(err);
      setError("Error al conectar con el servidor");
    } finally {
      setProcessing(false);
    }
  }, [categories]);

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (isArchive(file.name)) {
      await extractArchive(file);
    } else {
      processFile(file);
    }
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;

    if (isArchive(file.name)) {
      extractArchive(file);
    } else if (file.type.startsWith("image/") || file.type === "application/pdf") {
      processFile(file);
    } else {
      setError("Formato no soportado. Usa JPG, PNG, PDF o ZIP.");
    }
  }

  function handleDragOver(e: React.DragEvent) {
    e.preventDefault();
    setDragging(true);
  }

  function handleDragLeave(e: React.DragEvent) {
    e.preventDefault();
    setDragging(false);
  }

  function toggleFile(index: number) {
    const next = new Set(selectedFiles);
    if (next.has(index)) next.delete(index);
    else next.add(index);
    setSelectedFiles(next);
  }

  function toggleAll() {
    if (selectedFiles.size === extractedFiles.length) {
      setSelectedFiles(new Set());
    } else {
      setSelectedFiles(new Set(extractedFiles.map((_, i) => i)));
    }
  }

  function startProcessingSelected() {
    if (selectedFiles.size === 0) {
      setError("Selecciona al menos un archivo para procesar");
      return;
    }
    const first = Array.from(selectedFiles).sort((a, b) => a - b)[0];
    setCurrentFileIndex(first);
    processFile(extractedFiles[first]);
  }

  function processNext() {
    if (currentFileIndex === null) return;
    const sorted = Array.from(selectedFiles).sort((a, b) => a - b);
    const pos = sorted.indexOf(currentFileIndex);
    if (pos < sorted.length - 1) {
      const next = sorted[pos + 1];
      setCurrentFileIndex(next);
      processFile(extractedFiles[next]);
      setSaved(false);
    } else {
      setExtractedFiles([]);
      setSelectedFiles(new Set());
      setCurrentFileIndex(null);
    }
  }

  function cancelExtraction() {
    setExtractedFiles([]);
    setSelectedFiles(new Set());
    setCurrentFileIndex(null);
    setPreview(null);
    setOcrText("");
    setError("");
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);

    setSaving(true);
    saveTimer.current = setTimeout(async () => {
      try {
        const res = await fetch("/api/expenses", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...form, ocrText, receipt: imageUrl }),
        });
        if (res.ok) {
          setSaved(true);
          if (currentFileIndex !== null) {
            const sorted = Array.from(selectedFiles).sort((a, b) => a - b);
            const pos = sorted.indexOf(currentFileIndex);
            const hasMore = pos < sorted.length - 1;
            if (hasMore) {
              setTimeout(() => processNext(), 1200);
            } else {
              // Último archivo del lote
              setTimeout(() => {
                setExtractedFiles([]);
                setSelectedFiles(new Set());
                setCurrentFileIndex(null);
                setForm({ amount: "", description: "", categoryId: "", date: "" });
                setOcrText("");
                setPreview(null);
                setImageUrl(null);
              }, 1200);
            }
          } else {
            setForm({ amount: "", description: "", categoryId: "", date: "" });
            setOcrText("");
            setPreview(null);
            setImageUrl(null);
          }
        }
      } finally {
        setSaving(false);
      }
    }, 500);
  }

  function formatSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  const selectedSorted = Array.from(selectedFiles).sort((a, b) => a - b);
  const currentPosInBatch =
    currentFileIndex !== null ? selectedSorted.indexOf(currentFileIndex) + 1 : 0;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Escanear Recibo (OCR con IA)</h1>

      {/* Zona de carga */}
      <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border dark:border-gray-700">
        <div
          onClick={() => fileRef.current?.click()}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition ${
            dragging
              ? "border-indigo-500 bg-indigo-50 dark:bg-indigo-900/30"
              : "dark:border-gray-600 hover:border-indigo-400 hover:bg-indigo-50/50 dark:hover:bg-indigo-900/20"
          }`}
        >
          {preview ? (
            <img src={preview} alt="Preview" className="max-h-64 mx-auto rounded-lg" />
          ) : (
            <div>
              <div className="text-4xl text-gray-300 dark:text-gray-600 mb-2">&#128247;</div>
              <p className="text-gray-500 dark:text-gray-400">
                {dragging ? "Suelta el archivo aquí" : "Click o arrastra un archivo"}
              </p>
              <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                Imágenes: JPG, PNG &nbsp;|&nbsp; PDF &nbsp;|&nbsp; Comprimidos: ZIP, RAR, 7Z, TAR.GZ
              </p>
              <p className="text-xs text-indigo-500 dark:text-indigo-400 mt-2">
                Procesado con GPT-4o Vision
              </p>
            </div>
          )}
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="image/*,application/pdf,.zip,.rar,.7z,.tar,.gz,.tgz"
          onChange={handleFile}
          className="hidden"
        />

        {extracting && (
          <div className="mt-4 flex items-center gap-3">
            <div className="animate-spin h-5 w-5 border-2 border-indigo-600 border-t-transparent rounded-full" />
            <span className="text-sm text-gray-600 dark:text-gray-400">Extrayendo archivos del comprimido...</span>
          </div>
        )}

        {processing && (
          <div className="mt-4 flex items-center gap-3">
            <div className="animate-spin h-5 w-5 border-2 border-indigo-600 border-t-transparent rounded-full" />
            <span className="text-sm text-gray-600 dark:text-gray-400">Analizando imagen con IA...</span>
          </div>
        )}

        {error && (
          <div className="mt-4 p-3 bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400 rounded-lg text-sm">
            {error}
          </div>
        )}
      </div>

      {/* Lista de archivos extraídos */}
      {extractedFiles.length > 0 && currentFileIndex === null && (
        <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border dark:border-gray-700">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold">
              Archivos encontrados
              <span className="ml-2 text-sm font-normal text-gray-500 dark:text-gray-400">
                ({extractedFiles.length} archivo{extractedFiles.length !== 1 ? "s" : ""})
              </span>
            </h2>
            <button
              onClick={toggleAll}
              className="text-sm text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              {selectedFiles.size === extractedFiles.length ? "Deseleccionar todos" : "Seleccionar todos"}
            </button>
          </div>

          <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
            {extractedFiles.map((file, index) => (
              <div
                key={index}
                onClick={() => toggleFile(index)}
                className={`flex items-center gap-3 p-3 rounded-lg border-2 cursor-pointer transition ${
                  selectedFiles.has(index)
                    ? "border-indigo-500 bg-indigo-50 dark:bg-indigo-900/30"
                    : "border-gray-200 dark:border-gray-700 hover:border-indigo-300 dark:hover:border-indigo-700"
                }`}
              >
                <input
                  type="checkbox"
                  checked={selectedFiles.has(index)}
                  onChange={() => {}}
                  className="w-4 h-4 accent-indigo-600 rounded"
                />
                <div className="text-lg">
                  {file.mimeType === "application/pdf" ? "📄" : "🖼️"}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium truncate">{file.name}</div>
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                    {file.mimeType === "application/pdf" ? "PDF" : "Imagen"} · {formatSize(file.size)}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="flex gap-3 mt-4">
            <button
              onClick={startProcessingSelected}
              disabled={selectedFiles.size === 0}
              className="flex-1 py-2 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition"
            >
              Procesar {selectedFiles.size > 0 ? `${selectedFiles.size} ` : ""}
              archivo{selectedFiles.size !== 1 ? "s" : ""}
            </button>
            <button
              onClick={cancelExtraction}
              className="px-5 py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg font-medium hover:bg-gray-200 dark:hover:bg-gray-600 transition"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      {/* Barra de progreso para lotes */}
      {currentFileIndex !== null && selectedFiles.size > 1 && (
        <div className="bg-indigo-50 dark:bg-indigo-900/30 p-4 rounded-lg border border-indigo-200 dark:border-indigo-800">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-indigo-700 dark:text-indigo-300">
              Procesando {currentPosInBatch} de {selectedFiles.size}
            </span>
            <span className="text-xs text-indigo-600 dark:text-indigo-400">
              {extractedFiles[currentFileIndex]?.name}
            </span>
          </div>
          <div className="w-full bg-indigo-200 dark:bg-indigo-800 rounded-full h-2">
            <div
              className="bg-indigo-600 h-2 rounded-full transition-all duration-500"
              style={{ width: `${(currentPosInBatch / selectedFiles.size) * 100}%` }}
            />
          </div>
        </div>
      )}

      {/* Resultado OCR y formulario */}
      {ocrText && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border dark:border-gray-700">
            <h2 className="font-semibold mb-3">Texto Detectado por IA</h2>
            <pre className="text-sm bg-gray-50 dark:bg-gray-900 p-4 rounded-lg whitespace-pre-wrap max-h-64 overflow-auto">
              {ocrText}
            </pre>
          </div>

          <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border dark:border-gray-700">
            <h2 className="font-semibold mb-3">Crear Gasto</h2>
            {saved ? (
              <div className="text-green-600 dark:text-green-400 font-medium p-4 bg-green-50 dark:bg-green-900/30 rounded-lg">
                ✓ Gasto guardado correctamente
                {currentFileIndex !== null && currentPosInBatch < selectedFiles.size && (
                  <p className="text-sm mt-1 font-normal">Cargando siguiente archivo...</p>
                )}
              </div>
            ) : (
              <form onSubmit={handleSave} className="space-y-3">
                <div>
                  <label className="text-sm font-medium">Monto (detectado por IA)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={form.amount}
                    onChange={(e) => setForm({ ...form, amount: e.target.value })}
                    className="w-full mt-1 px-3 py-2 border dark:border-gray-600 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500 bg-white dark:bg-gray-700 dark:text-gray-100"
                    required
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Descripcion</label>
                  <input
                    type="text"
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    className="w-full mt-1 px-3 py-2 border dark:border-gray-600 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500 bg-white dark:bg-gray-700 dark:text-gray-100"
                    required
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Categoria (sugerida por IA)</label>
                  <select
                    value={form.categoryId}
                    onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                    className="w-full mt-1 px-3 py-2 border dark:border-gray-600 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500 bg-white dark:bg-gray-700 dark:text-gray-100"
                    required
                  >
                    <option value="">Seleccionar</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-sm font-medium">Fecha</label>
                  <input
                    type="date"
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                    className="w-full mt-1 px-3 py-2 border dark:border-gray-600 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500 bg-white dark:bg-gray-700 dark:text-gray-100"
                  />
                </div>
                <button
                  type="submit"
                  disabled={saving}
                  className="w-full py-2 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 disabled:opacity-50 transition"
                >
                  {saving ? "Guardando..." : "Guardar Gasto"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
