import { useEffect, useState } from "react";
import { getSerie, getPromedioMovil, getRegresion, getSuavizacion } from "../services/api";
import SectionTitle from "../components/SectionTitle";
import StatCard from "../components/StatCard";
import { LineChart as LineIcon, TrendingUp, TrendingDown } from "lucide-react";
import {
  LineChart, Line, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid, Legend,
  ReferenceLine
} from "recharts";
const tooltipStyle = {
  backgroundColor: "#1f2937",
  border: "1px solid #374151",
  borderRadius: "8px",
  color: "#fff"
};
export default function Forecasting() {
  const [serie,       setSerie]       = useState([]);
  const [movil3,      setMovil3]      = useState(null);
  const [movil6,      setMovil6]      = useState(null);
  const [regresion,   setRegresion]   = useState(null);
  const [suavizacion, setSuavizacion] = useState(null);
  const [loading,     setLoading]     = useState(true);
  const [tab,         setTab]         = useState("serie");
  useEffect(() => {
    Promise.all([
      getSerie(),
      getPromedioMovil(3),
      getPromedioMovil(6),
      getRegresion(),
      getSuavizacion(),
    ]).then(([s, m3, m6, r, sv]) => {
      // Excluir 2025-01 por ser incompleto
      setSerie(s.filter(x => x.ANIO_MES !== "2025-01"));
      setMovil3(m3);
      setMovil6(m6);
      setRegresion(r);
      setSuavizacion(sv);
    }).finally(() => setLoading(false));
  }, []);
  const formatCRC = (n) =>
    n == null ? "—" :
    `₡${Number(n).toLocaleString("es-CR", { maximumFractionDigits: 0 })}`;
  const formatNum = (n) => Number(n).toLocaleString("es-CR");
  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="text-gray-400 text-lg animate-pulse">
        Calculando pronósticos...
      </div>
    </div>
  );
  const tabs = [
    { id: "serie",       label: "Serie Temporal" },
    { id: "movil",       label: "Promedio Móvil" },
    { id: "regresion",   label: "Regresión Lineal" },
    { id: "suavizacion", label: "Suavización Exp." },
  ];
  return (
    <div>
      <SectionTitle
        title="Modelos de Pronóstico"
        subtitle="Análisis de tendencias y proyección de precios del mercado público 2024"
      />
      {/* KPIs */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4 mb-8">
        <StatCard
          title="Tendencia General"
          value={regresion?.tendencia === "alcista" ? "📈 Alcista" : "📉 Bajista"}
          subtitle={`Coeficiente: ${regresion?.coeficiente}`}
          color={regresion?.tendencia === "alcista" ? "red" : "green"}
          icon={regresion?.tendencia === "alcista" ? TrendingUp : TrendingDown}
        />
        <StatCard
          title="R² Regresión"
          value={regresion?.r2}
          subtitle="Bondad de ajuste (0-1)"
          color="blue"
          icon={LineIcon}
        />
        <StatCard
          title="MAE Promedio Móvil"
          value={formatCRC(movil3?.mae)}
          subtitle="Error medio absoluto (3 meses)"
          color="purple"
          icon={LineIcon}
        />
        <StatCard
          title="Alpha Suavización"
          value={suavizacion?.alpha}
          subtitle="Peso de observaciones recientes"
          color="teal"
          icon={LineIcon}
        />
      </div>
      {/* Tabs */}
      <div className="flex gap-2 mb-6 flex-wrap">
        {tabs.map(t => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors
              ${tab === t.id
                ? "bg-blue-600 text-white"
                : "bg-gray-800 text-gray-400 hover:text-white"}`}
          >
            {t.label}
          </button>
        ))}
      </div>
      {/* Serie Temporal */}
      {tab === "serie" && (
        <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
          <h3 className="text-white font-semibold mb-1">
            Precio Promedio Mensual
          </h3>
          <p className="text-gray-400 text-xs mb-4">
            Evolución del precio promedio por mes — Enero a Diciembre 2024
          </p>
          <ResponsiveContainer width="100%" height={350}>
            <LineChart data={serie} margin={{ left: 10, right: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis
                dataKey="ANIO_MES"
                tick={{ fill: "#9ca3af", fontSize: 11 }}
              />
              <YAxis
                tick={{ fill: "#9ca3af", fontSize: 11 }}
                tickFormatter={(v) => `₡${(v / 1000).toFixed(0)}K`}
              />
              <Tooltip
                contentStyle={tooltipStyle}
                formatter={(v) => [formatCRC(v), "Precio Promedio"]}
              />
              <Legend />
              <Line
                type="monotone"
                dataKey="precio_promedio"
                stroke="#3b82f6"
                strokeWidth={2}
                dot={{ fill: "#3b82f6", r: 4 }}
                name="Precio Promedio"
              />
            </LineChart>
          </ResponsiveContainer>
          {/* Tabla resumen */}
          <div className="mt-6 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-gray-400 border-b border-gray-700">
                  <th className="text-left pb-2">Mes</th>
                  <th className="text-right pb-2">Precio Promedio</th>
                  <th className="text-right pb-2">Total Ofertas</th>
                </tr>
              </thead>
              <tbody>
                {serie.map((s, i) => (
                  <tr key={i} className="border-b border-gray-700/50 hover:bg-gray-700/30">
                    <td className="py-2 text-gray-300">{s.ANIO_MES}</td>
                    <td className="py-2 text-right text-white font-medium">
                      {formatCRC(s.precio_promedio)}
                    </td>
                    <td className="py-2 text-right text-gray-400">
                      {formatNum(s.total_ofertas)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {/* Promedio Móvil */}
      {tab === "movil" && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          {[movil3, movil6].map((m, idx) => (
            <div key={idx} className="bg-gray-800 rounded-xl p-6 border border-gray-700">
              <h3 className="text-white font-semibold mb-1">
                Promedio Móvil — {m?.ventana_meses} meses
              </h3>
              <p className="text-gray-400 text-xs mb-4">
                MAE: {formatCRC(m?.mae)}
              </p>
              <ResponsiveContainer width="100%" height={280}>
                <LineChart
                  data={m?.serie?.filter(x => x.ANIO_MES !== "2025-01")}
                  margin={{ left: 10, right: 10 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                  <XAxis
                    dataKey="ANIO_MES"
                    tick={{ fill: "#9ca3af", fontSize: 10 }}
                  />
                  <YAxis
                    tick={{ fill: "#9ca3af", fontSize: 10 }}
                    tickFormatter={(v) => `₡${(v / 1000).toFixed(0)}K`}
                  />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    formatter={(v) => v == null ? ["—", ""] : [formatCRC(v), ""]}
                  />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="precio_promedio"
                    stroke="#6366f1"
                    strokeWidth={2}
                    dot={false}
                    name="Real"
                  />
                  <Line
                    type="monotone"
                    dataKey="promedio_movil"
                    stroke="#f59e0b"
                    strokeWidth={2}
                    strokeDasharray="5 5"
                    dot={false}
                    name={`PM ${m?.ventana_meses}m`}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ))}
        </div>
      )}
      {/* Regresión Lineal */}
      {tab === "regresion" && regresion && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
            <h3 className="text-white font-semibold mb-1">
              Regresión Lineal + Proyección
            </h3>
            <p className="text-gray-400 text-xs mb-4">
              R² = {regresion.r2} | MAE = {formatCRC(regresion.mae)} | RMSE = {formatCRC(regresion.rmse)}
            </p>
            <ResponsiveContainer width="100%" height={320}>
              <LineChart
                data={[
                  ...regresion.serie.filter(x => x.ANIO_MES !== "2025-01"),
                  ...regresion.proyeccion.map(p => ({
                    ANIO_MES: p.ANIO_MES,
                    precio_promedio: null,
                    prediccion: p.precio_estimado,
                  }))
                ]}
                margin={{ left: 10, right: 10 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis dataKey="ANIO_MES" tick={{ fill: "#9ca3af", fontSize: 10 }} />
                <YAxis
                  tick={{ fill: "#9ca3af", fontSize: 10 }}
                  tickFormatter={(v) => `₡${(v / 1000).toFixed(0)}K`}
                />
                <Tooltip
                  contentStyle={tooltipStyle}
                  formatter={(v) => v == null ? ["—", ""] : [formatCRC(v), ""]}
                />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="precio_promedio"
                  stroke="#3b82f6"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                  name="Real"
                />
                <Line
                  type="monotone"
                  dataKey="prediccion"
                  stroke="#f43f5e"
                  strokeWidth={2}
                  strokeDasharray="6 3"
                  dot={{ r: 3 }}
                  name="Regresión / Proyección"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
          {/* Métricas y proyección */}
          <div className="space-y-4">
            <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
              <h4 className="text-white font-semibold mb-4">Parámetros del Modelo</h4>
              <div className="grid grid-cols-2 gap-4 text-sm">
                {[
                  { label: "Coeficiente (pendiente)", val: formatCRC(regresion.coeficiente) },
                  { label: "Intercepto",              val: formatCRC(regresion.intercepto) },
                  { label: "R²",                      val: regresion.r2 },
                  { label: "MAE",                     val: formatCRC(regresion.mae) },
                  { label: "RMSE",                    val: formatCRC(regresion.rmse) },
                  { label: "Tendencia",               val: regresion.tendencia },
                ].map(({ label, val }) => (
                  <div key={label} className="bg-gray-700/50 rounded-lg p-3">
                    <p className="text-gray-400 text-xs">{label}</p>
                    <p className="text-white font-medium capitalize">{val}</p>
                  </div>
                ))}
              </div>
            </div>
            <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
              <h4 className="text-white font-semibold mb-4">Proyección — Próximos 3 Meses</h4>
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-gray-400 border-b border-gray-700">
                    <th className="text-left pb-2">Mes</th>
                    <th className="text-right pb-2">Precio Estimado</th>
                  </tr>
                </thead>
                <tbody>
                  {regresion.proyeccion.map((p, i) => (
                    <tr key={i} className="border-b border-gray-700/50">
                      <td className="py-2 text-gray-300">{p.ANIO_MES}</td>
                      <td className="py-2 text-right text-red-400 font-medium">
                        {formatCRC(p.precio_estimado)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
      {/* Suavización Exponencial */}
      {tab === "suavizacion" && suavizacion && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
            <h3 className="text-white font-semibold mb-1">
              Suavización Exponencial Simple
            </h3>
            <p className="text-gray-400 text-xs mb-4">
              Alpha = {suavizacion.alpha} | MAE = {formatCRC(suavizacion.mae)} | RMSE = {formatCRC(suavizacion.rmse)}
            </p>
            <ResponsiveContainer width="100%" height={320}>
              <LineChart
                data={suavizacion.serie.filter(x => x.ANIO_MES !== "2025-01")}
                margin={{ left: 10, right: 10 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis dataKey="ANIO_MES" tick={{ fill: "#9ca3af", fontSize: 10 }} />
                <YAxis
                  tick={{ fill: "#9ca3af", fontSize: 10 }}
                  tickFormatter={(v) => `₡${(v / 1000).toFixed(0)}K`}
                />
                <Tooltip
                  contentStyle={tooltipStyle}
                  formatter={(v) => [formatCRC(v), ""]}
                />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="precio_promedio"
                  stroke="#3b82f6"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                  name="Real"
                />
                <Line
                  type="monotone"
                  dataKey="suavizado"
                  stroke="#10b981"
                  strokeWidth={2}
                  strokeDasharray="5 5"
                  dot={false}
                  name="Suavizado"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-4">
            <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
              <h4 className="text-white font-semibold mb-4">
                Proyección — Próximos 3 Meses
              </h4>
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-gray-400 border-b border-gray-700">
                    <th className="text-left pb-2">Mes</th>
                    <th className="text-right pb-2">Precio Estimado</th>
                  </tr>
                </thead>
                <tbody>
                  {suavizacion.proyeccion.map((p, i) => (
                    <tr key={i} className="border-b border-gray-700/50">
                      <td className="py-2 text-gray-300">{p.ANIO_MES}</td>
                      <td className="py-2 text-right text-green-400 font-medium">
                        {formatCRC(p.precio_estimado)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
              <h4 className="text-white font-semibold mb-3">
                ¿Qué significa Alpha = {suavizacion.alpha}?
              </h4>
              <p className="text-gray-400 text-sm leading-relaxed">
                Un alpha de <span className="text-white font-medium">{suavizacion.alpha}</span> indica
                que el modelo le da un <span className="text-white font-medium">
                {(suavizacion.alpha * 100).toFixed(0)}%</span> de peso a la observación más reciente
                y un <span className="text-white font-medium">
                {((1 - suavizacion.alpha) * 100).toFixed(0)}%</span> al historial previo.
                {suavizacion.alpha > 0.5
                  ? " El mercado es reactivo — los precios recientes dominan la tendencia."
                  : " El mercado es estable — el historial tiene mayor influencia en el pronóstico."
                }
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}