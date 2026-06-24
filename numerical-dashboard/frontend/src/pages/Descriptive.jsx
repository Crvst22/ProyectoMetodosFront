import { useEffect, useState } from "react";
import { getTopProductos, getTopProveedores } from "../services/api";
import SectionTitle from "../components/SectionTitle";
import StatCard from "../components/StatCard";
import { BarChart2, Users } from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid, Cell
} from "recharts";
const COLORS = ["#3b82f6","#6366f1","#8b5cf6","#a855f7",
                 "#ec4899","#f43f5e","#f97316","#eab308",
                 "#22c55e","#14b8a6"];
const tooltipStyle = {
  backgroundColor: "#1f2937",
  border: "1px solid #374151",
  borderRadius: "8px",
  color: "#fff"
};
export default function Descriptive() {
  const [productos,   setProductos]   = useState([]);
  const [proveedores, setProveedores] = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [tab,         setTab]         = useState("productos");
  useEffect(() => {
    Promise.all([getTopProductos(10), getTopProveedores(10)])
      .then(([p, pv]) => {
        setProductos(p);
        setProveedores(pv);
      })
      .finally(() => setLoading(false));
  }, []);
  const formatNum = (n) => Number(n).toLocaleString("es-CR");
  const formatCRC = (n) => `₡${Number(n).toLocaleString("es-CR", { maximumFractionDigits: 0 })}`;
  const shortLabel = (str) => str?.length > 30 ? str.slice(0, 30) + "…" : str;
  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="text-gray-400 text-lg animate-pulse">Cargando estadísticas...</div>
    </div>
  );
  return (
    <div>
      <SectionTitle
        title="Análisis Estadístico Descriptivo"
        subtitle="Distribución de ofertas por producto y proveedor"
      />
      {/* KPIs rápidos */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4 mb-8">
        <StatCard
          title="Top Producto"
          value={formatNum(productos[0]?.total_ofertas)}
          subtitle={shortLabel(productos[0]?.DESCRIPCION_PRODUCTO)}
          color="blue"
          icon={BarChart2}
        />
        <StatCard
          title="Top Proveedor"
          value={formatNum(proveedores[0]?.total_ofertas)}
          subtitle={`Cédula: ${proveedores[0]?.CEDULA_PROVEEDOR}`}
          color="purple"
          icon={Users}
        />
        <StatCard
          title="Monto Mayor Proveedor"
          value={formatCRC(proveedores[0]?.monto_total)}
          subtitle="Monto total ofertado"
          color="green"
          icon={Users}
        />
        <StatCard
          title="Productos Distintos"
          value={formatNum(proveedores[0]?.total_productos)}
          subtitle="Top proveedor"
          color="orange"
          icon={BarChart2}
        />
      </div>
      {/* Tabs */}
      <div className="flex gap-2 mb-6">
        <button
          onClick={() => setTab("productos")}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors
            ${tab === "productos"
              ? "bg-blue-600 text-white"
              : "bg-gray-800 text-gray-400 hover:text-white"}`}
        >
          Top Productos
        </button>
        <button
          onClick={() => setTab("proveedores")}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors
            ${tab === "proveedores"
              ? "bg-blue-600 text-white"
              : "bg-gray-800 text-gray-400 hover:text-white"}`}
        >
          Top Proveedores
        </button>
      </div>
      {tab === "productos" && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          {/* Gráfico productos */}
          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
            <h3 className="text-white font-semibold mb-4">
              Top 10 Productos más Ofertados
            </h3>
            <ResponsiveContainer width="100%" height={320}>
              <BarChart
                data={productos}
                layout="vertical"
                margin={{ left: 10, right: 20 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis
                  type="number"
                  tick={{ fill: "#9ca3af", fontSize: 11 }}
                  tickFormatter={formatNum}
                />
                <YAxis
                  type="category"
                  dataKey="DESCRIPCION_PRODUCTO"
                  tick={{ fill: "#9ca3af", fontSize: 10 }}
                  width={140}
                  tickFormatter={shortLabel}
                />
                <Tooltip
                  contentStyle={tooltipStyle}
                  formatter={(v) => [formatNum(v), "Ofertas"]}
                  labelFormatter={shortLabel}
                />
                <Bar dataKey="total_ofertas" radius={[0, 4, 4, 0]}>
                  {productos.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          {/* Tabla productos */}
          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
            <h3 className="text-white font-semibold mb-4">Detalle</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-gray-400 border-b border-gray-700">
                    <th className="text-left pb-2">#</th>
                    <th className="text-left pb-2">Producto</th>
                    <th className="text-right pb-2">Ofertas</th>
                  </tr>
                </thead>
                <tbody>
                  {productos.map((p, i) => (
                    <tr key={i} className="border-b border-gray-700/50 hover:bg-gray-700/30">
                      <td className="py-2 text-gray-500">{i + 1}</td>
                      <td className="py-2 text-gray-300 max-w-xs">
                        <span title={p.DESCRIPCION_PRODUCTO}>
                          {shortLabel(p.DESCRIPCION_PRODUCTO)}
                        </span>
                      </td>
                      <td className="py-2 text-right text-white font-medium">
                        {formatNum(p.total_ofertas)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
      {tab === "proveedores" && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          {/* Gráfico proveedores */}
          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
            <h3 className="text-white font-semibold mb-4">
              Top 10 Proveedores más Activos
            </h3>
            <ResponsiveContainer width="100%" height={320}>
              <BarChart
                data={proveedores}
                layout="vertical"
                margin={{ left: 10, right: 20 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis
                  type="number"
                  tick={{ fill: "#9ca3af", fontSize: 11 }}
                  tickFormatter={formatNum}
                />
                <YAxis
                  type="category"
                  dataKey="CEDULA_PROVEEDOR"
                  tick={{ fill: "#9ca3af", fontSize: 11 }}
                  width={100}
                />
                <Tooltip
                  contentStyle={tooltipStyle}
                  formatter={(v) => [formatNum(v), "Ofertas"]}
                />
                <Bar dataKey="total_ofertas" radius={[0, 4, 4, 0]}>
                  {proveedores.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          {/* Tabla proveedores */}
          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
            <h3 className="text-white font-semibold mb-4">Detalle</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-gray-400 border-b border-gray-700">
                    <th className="text-left pb-2">Cédula</th>
                    <th className="text-right pb-2">Ofertas</th>
                    <th className="text-right pb-2">Productos</th>
                    <th className="text-right pb-2">Monto Total</th>
                  </tr>
                </thead>
                <tbody>
                  {proveedores.map((p, i) => (
                    <tr key={i} className="border-b border-gray-700/50 hover:bg-gray-700/30">
                      <td className="py-2 text-gray-300">{p.CEDULA_PROVEEDOR}</td>
                      <td className="py-2 text-right text-white">
                        {formatNum(p.total_ofertas)}
                      </td>
                      <td className="py-2 text-right text-gray-300">
                        {formatNum(p.total_productos)}
                      </td>
                      <td className="py-2 text-right text-green-400">
                        {formatCRC(p.monto_total)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}