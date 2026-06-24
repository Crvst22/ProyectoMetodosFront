import { useEffect, useState } from "react";
import {
  getSimTipoCambio,
  getSimDescuento,
  getSimMontecarlo,
} from "../services/api";
import SectionTitle from "../components/SectionTitle";
import StatCard from "../components/StatCard";
import { FlaskConical, TrendingUp } from "lucide-react";
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid, Legend,
  ReferenceLine, Cell
} from "recharts";
const tooltipStyle = {
  backgroundColor: "#1f2937",
  border: "1px solid #374151",
  borderRadius: "8px",
  color: "#fff"
};
const COLORS = ["#ef4444","#f97316","#3b82f6","#22c55e","#10b981"];
export default function Simulation() {
  const [tipoCambio,  setTipoCambio]  = useState(null);
  const [descuento,   setDescuento]   = useState(null);
  const [montecarlo,  setMontecarlo]  = useState(null);
  const [loading,     setLoading]     = useState(true);
  const [tab,         setTab]         = useState("tipocambio");
  useEffect(() => {
    Promise.all([
      getSimTipoCambio(),
      getSimDescuento(),
      getSimMontecarlo(5000),
    ]).then(([tc, desc, mc]) => {
      setTipoCambio(tc);
      setDescuento(desc);
      setMontecarlo(mc);
    }).finally(() => setLoading(false));
  }, []);
  const formatCRC = (n) =>
    n == null ? "—" :
    `₡${Number(n).toLocaleString("es-CR", { maximumFractionDigits: 0 })}`;
  const formatNum = (n) => Number(n).toLocaleString("es-CR");
  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="text-gray-400 text-lg animate-pulse">
        Ejecutando simulaciones...
      </div>
    </div>
  );
  const tabs = [
    { id: "tipocambio", label: "Tipo de Cambio" },
    { id: "descuento",  label: "Descuentos" },
    { id: "montecarlo", label: "Monte Carlo" },
  ];
  return (
    <div>
      <SectionTitle
        title="Simulación de Escenarios"
        subtitle="Análisis del impacto de variables clave sobre los precios del mercado"
      />
      {/* Explicación */}
      <div className="bg-gray-800 rounded-xl p-5 border border-gray-700 mb-6">
        <h3 className="text-white font-semibold mb-2">Modelos implementados</h3>
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 text-sm text-gray-400">
          <div className="bg-gray-700/40 rounded-lg p-3">
            <p className="text-blue-400 font-medium mb-1">Tipo de Cambio</p>
            <p>Simula el impacto de variaciones del tipo de cambio sobre
              ofertas en USD/EUR convertidas a CRC.</p>
          </div>
          <div className="bg-gray-700/40 rounded-lg p-3">
            <p className="text-green-400 font-medium mb-1">Descuentos</p>
            <p>Evalúa el ahorro potencial al aplicar distintos niveles de
              descuento sobre el monto total de compras.</p>
          </div>
          <div className="bg-gray-700/40 rounded-lg p-3">
            <p className="text-purple-400 font-medium mb-1">Monte Carlo</p>
            <p>Genera {formatNum(montecarlo?.n_simulaciones)} simulaciones
              con distribución log-normal calibrada con datos reales.</p>
          </div>
        </div>
      </div>
      {/* KPIs globales */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4 mb-8">
        <StatCard
          title="Ofertas USD/EUR"
          value={formatNum(tipoCambio?.ofertas_usd_eur)}
          subtitle="Expuestas al tipo de cambio"
          color="orange"
          icon={FlaskConical}
        />
        <StatCard
          title="Precio Base USD→CRC"
          value={formatCRC(tipoCambio?.precio_base_usd_crc)}
          subtitle="Mediana actual"
          color="blue"
          icon={FlaskConical}
        />
        <StatCard
          title="Mediana Monte Carlo"
          value={formatCRC(montecarlo?.estadisticas_simuladas?.mediana)}
          subtitle="Precio esperado simulado"
          color="purple"
          icon={TrendingUp}
        />
        <StatCard
          title="Ahorro c/20% descuento"
          value={formatCRC(
            descuento?.escenarios?.find(e => e.descuento_pct === 20)?.ahorro_total_crc
          )}
          subtitle="Sobre monto total del mercado"
          color="green"
          icon={FlaskConical}
        />
      </div>
      {/* Tabs */}
      <div className="flex gap-2 mb-6">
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
      {/* ── Tipo de Cambio ── */}
      {tab === "tipocambio" && tipoCambio && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          {/* Gráfico */}
          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
            <h3 className="text-white font-semibold mb-1">
              Precio USD→CRC según variación del TC
            </h3>
            <p className="text-gray-400 text-xs mb-4">
              TC base: ₡{tipoCambio.escenarios[2]?.tipo_cambio_simulado}
            </p>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart
                data={tipoCambio.escenarios}
                margin={{ left: 10, right: 20 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis
                  dataKey="variacion_pct"
                  tick={{ fill: "#9ca3af", fontSize: 11 }}
                  tickFormatter={(v) => `${v}%`}
                  label={{
                    value: "Variación TC (%)",
                    position: "insideBottom",
                    fill: "#6b7280",
                    fontSize: 11,
                    offset: -2
                  }}
                />
                <YAxis
                  tick={{ fill: "#9ca3af", fontSize: 11 }}
                  tickFormatter={(v) => `₡${(v / 1000).toFixed(0)}K`}
                />
                <Tooltip
                  contentStyle={tooltipStyle}
                  formatter={(v, name) => [
                    name === "precio_mediano_usd_crc"
                      ? formatCRC(v)
                      : formatCRC(v),
                    name === "precio_mediano_usd_crc" ? "USD→CRC" : "CRC"
                  ]}
                />
                <Legend />
                <ReferenceLine
                  x={0}
                  stroke="#f59e0b"
                  strokeDasharray="4 4"
                  label={{ value: "Base", fill: "#f59e0b", fontSize: 10 }}
                />
                <Line
                  type="monotone"
                  dataKey="precio_mediano_usd_crc"
                  stroke="#3b82f6"
                  strokeWidth={2}
                  dot={{ r: 4 }}
                  name="USD→CRC"
                />
                <Line
                  type="monotone"
                  dataKey="precio_mediano_crc_crc"
                  stroke="#10b981"
                  strokeWidth={2}
                  strokeDasharray="5 5"
                  dot={{ r: 3 }}
                  name="CRC (sin cambio)"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
          {/* Tabla escenarios */}
          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
            <h3 className="text-white font-semibold mb-4">
              Escenarios de Tipo de Cambio
            </h3>
            <table className="w-full text-sm">
              <thead>
                <tr className="text-gray-400 border-b border-gray-700">
                  <th className="text-left pb-2">Variación</th>
                  <th className="text-right pb-2">TC Simulado</th>
                  <th className="text-right pb-2">Precio USD→CRC</th>
                  <th className="text-right pb-2">Impacto</th>
                </tr>
              </thead>
              <tbody>
                {tipoCambio.escenarios.map((e, i) => (
                  <tr
                    key={i}
                    className={`border-b border-gray-700/50
                      ${e.variacion_pct === 0
                        ? "bg-yellow-500/10"
                        : "hover:bg-gray-700/30"}`}
                  >
                    <td className="py-2">
                      <span className={`font-medium
                        ${e.variacion_pct < 0
                          ? "text-green-400"
                          : e.variacion_pct > 0
                            ? "text-red-400"
                            : "text-yellow-400"}`}>
                        {e.variacion_pct > 0 ? "+" : ""}{e.variacion_pct}%
                      </span>
                    </td>
                    <td className="py-2 text-right text-gray-300">
                      ₡{e.tipo_cambio_simulado}
                    </td>
                    <td className="py-2 text-right text-white font-medium">
                      {formatCRC(e.precio_mediano_usd_crc)}
                    </td>
                    <td className="py-2 text-right">
                      <span className={`text-xs font-medium
                        ${e.impacto_absoluto_crc < 0
                          ? "text-green-400"
                          : e.impacto_absoluto_crc > 0
                            ? "text-red-400"
                            : "text-gray-400"}`}>
                        {e.impacto_absoluto_crc === 0
                          ? "Base"
                          : `${e.impacto_absoluto_crc > 0 ? "+" : ""}${formatCRC(e.impacto_absoluto_crc)}`}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {/* ── Descuentos ── */}
      {tab === "descuento" && descuento && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          {/* Gráfico */}
          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
            <h3 className="text-white font-semibold mb-1">
              Ahorro Total por Nivel de Descuento
            </h3>
            <p className="text-gray-400 text-xs mb-4">
              Monto base: {formatCRC(descuento.precio_base_mediano)} (mediana)
            </p>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart
                data={descuento.escenarios}
                margin={{ left: 10, right: 20 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis
                  dataKey="descuento_pct"
                  tick={{ fill: "#9ca3af", fontSize: 11 }}
                  tickFormatter={(v) => `${v}%`}
                />
                <YAxis
                  tick={{ fill: "#9ca3af", fontSize: 10 }}
                  tickFormatter={(v) => `₡${(v / 1e12).toFixed(1)}T`}
                />
                <Tooltip
                  contentStyle={tooltipStyle}
                  formatter={(v, name) => [
                    formatCRC(v),
                    name === "ahorro_total_crc" ? "Ahorro" : "Monto Nuevo"
                  ]}
                />
                <Legend />
                <Bar
                  dataKey="ahorro_total_crc"
                  name="Ahorro Total"
                  radius={[4, 4, 0, 0]}
                >
                  {descuento.escenarios.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          {/* Tabla */}
          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
            <h3 className="text-white font-semibold mb-4">
              Escenarios de Descuento
            </h3>
            <table className="w-full text-sm">
              <thead>
                <tr className="text-gray-400 border-b border-gray-700">
                  <th className="text-left pb-2">Descuento</th>
                  <th className="text-right pb-2">Precio Mediano</th>
                  <th className="text-right pb-2">Monto Total</th>
                  <th className="text-right pb-2">Ahorro</th>
                </tr>
              </thead>
              <tbody>
                {descuento.escenarios.map((e, i) => (
                  <tr
                    key={i}
                    className={`border-b border-gray-700/50
                      ${e.descuento_pct === 0
                        ? "bg-gray-700/30"
                        : "hover:bg-gray-700/30"}`}
                  >
                    <td className="py-2 text-white font-medium">
                      {e.descuento_pct}%
                    </td>
                    <td className="py-2 text-right text-gray-300">
                      {formatCRC(e.precio_mediano_nuevo)}
                    </td>
                    <td className="py-2 text-right text-gray-300 text-xs">
                      {formatCRC(e.monto_total_nuevo)}
                    </td>
                    <td className="py-2 text-right text-green-400 font-medium">
                      {e.ahorro_total_crc === 0
                        ? "—"
                        : formatCRC(e.ahorro_total_crc)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {/* ── Monte Carlo ── */}
      {tab === "montecarlo" && montecarlo && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          {/* Histograma simulado */}
          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
            <h3 className="text-white font-semibold mb-1">
              Distribución Simulada — {formatNum(montecarlo.n_simulaciones)} iteraciones
            </h3>
            <p className="text-gray-400 text-xs mb-4">
              Log-normal calibrada con datos reales (μ={montecarlo.parametros.mu_log},
              σ={montecarlo.parametros.sigma_log})
            </p>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart
                data={montecarlo.histograma}
                margin={{ left: 10, right: 10 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis
                  dataKey="rango_inicio"
                  tick={{ fill: "#9ca3af", fontSize: 9 }}
                  tickFormatter={(v) => `₡${(v / 1000).toFixed(0)}K`}
                  interval={4}
                  angle={-30}
                  textAnchor="end"
                  height={45}
                />
                <YAxis
                  tick={{ fill: "#9ca3af", fontSize: 10 }}
                  tickFormatter={(v) => `${v}%`}
                />
                <Tooltip
                  contentStyle={tooltipStyle}
                  formatter={(v) => [`${v}%`, "Frecuencia"]}
                />
                <Bar
                  dataKey="frecuencia_pct"
                  fill="#8b5cf6"
                  radius={[4, 4, 0, 0]}
                  name="Frecuencia %"
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
          {/* Estadísticas y percentiles */}
          <div className="space-y-4">
            {/* Estadísticas simuladas */}
            <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
              <h3 className="text-white font-semibold mb-4">
                Estadísticas de la Simulación
              </h3>
              <div className="grid grid-cols-2 gap-3 text-sm">
                {[
                  { label: "Media simulada",    val: formatCRC(montecarlo.estadisticas_simuladas.media) },
                  { label: "Mediana simulada",  val: formatCRC(montecarlo.estadisticas_simuladas.mediana) },
                  { label: "Desviación Std",    val: formatCRC(montecarlo.estadisticas_simuladas.desviacion_std) },
                  { label: "Mínimo simulado",   val: formatCRC(montecarlo.estadisticas_simuladas.minimo) },
                  { label: "Mediana real",       val: formatCRC(montecarlo.precio_real_mediano) },
                  { label: "P(X < mediana real)", val: `${montecarlo.prob_menor_mediano}%` },
                ].map(({ label, val }) => (
                  <div key={label} className="bg-gray-700/50 rounded-lg p-3">
                    <p className="text-gray-400 text-xs">{label}</p>
                    <p className="text-white font-medium">{val}</p>
                  </div>
                ))}
              </div>
            </div>
            {/* Percentiles */}
            <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
              <h3 className="text-white font-semibold mb-4">
                Percentiles Simulados
              </h3>
              <div className="space-y-3">
                {Object.entries(montecarlo.percentiles).map(([key, val]) => (
                  <div key={key}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-gray-400 uppercase">{key}</span>
                      <span className="text-white font-medium">{formatCRC(val)}</span>
                    </div>
                    <div className="w-full bg-gray-700 rounded-full h-2">
                      <div
                        className="bg-purple-500 h-2 rounded-full"
                        style={{
                          width: `${Math.min(
                            (val / montecarlo.percentiles.p95) * 100, 100
                          )}%`
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-4 bg-purple-500/10 border border-purple-500/30
                rounded-lg p-3 text-sm text-purple-300">
                El <strong>{montecarlo.prob_menor_mediano}%</strong> de los precios
                simulados están por debajo de la mediana real del mercado
                ({formatCRC(montecarlo.precio_real_mediano)}), confirmando que
                la distribución log-normal modela bien el comportamiento del mercado.
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}