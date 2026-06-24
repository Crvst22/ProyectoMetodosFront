import { useEffect, useState } from "react";
import { getDistribucion, getProbabilidad } from "../services/api";
import SectionTitle from "../components/SectionTitle";
import StatCard from "../components/StatCard";
import { TrendingUp } from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid, ReferenceLine
} from "recharts";
const tooltipStyle = {
  backgroundColor: "#1f2937",
  border: "1px solid #374151",
  borderRadius: "8px",
  color: "#fff"
};
export default function Probability() {
  const [data,    setData]    = useState(null);
  const [loading, setLoading] = useState(true);
  const [precio,  setPrecio]  = useState("");
  const [probRes, setProbRes] = useState(null);
  const [probLoad, setProbLoad] = useState(false);
  useEffect(() => {
    getDistribucion()
      .then(setData)
      .finally(() => setLoading(false));
  }, []);
  const handleProbabilidad = async () => {
    if (!precio || isNaN(precio)) return;
    setProbLoad(true);
    const res = await getProbabilidad(parseFloat(precio));
    setProbRes(res);
    setProbLoad(false);
  };
  const formatCRC = (n) =>
    `₡${Number(n).toLocaleString("es-CR", { maximumFractionDigits: 0 })}`;
  const formatNum = (n) => Number(n).toLocaleString("es-CR");
  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="text-gray-400 text-lg animate-pulse">
        Calculando distribución...
      </div>
    </div>
  );
  if (!data || data.error) return (
    <div className="text-red-400">Error al cargar datos de distribución.</div>
  );
  const histData = data.histograma?.map((h, i) => ({
    rango: `${formatCRC(h.rango_inicio)}`,
    frecuencia: h.frecuencia,
  }));
  return (
    <div>
      <SectionTitle
        title="Distribuciones de Probabilidad"
        subtitle="Análisis del comportamiento estadístico de los precios"
      />
      {/* KPIs */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4 mb-8">
        <StatCard
          title="Media"
          value={formatCRC(data.distribucion_normal?.media)}
          subtitle="Precio promedio normalizado"
          color="blue"
          icon={TrendingUp}
        />
        <StatCard
          title="Desviación Std"
          value={formatCRC(data.distribucion_normal?.desviacion_std)}
          subtitle="Dispersión de precios"
          color="purple"
          icon={TrendingUp}
        />
        <StatCard
          title="Mediana (p50)"
          value={formatCRC(data.percentiles?.p50)}
          subtitle="Precio central del mercado"
          color="green"
          icon={TrendingUp}
        />
        <StatCard
          title="Distribución"
          value={data.test_normalidad?.es_normal ? "Normal" : "Log-Normal"}
          subtitle={`p-value: ${data.test_normalidad?.p_value}`}
          color="orange"
          icon={TrendingUp}
        />
      </div>
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 mb-6">
        {/* Histograma */}
        <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
          <h3 className="text-white font-semibold mb-1">
            Histograma de Precios
          </h3>
          <p className="text-gray-400 text-xs mb-4">
            {formatNum(data.observaciones_analizadas)} observaciones
            — {data.pct_outliers_removidos}% outliers removidos
          </p>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={histData} margin={{ left: 10, right: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis
                dataKey="rango"
                tick={{ fill: "#9ca3af", fontSize: 9 }}
                interval={4}
                angle={-30}
                textAnchor="end"
                height={50}
              />
              <YAxis
                tick={{ fill: "#9ca3af", fontSize: 11 }}
                tickFormatter={formatNum}
              />
              <Tooltip
                contentStyle={tooltipStyle}
                formatter={(v) => [formatNum(v), "Frecuencia"]}
              />
              <Bar dataKey="frecuencia" fill="#3b82f6" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        {/* Percentiles */}
        <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
          <h3 className="text-white font-semibold mb-4">
            Percentiles del Mercado
          </h3>
          <div className="space-y-4">
            {[
              { label: "P25 — 25% de ofertas por debajo de", val: data.percentiles?.p25, color: "bg-blue-500" },
              { label: "P50 — Mediana del mercado",          val: data.percentiles?.p50, color: "bg-green-500" },
              { label: "P75 — 75% de ofertas por debajo de", val: data.percentiles?.p75, color: "bg-yellow-500" },
              { label: "P95 — 95% de ofertas por debajo de", val: data.percentiles?.p95, color: "bg-red-500" },
            ].map(({ label, val, color }) => (
              <div key={label}>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-gray-400">{label}</span>
                  <span className="text-white font-medium">{formatCRC(val)}</span>
                </div>
                <div className="w-full bg-gray-700 rounded-full h-2">
                  <div className={`${color} h-2 rounded-full`}
                    style={{ width: `${Math.min((val / data.percentiles?.p95) * 100, 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
          {/* Test de normalidad */}
          <div className="mt-6 p-4 bg-gray-700/50 rounded-lg">
            <h4 className="text-white text-sm font-semibold mb-2">
              Test de Normalidad — {data.test_normalidad?.test}
            </h4>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-gray-400">Estadístico</p>
                <p className="text-white">{data.test_normalidad?.estadistico}</p>
              </div>
              <div>
                <p className="text-gray-400">P-Value</p>
                <p className="text-white">{data.test_normalidad?.p_value}</p>
              </div>
              <div>
                <p className="text-gray-400">μ log-normal</p>
                <p className="text-white">{data.distribucion_lognormal?.mu_log}</p>
              </div>
              <div>
                <p className="text-gray-400">σ log-normal</p>
                <p className="text-white">{data.distribucion_lognormal?.sigma_log}</p>
              </div>
            </div>
            <div className={`mt-3 text-sm font-medium px-3 py-1 rounded-full inline-block
              ${data.test_normalidad?.es_normal
                ? "bg-green-500/20 text-green-400"
                : "bg-yellow-500/20 text-yellow-400"}`}>
              {data.test_normalidad?.es_normal
                ? "✅ Distribución Normal"
                : "⚠️ Distribución Log-Normal (esperado en precios)"}
            </div>
          </div>
        </div>
      </div>
      {/* Calculadora de probabilidad */}
      <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
        <h3 className="text-white font-semibold mb-2">
          Calculadora de Probabilidad
        </h3>
        <p className="text-gray-400 text-sm mb-4">
          ¿Cuál es la probabilidad de encontrar una oferta menor a un precio dado?
        </p>
        <div className="flex gap-3 items-end mb-4">
          <div className="flex-1">
            <label className="text-gray-400 text-sm block mb-1">
              Precio en CRC
            </label>
            <input
              type="number"
              value={precio}
              onChange={(e) => setPrecio(e.target.value)}
              placeholder="Ej: 100000"
              className="w-full bg-gray-700 border border-gray-600 rounded-lg
                px-4 py-2 text-white placeholder-gray-500 focus:outline-none
                focus:border-blue-500"
            />
          </div>
          <button
            onClick={handleProbabilidad}
            disabled={probLoad}
            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2
              rounded-lg font-medium transition-colors disabled:opacity-50"
          >
            {probLoad ? "Calculando..." : "Calcular"}
          </button>
        </div>
        {probRes && (
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
            <div className="bg-gray-700/50 rounded-lg p-4">
              <p className="text-gray-400 text-xs">Precio consultado</p>
              <p className="text-white text-xl font-bold">
                {formatCRC(probRes.precio_consulta)}
              </p>
            </div>
            <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-4">
              <p className="text-gray-400 text-xs">Probabilidad empírica</p>
              <p className="text-blue-400 text-xl font-bold">
                {(probRes.prob_empirica * 100).toFixed(1)}%
              </p>
            </div>
            <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-4">
              <p className="text-gray-400 text-xs">Probabilidad log-normal</p>
              <p className="text-green-400 text-xl font-bold">
                {(probRes.prob_lognormal * 100).toFixed(1)}%
              </p>
            </div>
            <div className="xl:col-span-3 bg-gray-700/30 rounded-lg p-3">
              <p className="text-gray-300 text-sm">{probRes.interpretacion}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}