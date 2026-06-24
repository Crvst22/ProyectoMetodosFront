import { useState } from "react";
import { getSeleccionProveedor } from "../services/api";
import SectionTitle from "../components/SectionTitle";
import StatCard from "../components/StatCard";
import { Shuffle, Search } from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid, Cell, ReferenceLine
} from "recharts";
const tooltipStyle = {
  backgroundColor: "#1f2937",
  border: "1px solid #374151",
  borderRadius: "8px",
  color: "#fff"
};
const COLORS = ["#3b82f6","#6366f1","#8b5cf6","#a855f7",
                 "#ec4899","#f43f5e","#f97316","#eab308",
                 "#22c55e","#14b8a6"];
export default function LinearProgramming() {
  const [codigo,   setCodigo]   = useState("");
  const [cantidad, setCantidad] = useState("");
  const [result,   setResult]   = useState(null);
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState(null);
  const formatCRC = (n) =>
    `₡${Number(n).toLocaleString("es-CR", { maximumFractionDigits: 0 })}`;
  const formatNum = (n) => Number(n).toLocaleString("es-CR");
  const handleBuscar = async () => {
    if (!codigo.trim()) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await getSeleccionProveedor(
        codigo.trim(),
        cantidad ? parseFloat(cantidad) : null
      );
      if (res.error) setError(res.error);
      else setResult(res);
    } catch (e) {
      setError("Error al conectar con el servidor.");
    } finally {
      setLoading(false);
    }
  };
  // Top 15 para el gráfico
  const chartData = result?.tabla_comparativa?.slice(0, 15).map(p => ({
    proveedor:     p.CEDULA_PROVEEDOR,
    precio_mediano: p.precio_mediano,
    es_optimo:     p.CEDULA_PROVEEDOR === result.proveedor_optimo,
  }));
  return (
    <div>
      <SectionTitle
        title="Programación Lineal"
        subtitle="Selección óptima de proveedor que minimiza el costo de adquisición"
      />
      {/* Explicación del modelo */}
      <div className="bg-gray-800 rounded-xl p-5 border border-gray-700 mb-6">
        <h3 className="text-white font-semibold mb-2">¿Cómo funciona el modelo?</h3>
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 text-sm text-gray-400">
          <div className="bg-gray-700/40 rounded-lg p-3">
            <p className="text-blue-400 font-medium mb-1">Función Objetivo</p>
            <p>Minimizar el precio mediano de adquisición por proveedor para un producto dado.</p>
          </div>
          <div className="bg-gray-700/40 rounded-lg p-3">
            <p className="text-green-400 font-medium mb-1">Variable de Decisión</p>
            <p>x_i ∈ &#123;0,1&#125; — Seleccionar o no al proveedor i.</p>
          </div>
          <div className="bg-gray-700/40 rounded-lg p-3">
            <p className="text-purple-400 font-medium mb-1">Restricciones</p>
            <p>Σ x_i = 1 — Exactamente un proveedor seleccionado.</p>
          </div>
        </div>
      </div>
      {/* Buscador */}
      <div className="bg-gray-800 rounded-xl p-6 border border-gray-700 mb-6">
        <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
          <Search size={18} className="text-blue-400" />
          Buscar Producto
        </h3>
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 mb-4">
          <div className="xl:col-span-2">
            <label className="text-gray-400 text-sm block mb-1">
              Código de Producto
            </label>
            <input
              type="text"
              value={codigo}
              onChange={(e) => setCodigo(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleBuscar()}
              placeholder="Ej: 861018089201264600000001"
              className="w-full bg-gray-700 border border-gray-600 rounded-lg
                px-4 py-2 text-white placeholder-gray-500 focus:outline-none
                focus:border-blue-500 text-sm"
            />
          </div>
          <div>
            <label className="text-gray-400 text-sm block mb-1">
              Cantidad Requerida (opcional)
            </label>
            <input
              type="number"
              value={cantidad}
              onChange={(e) => setCantidad(e.target.value)}
              placeholder="Ej: 100"
              className="w-full bg-gray-700 border border-gray-600 rounded-lg
                px-4 py-2 text-white placeholder-gray-500 focus:outline-none
                focus:border-blue-500 text-sm"
            />
          </div>
        </div>
        {/* Códigos de ejemplo */}
        <div className="mb-4">
          <p className="text-gray-500 text-xs mb-2">Ejemplos rápidos:</p>
          <div className="flex flex-wrap gap-2">
            {[
              "861018089201264600000001",
              "831215019216980200000001",
              "721015079000445800000001",
            ].map(c => (
              <button
                key={c}
                onClick={() => setCodigo(c)}
                className="text-xs bg-gray-700 hover:bg-gray-600 text-gray-300
                  px-3 py-1 rounded-full transition-colors"
              >
                {c.slice(-12)}
              </button>
            ))}
          </div>
        </div>
        <button
          onClick={handleBuscar}
          disabled={loading || !codigo.trim()}
          className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2
            rounded-lg font-medium transition-colors disabled:opacity-50
            flex items-center gap-2"
        >
          <Shuffle size={16} />
          {loading ? "Optimizando..." : "Ejecutar Modelo PL"}
        </button>
        {error && (
          <div className="mt-4 bg-red-500/10 border border-red-500/30
            rounded-lg p-3 text-red-400 text-sm">
            {error}
          </div>
        )}
      </div>
      {/* Resultados */}
      {result && (
        <>
          {/* KPIs */}
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
            <StatCard
              title="Estado"
              value={result.status === "Optimal" ? "✅ Óptimo" : result.status}
              subtitle="Solución encontrada"
              color="green"
              icon={Shuffle}
            />
            <StatCard
              title="Proveedor Óptimo"
              value={result.proveedor_optimo}
              subtitle="Menor precio mediano"
              color="blue"
              icon={Shuffle}
            />
            <StatCard
              title="Precio Óptimo"
              value={formatCRC(result.precio_mediano_optimo_crc)}
              subtitle="Precio mediano del proveedor"
              color="green"
              icon={Shuffle}
            />
            <StatCard
              title="Ahorro vs Mercado"
              value={`${result.ahorro_vs_mercado_pct}%`}
              subtitle={`Mercado: ${formatCRC(result.precio_mediano_mercado)}`}
              color="teal"
              icon={Shuffle}
            />
          </div>
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            {/* Gráfico comparativo */}
            <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
              <h3 className="text-white font-semibold mb-1">
                Comparativa de Precios Medianos
              </h3>
              <p className="text-gray-400 text-xs mb-4">
                Top 15 proveedores — el azul brillante es el óptimo seleccionado
              </p>
              <ResponsiveContainer width="100%" height={320}>
                <BarChart
                  data={chartData}
                  layout="vertical"
                  margin={{ left: 10, right: 20 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                  <XAxis
                    type="number"
                    tick={{ fill: "#9ca3af", fontSize: 10 }}
                    tickFormatter={(v) => `₡${(v / 1000).toFixed(0)}K`}
                  />
                  <YAxis
                    type="category"
                    dataKey="proveedor"
                    tick={{ fill: "#9ca3af", fontSize: 10 }}
                    width={90}
                  />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    formatter={(v) => [formatCRC(v), "Precio Mediano"]}
                  />
                  <ReferenceLine
                    x={result.precio_mediano_mercado}
                    stroke="#f59e0b"
                    strokeDasharray="4 4"
                    label={{ value: "Mercado", fill: "#f59e0b", fontSize: 10 }}
                  />
                  <Bar dataKey="precio_mediano" radius={[0, 4, 4, 0]}>
                    {chartData?.map((entry, i) => (
                      <Cell
                        key={i}
                        fill={entry.es_optimo ? "#10b981" : COLORS[i % COLORS.length]}
                        opacity={entry.es_optimo ? 1 : 0.6}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            {/* Tabla comparativa */}
            <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
              <h3 className="text-white font-semibold mb-4">
                Tabla Comparativa de Proveedores
              </h3>
              <div className="overflow-y-auto max-h-80">
                <table className="w-full text-sm">
                  <thead className="sticky top-0 bg-gray-800">
                    <tr className="text-gray-400 border-b border-gray-700">
                      <th className="text-left pb-2">Proveedor</th>
                      <th className="text-right pb-2">P. Mediano</th>
                      <th className="text-right pb-2">P. Mínimo</th>
                      <th className="text-right pb-2">Ofertas</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.tabla_comparativa.map((p, i) => (
                      <tr
                        key={i}
                        className={`border-b border-gray-700/50 
                          ${p.CEDULA_PROVEEDOR === result.proveedor_optimo
                            ? "bg-green-500/10 border-green-500/30"
                            : "hover:bg-gray-700/30"}`}
                      >
                        <td className="py-2 text-gray-300 flex items-center gap-1">
                          {p.CEDULA_PROVEEDOR === result.proveedor_optimo && (
                            <span className="text-green-400">★</span>
                          )}
                          {p.CEDULA_PROVEEDOR}
                        </td>
                        <td className={`py-2 text-right font-medium
                          ${p.CEDULA_PROVEEDOR === result.proveedor_optimo
                            ? "text-green-400"
                            : "text-white"}`}>
                          {formatCRC(p.precio_mediano)}
                        </td>
                        <td className="py-2 text-right text-gray-400">
                          {formatCRC(p.precio_minimo)}
                        </td>
                        <td className="py-2 text-right text-gray-400">
                          {formatNum(p.cantidad_ofertas)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}