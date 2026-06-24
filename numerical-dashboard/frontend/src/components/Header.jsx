import { useState } from "react";
import { useFiltros } from "../services/FilterContext";
import { Search, X, SlidersHorizontal } from "lucide-react";
const titulos = {
  summary:     "Resumen General",
  descriptive: "Análisis Estadístico Descriptivo",
  probability: "Distribuciones de Probabilidad",
  forecasting: "Modelos de Pronóstico",
  lp:          "Programación Lineal",
  assignment:  "Modelo de Asignación",
  simulation:  "Simulación de Escenarios",
};
export default function Header({ paginaActual }) {
  const { filtros, setFiltros, limpiar } = useFiltros();
  const [abierto, setAbierto] = useState(false);
  const hayFiltros = Object.values(filtros).some(v => v !== "");
  return (
    <div className="sticky top-0 z-10 bg-gray-950/90 backdrop-blur-sm
      border-b border-gray-800 px-8 py-4 mb-6">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-white font-semibold text-lg hidden xl:block">
          {titulos[paginaActual]}
        </h2>
        <div className="flex items-center gap-3 ml-auto">
          {hayFiltros && (
            <div className="flex items-center gap-2 bg-blue-500/10
              border border-blue-500/30 rounded-lg px-3 py-1">
              <span className="text-blue-400 text-xs font-medium">
                Filtros activos
              </span>
              <button onClick={limpiar}
                className="text-blue-400 hover:text-white transition-colors">
                <X size={14} />
              </button>
            </div>
          )}
          <button
            onClick={() => setAbierto(!abierto)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg
              text-sm font-medium transition-colors
              ${abierto
                ? "bg-blue-600 text-white"
                : "bg-gray-800 text-gray-400 hover:text-white"}`}
          >
            <SlidersHorizontal size={16} />
            Filtros globales
          </button>
        </div>
      </div>
      {abierto && (
        <div className="mt-4 grid grid-cols-1 xl:grid-cols-3 gap-3
          bg-gray-900 rounded-xl p-4 border border-gray-700">
          {[
            { key: "codigo_producto", label: "Código de Producto",  ph: "Ej: 861018089201264600000001" },
            { key: "proveedor",       label: "Cédula Proveedor",    ph: "Ej: 3002215344"              },
            { key: "institucion",     label: "Cédula Institución",  ph: "Ej: 4000042147"              },
          ].map(({ key, label, ph }) => (
            <div key={key}>
              <label className="text-gray-400 text-xs block mb-1">{label}</label>
              <div className="relative">
                <Search size={14} className="absolute left-3 top-2.5 text-gray-500" />
                <input
                  type="text"
                  value={filtros[key]}
                  onChange={(e) =>
                    setFiltros(prev => ({ ...prev, [key]: e.target.value }))
                  }
                  placeholder={ph}
                  className="w-full bg-gray-800 border border-gray-600 rounded-lg
                    pl-8 pr-4 py-2 text-white placeholder-gray-600 focus:outline-none
                    focus:border-blue-500 text-sm"
                />
                {filtros[key] && (
                  <button
                    onClick={() => setFiltros(prev => ({ ...prev, [key]: "" }))}
                    className="absolute right-3 top-2.5 text-gray-500 hover:text-white"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            </div>
          ))}
          <div className="xl:col-span-3 flex justify-end">
            <button onClick={limpiar}
              className="text-gray-400 hover:text-white text-sm transition-colors">
              Limpiar todos los filtros
            </button>
          </div>
        </div>
      )}
    </div>
  );
}