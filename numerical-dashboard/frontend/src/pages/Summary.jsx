import { useEffect, useState } from "react";
import { getSummary } from "../services/api";
import StatCard from "../components/StatCard";
import SectionTitle from "../components/SectionTitle";
import {
  Building2, Users, Package, FileText,
  Calendar, TrendingUp, DollarSign, Globe
} from "lucide-react";
import {
  PieChart, Pie, Cell, Tooltip,
  ResponsiveContainer, Legend
} from "recharts";
const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444"];
export default function Summary() {
  const [data, setData]     = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    getSummary()
      .then(setData)
      .finally(() => setLoading(false));
  }, []);
  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="text-gray-400 text-lg animate-pulse">Cargando datos...</div>
    </div>
  );
  if (!data) return (
    <div className="text-red-400">Error al cargar los datos.</div>
  );
  const monedaData = Object.entries(data.monedas).map(([name, value]) => ({
    name, value
  }));
  const formatNum = (n) => Number(n).toLocaleString("es-CR");
  return (
    <div>
      <SectionTitle
        title="Resumen General"
        subtitle="Vista global de las ofertas del mercado público costarricense 2024"
      />
      {/* KPI Cards */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4 mb-8">
        <StatCard
          title="Total Registros"
          value={formatNum(data.total_registros)}
          subtitle="Ofertas en la base de datos"
          color="blue"
          icon={FileText}
        />
        <StatCard
          title="Instituciones"
          value={formatNum(data.total_instituciones)}
          subtitle="Entidades públicas compradoras"
          color="purple"
          icon={Building2}
        />
        <StatCard
          title="Proveedores"
          value={formatNum(data.total_proveedores)}
          subtitle="Empresas oferentes"
          color="green"
          icon={Users}
        />
        <StatCard
          title="Productos Distintos"
          value={formatNum(data.total_productos)}
          subtitle="Códigos únicos de producto"
          color="orange"
          icon={Package}
        />
      </div>
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4 mb-8">
        <StatCard
          title="Procedimientos"
          value={formatNum(data.total_procedimientos)}
          subtitle="Procesos de compra únicos"
          color="teal"
          icon={FileText}
        />
        <StatCard
          title="Ofertas Elegibles"
          value={`${data.pct_elegibles}%`}
          subtitle="Del total de registros"
          color="green"
          icon={TrendingUp}
        />
        <StatCard
          title="Fecha Inicio"
          value={data.fecha_minima?.slice(0, 10)}
          subtitle="Primera oferta registrada"
          color="blue"
          icon={Calendar}
        />
        <StatCard
          title="Fecha Fin"
          value={data.fecha_maxima?.slice(0, 10)}
          subtitle="Última oferta registrada"
          color="purple"
          icon={Calendar}
        />
      </div>
      {/* Distribución de monedas */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Gráfico de pastel */}
        <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
          <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
            <Globe size={18} className="text-blue-400" />
            Distribución por Moneda
          </h3>
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie
                data={monedaData}
                cx="50%"
                cy="50%"
                outerRadius={90}
                dataKey="value"
                label={({ name, percent }) =>
                  `${name} ${(percent * 100).toFixed(1)}%`
                }
              >
                {monedaData.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip
                formatter={(v) => formatNum(v)}
                contentStyle={{
                  backgroundColor: "#1f2937",
                  border: "1px solid #374151",
                  borderRadius: "8px",
                  color: "#fff"
                }}
              />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>
        {/* Tabla de monedas */}
        <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
          <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
            <DollarSign size={18} className="text-green-400" />
            Detalle por Moneda
          </h3>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-gray-400 border-b border-gray-700">
                <th className="text-left pb-2">Moneda</th>
                <th className="text-right pb-2">Registros</th>
                <th className="text-right pb-2">% del Total</th>
              </tr>
            </thead>
            <tbody>
              {monedaData.map(({ name, value }) => (
                <tr key={name} className="border-b border-gray-700/50">
                  <td className="py-3 text-white font-medium">{name}</td>
                  <td className="py-3 text-right text-gray-300">
                    {formatNum(value)}
                  </td>
                  <td className="py-3 text-right text-gray-300">
                    {((value / data.total_registros) * 100).toFixed(2)}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {/* Barra de elegibilidad */}
          <div className="mt-6">
            <div className="flex justify-between text-sm text-gray-400 mb-2">
              <span>Elegibles</span>
              <span>{data.pct_elegibles}%</span>
            </div>
            <div className="w-full bg-gray-700 rounded-full h-3">
              <div
                className="bg-green-500 h-3 rounded-full transition-all"
                style={{ width: `${data.pct_elegibles}%` }}
              />
            </div>
            <div className="flex justify-between text-xs text-gray-500 mt-1">
              <span>0%</span>
              <span>100%</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}