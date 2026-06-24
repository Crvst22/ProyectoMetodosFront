import { useEffect, useState } from "react";
import { getSummary } from "../services/api";
const pasos = [
  { id: 1, texto: "Conectando con el servidor...",             duracion: 500  },
  { id: 2, texto: "Leyendo base de datos (565K registros)...", duracion: 1500 },
  { id: 3, texto: "Limpiando y normalizando datos...",         duracion: 1000 },
  { id: 4, texto: "Calculando PRECIO_TOTAL_CRC...",            duracion: 800  },
  { id: 5, texto: "Eliminando outliers (IQR)...",              duracion: 700  },
  { id: 6, texto: "Preparando módulos de análisis...",         duracion: 600  },
  { id: 7, texto: "Dashboard listo.",                          duracion: 400  },
];
export default function LoadingScreen({ onReady }) {
  const [pasoActual, setPasoActual] = useState(0);
  const [progreso,   setProgreso]   = useState(0);
  const [logs,       setLogs]       = useState([]);
  const [serverOk,   setServerOk]   = useState(false);
  const [error,      setError]      = useState(null);
  useEffect(() => {
    const verificar = async () => {
      try {
        await getSummary();
        setServerOk(true);
      } catch {
        setError("No se puede conectar con el servidor. ¿Está corriendo uvicorn?");
      }
    };
    verificar();
  }, []);
  useEffect(() => {
    if (!serverOk) return;
    let paso = 0;
    const avanzar = () => {
      if (paso >= pasos.length) {
        setTimeout(() => onReady(), 500);
        return;
      }
      const p = pasos[paso];
      setLogs(prev => [...prev, p.texto]);
      setPasoActual(paso + 1);
      const inicio = Math.round((paso / pasos.length) * 100);
      const fin    = Math.round(((paso + 1) / pasos.length) * 100);
      const steps  = 20;
      const stepTime = p.duracion / steps;
      let s = 0;
      const timer = setInterval(() => {
        s++;
        setProgreso(Math.min(inicio + Math.round((fin - inicio) * s / steps), fin));
        if (s >= steps) clearInterval(timer);
      }, stepTime);
      paso++;
      setTimeout(avanzar, p.duracion);
    };
    avanzar();
  }, [serverOk, onReady]);
  return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center p-8">
      <div className="w-full max-w-lg">
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center
            w-16 h-16 bg-blue-600 rounded-2xl mb-4 shadow-lg shadow-blue-500/30">
            <span className="text-white text-2xl font-bold">MQ</span>
          </div>
          <h1 className="text-white text-2xl font-bold">
            Dashboard Métodos Cuantitativos
          </h1>
          <p className="text-gray-400 text-sm mt-1">IF7200 — UCR 2026</p>
        </div>
        {error && (
          <div className="bg-red-500/10 border border-red-500/30 rounded-xl
            p-4 text-red-400 text-sm text-center mb-6">
            {error}
            <br />
            <button
              onClick={() => window.location.reload()}
              className="mt-2 underline hover:text-red-300"
            >
              Reintentar
            </button>
          </div>
        )}
        {!error && (
          <>
            <div className="mb-3 flex justify-between items-center">
              <span className="text-gray-400 text-sm">
                {serverOk ? "Inicializando..." : "Conectando..."}
              </span>
              <span className="text-blue-400 font-bold text-sm">
                {progreso}%
              </span>
            </div>
            <div className="w-full bg-gray-800 rounded-full h-3 mb-6 overflow-hidden">
              <div
                className="h-3 rounded-full transition-all duration-100"
                style={{
                  width: `${progreso}%`,
                  background: "linear-gradient(90deg, #2563eb, #7c3aed, #2563eb)",
                  backgroundSize: "200% 100%",
                  animation: "shimmer 1.5s infinite linear",
                }}
              />
            </div>
            <div className="bg-gray-900 rounded-xl border border-gray-700
              p-4 font-mono text-xs h-44 overflow-y-auto">
              <div className="text-green-400 mb-2">$ iniciando dashboard...</div>
              {!serverOk && !error && (
                <div className="text-yellow-400 animate-pulse">
                  ▶ Esperando respuesta del servidor en localhost:8000...
                </div>
              )}
              {logs.map((log, i) => (
                <div key={i} className="flex items-start gap-2 mb-1">
                  <span className="text-green-500 mt-0.5">✓</span>
                  <span className={i === logs.length - 1 ? "text-white" : "text-gray-500"}>
                    {log}
                  </span>
                </div>
              ))}
              {serverOk && pasoActual < pasos.length && (
                <div className="text-blue-400 animate-pulse mt-1">
                  ▶ procesando...
                </div>
              )}
            </div>
            <div className="grid grid-cols-3 gap-3 mt-6">
              {[
                { label: "Registros",   value: "565,864" },
                { label: "Proveedores", value: "8,146"   },
                { label: "Productos",   value: "304,991" },
              ].map(({ label, value }) => (
                <div key={label} className="bg-gray-800 rounded-lg p-3 text-center
                  border border-gray-700">
                  <p className="text-white font-bold text-sm">{value}</p>
                  <p className="text-gray-500 text-xs">{label}</p>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
      <style>{`
        @keyframes shimmer {
          0%   { background-position: 200% center; }
          100% { background-position: -200% center; }
        }
      `}</style>
    </div>
  );
}