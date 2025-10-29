import React, { useMemo, useState } from "react";

/*
ScanSafe – Frontend integrado (React) – FIX env vars
---------------------------------------------------
Corrección: se elimina el acceso a `import`, que no es global y genera ReferenceError.
Se usa únicamente `typeof import.meta !== 'undefined'` para validar entorno Vite.
*/

// Resolución segura del API_URL en múltiples entornos sin depender de `process`
const API_URL = (() => {
  // Vite
  try {
    if (typeof import.meta !== 'undefined' && import.meta.env) {
      const v = import.meta.env.VITE_API_URL;
      if (v && typeof v === 'string') return v;
    }
  } catch (_) {}
  // Inyección por ventana
  if (typeof window !== 'undefined' && window.__ENV__ && typeof window.__ENV__.API_URL === 'string') {
    return window.__ENV__.API_URL;
  }
  // CRA u otros bundlers que expongan process.env
  try {
    // eslint-disable-next-line no-undef
    if (typeof process !== 'undefined' && process.env && process.env.REACT_APP_API_URL) {
      // eslint-disable-next-line no-undef
      return process.env.REACT_APP_API_URL;
    }
  } catch (_) {}
  // Último recurso
  return "http://localhost:5050";
})();

export default function App() {
  const [step, setStep] = useState("upload");
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [fallbackFile, setFallbackFile] = useState(null);
  const [fallbackPreview, setFallbackPreview] = useState(null);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [stage, setStage] = useState("");
  const [diag, setDiag] = useState({ apiUrl: API_URL, lastStatus: "idle" });

  const gradientBg = "bg-gradient-to-b from-neutral-950 via-black to-neutral-950";

  const toBase64 = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = reject;
    });

  async function handleAnalyze() {
    try {
      setError("");
      if (!imageFile) {
        setError("Sube primero una imagen del producto.");
        return;
      }
      setStep("processing");
      setStage("Vision · OCR");
      setDiag((d) => ({ ...d, lastStatus: "calling /api/analyze-product" }));
      const imageBase64 = await toBase64(imageFile);

      const res = await fetch(`${API_URL}/api/analyze-product`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageBase64 }),
      });
      if (!res.ok) throw new Error("Fallo en /api/analyze-product");
      const data = await res.json();

      if (data.needFallback) {
        setStep("fallback");
        setStage("Se requiere imagen del listado de ingredientes");
        setDiag((d) => ({ ...d, lastStatus: "needFallback" }));
        return;
      }

      setStage("Render de resultados");
      setResult(data);
      setStep("result");
      setDiag((d) => ({ ...d, lastStatus: "ok" }));
    } catch (e) {
      setError(e?.message || "Error analizando la imagen");
      setStep("upload");
      setDiag((d) => ({ ...d, lastStatus: `error: ${e?.message || 'unknown'}` }));
    }
  }

  async function handleExtractIngredients() {
    try {
      setError("");
      if (!fallbackFile) {
        setError("Sube la imagen del listado de ingredientes.");
        return;
      }
      setStage("OCR ingredientes");
      setStep("processing");
      setDiag((d) => ({ ...d, lastStatus: "calling /api/extract-ingredients" }));
      const imageBase64 = await toBase64(fallbackFile);
      const res = await fetch(`${API_URL}/api/extract-ingredients`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageBase64 }),
      });
      if (!res.ok) throw new Error("Fallo en /api/extract-ingredients");
      const data = await res.json();
      setStage("Render de resultados");
      setResult(data);
      setStep("result");
      setDiag((d) => ({ ...d, lastStatus: "ok" }));
    } catch (e) {
      setError(e?.message || "Error al extraer ingredientes");
      setStep("fallback");
      setDiag((d) => ({ ...d, lastStatus: `error: ${e?.message || 'unknown'}` }));
    }
  }

  const RiskPill = ({ level }) => {
    const { label, cls } = useMemo(() => {
      const L = (level || "BAJO").toUpperCase();
      if (L === "ALTO") return { label: "Riesgo ALTO", cls: "bg-rose-500" };
      if (L === "MEDIO") return { label: "Riesgo MEDIO", cls: "bg-yellow-400 text-black" };
      return { label: "Riesgo BAJO", cls: "bg-emerald-400 text-black" };
    }, [level]);
    return <span className={`text-xs font-bold px-2 py-1 rounded-full ${cls}`}>{label}</span>;
  };

  const Diagnostics = () => (
    <div className="text-[11px] text-neutral-400 flex items-center gap-3">
      <span className="px-2 py-1 rounded bg-neutral-900 border border-neutral-800">API_URL: {diag.apiUrl}</span>
      <span className="px-2 py-1 rounded bg-neutral-900 border border-neutral-800">Estado: {diag.lastStatus}</span>
    </div>
  );

  return (
    <main className={`${gradientBg} text-neutral-100 min-h-screen flex flex-col items-center font-sans`}>
      <section className="w-full max-w-2xl p-6">
        <header className="flex items-center justify-between mb-6">
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight bg-gradient-to-r from-emerald-400 to-cyan-400 bg-clip-text text-transparent">ScanSafe</h1>
          <div className="flex flex-col items-end gap-1">
            <div className="text-xs text-neutral-400">{stage}</div>
            <Diagnostics />
          </div>
        </header>

        {/* Paso 1: Subir imagen del producto */}
        {step === "upload" && (
          <div className="space-y-4">
            <p className="text-neutral-300">Sube una <b>foto del producto</b> (frontal). Intentaremos reconocerlo y buscar sus ingredientes.</p>
            <label className="border border-neutral-700 border-dashed rounded-2xl p-8 text-center cursor-pointer hover:border-emerald-400 transition block">
              <div className="text-5xl mb-2">📸</div>
              <div className="text-sm text-neutral-300">Haz clic o arrastra una imagen aquí</div>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0] || null;
                  setImageFile(f);
                  setImagePreview(f ? URL.createObjectURL(f) : null);
                }}
              />
            </label>
            {imagePreview && (
              <div className="flex gap-4 items-center bg-neutral-900 p-3 rounded-xl border border-neutral-800">
                <img src={imagePreview} alt="preview" className="w-20 h-20 object-cover rounded-lg" />
                <div className="text-sm text-neutral-400">Imagen lista. Presiona <b>Analizar</b>.</div>
              </div>
            )}
            <div className="flex gap-3">
              <button onClick={handleAnalyze} className="bg-emerald-400 text-black font-semibold px-5 py-2 rounded-xl hover:opacity-90 disabled:opacity-50" disabled={!imageFile}>
                Analizar
              </button>
              {error && <div className="text-sm text-rose-400">{error}</div>}
            </div>
          </div>
        )}

        {/* Paso intermedio: Procesando */}
        {step === "processing" && (
          <div className="text-center py-16">
            <div className="animate-pulse text-6xl mb-4">🔎</div>
            <div className="text-neutral-300">Analizando imagen…</div>
            {stage && <div className="text-neutral-500 text-sm mt-2">{stage}</div>}
          </div>
        )}

        {/* Fallback: Subir solo la lista de ingredientes */}
        {step === "fallback" && (
          <div className="space-y-4">
            <p className="text-neutral-300">No logramos identificar el producto o recuperar sus ingredientes automáticamente. Sube una <b>foto nítida del listado de ingredientes</b> (INCI).</p>
            <label className="border border-neutral-700 border-dashed rounded-2xl p-8 text-center cursor-pointer hover:border-emerald-400 transition block">
              <div className="text-5xl mb-2">🧾</div>
              <div className="text-sm text-neutral-300">Haz clic o arrastra una imagen aquí</div>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0] || null;
                  setFallbackFile(f);
                  setFallbackPreview(f ? URL.createObjectURL(f) : null);
                }}
              />
            </label>
            {fallbackPreview && (
              <div className="flex gap-4 items-center bg-neutral-900 p-3 rounded-xl border border-neutral-800">
                <img src={fallbackPreview} alt="preview-ingredients" className="w-20 h-20 object-cover rounded-lg" />
                <div className="text-sm text-neutral-400">Imagen del listado lista. Presiona <b>Extraer ingredientes</b>.</div>
              </div>
            )}
            <div className="flex gap-3">
              <button onClick={handleExtractIngredients} className="bg-emerald-400 text-black font-semibold px-5 py-2 rounded-xl hover:opacity-90 disabled:opacity-50" disabled={!fallbackFile}>
                Extraer ingredientes
              </button>
              <button onClick={() => setStep("upload")} className="px-4 py-2 rounded-xl border border-neutral-700 hover:border-neutral-500">Volver</button>
              {error && <div className="text-sm text-rose-400">{error}</div>}
            </div>
          </div>
        )}

        {/* Resultados */}
        {step === "result" && result && (
          <div className="space-y-6">
            <button onClick={() => { setResult(null); setStep("upload"); }} className="text-sm text-neutral-400 hover:text-emerald-400">← Nuevo análisis</button>

            <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5">
              <h2 className="text-xl font-semibold text-emerald-400 mb-1">{result.productName || 'Producto'}</h2>
              {result.riskSummary && (
                <div className="flex items-center gap-3 text-sm text-neutral-300">
                  <RiskPill level={result.riskSummary.globalLevel} />
                  <span className="text-neutral-400">{result.riskSummary.rationale}</span>
                </div>
              )}
            </div>

            <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5">
              <h3 className="font-semibold mb-3">Ingredientes detectados</h3>
              {Array.isArray(result.scoredIngredients) && result.scoredIngredients.length > 0 ? (
                <ul className="space-y-3">
                  {result.scoredIngredients.map((ing, idx) => (
                    <li key={idx} className="p-3 rounded-xl border border-neutral-800 hover:border-emerald-500 transition">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="font-medium">{ing.name}</div>
                          <div className="text-xs text-neutral-400 mt-1">{ing.classification}</div>
                        </div>
                        <RiskPill level={ing.level} />
                      </div>
                      {ing.recommendation && (
                        <div className="text-sm text-neutral-300 mt-2">{ing.recommendation}</div>
                      )}
                      {Array.isArray(ing.sources) && ing.sources.length > 0 && (
                        <div className="text-xs text-emerald-400 mt-2">
                          Fuentes:
                          <ul className="list-disc list-inside">
                            {ing.sources.map((s, i) => (
                              <li key={i}>
                                <a href={s.url} target="_blank" rel="noreferrer" className="underline hover:text-cyan-300">{s.label || s.url}</a>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="text-sm text-neutral-400">No se detectaron ingredientes o la lista está vacía.</div>
              )}
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
