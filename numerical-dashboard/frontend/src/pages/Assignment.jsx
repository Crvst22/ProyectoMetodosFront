import { useEffect, useState } from "react";
import { getAsignacion, getComparativaProveedor } from "../services/api";
import SectionTitle from "../components/SectionTitle";
import StatCard from "../components/StatCard";
import { GitBranch, Search } from "lucide-react";
const tooltipStyle = {
  backgroundColor: "#1f2937",
  border: "1px solid #374151",
  borderRadius: "8px",
  color: "#fff"
};
export default function Assignment() {
  const [data,      setData]      = useState(null);
  const [loading,   setLoading]   = useState(true);
  const [cedula,    setCedula]    = useState("");
  const [provData,  setProvData]  = useState(null);
  const [provLoad,  setProvLoad]  = useState(false);
  const [provError, setProvError] = useState(null);
  useEffect(() => {
    getAsignacion(8, 8)
      .then(setData)
      .finally(() => setLoading(false));
  }, []);
  const handleBuscarProveedor = async () => {
    if (!cedula.trim()) return;
    setProvLoad(true);
    setProvError(null);
    setProvData(null);
    try {
      const res = await getComparativaProveedor(cedula.trim());
      if (res.error) setProvError(res.error);
      else setProvData(res);
    } catch {
      setProvError("Error al conectar con el servidor.");
    } finally {
      setProvLoad(false);
    }
  };
  const formatCRC = (n) =>
    n == null ? "—" :
    `₡${Number(n).toLocaleString("es-CR", { maximumFractionDigits: 0 })}`;
  const formatNum = (n) => Number(n).toLocaleString("es-CR");
  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="text-gray-400 text-lg animate-pulse">
        Calculando asignación óptima...
      </div>
    </div>
  );
  return (
    <div>
      <SectionTitle
        title="Modelo de Asignación"
        subtitle="Asignación óptima de proveedores a productos minimizando costo total"
      />
      {/* Explicación */}
      <div className="bg-gray-800 rounded-xl p-5 border border-gray-700 mb-6">
        <h3 className="text-white font-semibold mb-2">¿Cómo funciona el modelo?</h3>
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 text-sm text-gray-400">
          <div className="bg-gray-700/40 rounded-lg p-3">
            <p className="text-blue-400 font-medium mb-1">Método Principal</p>
            <p>Asignación greedy — selecciona el proveedor de menor precio mediano por cada producto.</p>
          </div>
          <div className="bg-gray-700/40 rounded-lg p-3">
            <p className="text-green-400 font-medium mb-1">Algoritmo Húngaro</p>
            <p>Se aplica cuando la matriz tiene densidad ≥ 50%. Garantiza el óptimo global.</p>
          </div>
          <div className="bg-gray-700/40 rounded-lg p-3">
            <p className="text-purple-400 font-medium mb-1">Precio de referencia</p>
            <p>Se usa el precio mediano por proveedor-producto para mayor robustez estadística.</p>
          </div>
        </div>
      </div>
      {/* KPIs */}
      {data && (
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
          <StatCard
            title="Productos Analizados"
            value={data.total_productos}
            subtitle="Con al menos 1 proveedor"
            color="blue"
            icon={GitBranch}
          />
          <StatCard
            title="Proveedores"
            value={data.total_proveedores}
            subtitle="En la matriz de costos"
            color="purple"
            icon={GitBranch}
          />
          <StatCard
            title="Costo Total Óptimo"
            value={formatCRC(data.costo_total_optimo)}
            subtitle="Suma de mejores precios"
            color="green"
            icon={GitBranch}
          />
          <StatCard
            title="Densidad Matriz"
            value={`${data.densidad_matriz_pct}%`}
            subtitle={data.algoritmo_hungaro?.aplicable
              ? "✅ Húngaro aplicado"
              : "⚠️ Greedy aplicado"}
            color={data.densidad_matriz_pct >= 50 ? "green" : "orange"}
            icon={GitBranch}
          />
        </div>
      )}
      {/* Asignaciones óptimas */}
      {data && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 mb-6">
          {/* Tabla de asignaciones */}
          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
            <h3 className="text-white font-semibold mb-1">
              Plan de Asignación Óptima
            </h3>
            <p className="text-gray-400 text-xs mb-4">
              Método: {data.metodo_principal}
            </p>
            <div className="overflow-y-auto max-h-72">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-gray-800">
                  <tr className="text-gray-400 border-b border-gray-700">
                    <th className="text-left pb-2">Proveedor</th>
                    <th className="text-left pb-2">Producto</th>
                    <th className="text-right pb-2">Precio Mediano</th>
                    <th className="text-right pb-2">Competidores</th>
                  </tr>
                </thead>
                <tbody>
                  {data.asignaciones.map((a, i) => (
                    <tr
                      key={i}
                      className="border-b border-gray-700/50 hover:bg-gray-700/30"
                    >
                      <td className="py-2 text-gray-300 text-xs">
                        {a.proveedor}
                      </td>
                      <td className="py-2 text-gray-400 text-xs">
                        ...{a.descripcion_corta}
                      </td>
                      <td className="py-2 text-right text-green-400 font-medium">
                        {formatCRC(a.precio_mediano_crc)}
                      </td>
                      <td className="py-2 text-right">
                        {a.es_unico_proveedor ? (
                          <span className="text-red-400 text-xs">⚠️ Único</span>
                        ) : (
                          <span className="text-gray-400">{a.competidores}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {/* Alertas */}
            {data.asignaciones.some(a => a.es_unico_proveedor) && (
              <div className="mt-4 bg-red-500/10 border border-red-500/30
                rounded-lg p-3 text-red-400 text-xs">
                ⚠️ Algunos productos tienen un único proveedor disponible —
                riesgo de dependencia y posible monopolio de precio.
              </div>
            )}
          </div>
          {/* Matriz de costos — heatmap texto */}
          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
            <h3 className="text-white font-semibold mb-1">
              Matriz de Costos
            </h3>
            <p className="text-gray-400 text-xs mb-4">
              Precio mediano por proveedor × producto (null = no ofertó)
            </p>
            <div className="overflow-x-auto">
              <table className="text-xs w-full">
                <thead>
                  <tr className="text-gray-400 border-b border-gray-700">
                    <th className="text-left pb-2 pr-2">Proveedor</th>
                    {data.productos.map(p => (
                      <th key={p} className="text-right pb-2 px-1">
                        ...{p.slice(-6)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.matriz_costos.map((fila, i) => (
                    <tr key={i} className="border-b border-gray-700/30">
                      <td className="py-2 pr-2 text-gray-400">
                        {fila.proveedor}
                      </td>
                      {data.productos.map(p => {
                        const val = fila[p];
                        return (
                          <td key={p} className="py-2 px-1 text-right">
                            {val != null ? (
                              <span className={`
                                px-1 py-0.5 rounded text-xs
                                ${val < 100000
                                  ? "bg-green-500/20 text-green-400"
                                  : val < 500000
                                    ? "bg-blue-500/20 text-blue-400"
                                    : "bg-red-500/20 text-red-400"}
                              `}>
                                {`₡${(val / 1000).toFixed(0)}K`}
                              </span>
                            ) : (
                              <span className="text-gray-600">—</span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {/* Leyenda */}
            <div className="flex gap-4 mt-4 text-xs text-gray-400">
              <span className="flex items-center gap-1">
                <span className="w-3 h-3 rounded bg-green-500/40 inline-block" />
                &lt; ₡100K
              </span>
              <span className="flex items-center gap-1">
                <span className="w-3 h-3 rounded bg-blue-500/40 inline-block" />
                ₡100K – ₡500K
              </span>
              <span className="flex items-center gap-1">
                <span className="w-3 h-3 rounded bg-red-500/40 inline-block" />
                &gt; ₡500K
              </span>
            </div>
          </div>
        </div>
      )}
      {/* Algoritmo Húngaro */}
      {data?.algoritmo_hungaro && (
        <div className={`rounded-xl p-5 border mb-6
          ${data.algoritmo_hungaro.aplicable
            ? "bg-green-500/10 border-green-500/30"
            : "bg-yellow-500/10 border-yellow-500/30"}`}>
          <h3 className={`font-semibold mb-1
            ${data.algoritmo_hungaro.aplicable
              ? "text-green-400"
              : "text-yellow-400"}`}>
            Algoritmo Húngaro —
            {data.algoritmo_hungaro.aplicable ? " ✅ Aplicado" : " ⚠️ No aplicable"}
          </h3>
          {data.algoritmo_hungaro.aplicable ? (
            <div>
              <p className="text-gray-400 text-sm mb-3">
                Costo óptimo global: {" "}
                <span className="text-white font-bold">
                  {formatCRC(data.algoritmo_hungaro.costo_optimo)}
                </span>
              </p>
              <div className="grid grid-cols-2 xl:grid-cols-4 gap-2">
                {data.algoritmo_hungaro.asignaciones?.map((a, i) => (
                  <div key={i} className="bg-gray-800 rounded-lg p-3 text-xs">
                    <p className="text-gray-400">Proveedor</p>
                    <p className="text-white font-medium">{a.proveedor}</p>
                    <p className="text-gray-400 mt-1">Producto</p>
                    <p className="text-gray-300">...{a.producto}</p>
                    <p className="text-green-400 font-bold mt-1">
                      {formatCRC(a.precio_mediano)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-gray-400 text-sm">{data.algoritmo_hungaro.razon}</p>
          )}
        </div>
      )}
      {/* Buscador de proveedor */}
      <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
        <h3 className="text-white font-semibold mb-2 flex items-center gap-2">
          <Search size={18} className="text-blue-400" />
          Competitividad por Proveedor
        </h3>
        <p className="text-gray-400 text-sm mb-4">
          ¿En qué productos es más competitivo un proveedor específico?
        </p>
        <div className="flex gap-3 mb-4">
          <input
            type="text"
            value={cedula}
            onChange={(e) => setCedula(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleBuscarProveedor()}
            placeholder="Cédula del proveedor. Ej: 3002215344"
            className="flex-1 bg-gray-700 border border-gray-600 rounded-lg
              px-4 py-2 text-white placeholder-gray-500 focus:outline-none
              focus:border-blue-500 text-sm"
          />
          <button
            onClick={handleBuscarProveedor}
            disabled={provLoad || !cedula.trim()}
            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2
              rounded-lg font-medium transition-colors disabled:opacity-50"
          >
            {provLoad ? "Buscando..." : "Analizar"}
          </button>
        </div>
        {provError && (
          <div className="bg-red-500/10 border border-red-500/30
            rounded-lg p-3 text-red-400 text-sm mb-4">
            {provError}
          </div>
        )}
        {provData && (
          <>
            <div className="grid grid-cols-2 xl:grid-cols-3 gap-4 mb-4">
              <div className="bg-gray-700/50 rounded-lg p-4">
                <p className="text-gray-400 text-xs">Total productos ofertados</p>
                <p className="text-white text-2xl font-bold">
                  {formatNum(provData.total_productos_oferta)}
                </p>
              </div>
              <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-4">
                <p className="text-gray-400 text-xs">Productos con mejor precio</p>
                <p className="text-green-400 text-2xl font-bold">
                  {formatNum(provData.productos_mejor_precio)}
                </p>
              </div>
              <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-4">
                <p className="text-gray-400 text-xs">% de competitividad</p>
                <p className="text-blue-400 text-2xl font-bold">
                  {provData.pct_mejor_precio}%
                </p>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-gray-400 border-b border-gray-700">
                    <th className="text-left pb-2">Código Producto</th>
                    <th className="text-right pb-2">Precio Mediano</th>
                    <th className="text-right pb-2">Mín. Mercado</th>
                    <th className="text-right pb-2">Diferencia</th>
                  </tr>
                </thead>
                <tbody>
                  {provData.detalle.map((d, i) => (
                    <tr key={i}
                      className="border-b border-gray-700/50 hover:bg-gray-700/30">
                      <td className="py-2 text-gray-300 text-xs">
                        ...{d.CODIGO_PRODUCTO?.slice(-12)}
                      </td>
                      <td className="py-2 text-right text-white">
                        {formatCRC(d.precio_mediano)}
                      </td>
                      <td className="py-2 text-right text-gray-400">
                        {formatCRC(d.precio_minimo_mercado)}
                      </td>
                      <td className="py-2 text-right">
                        <span className={`text-xs font-medium
                          ${d.diferencia_pct === 0
                            ? "text-green-400"
                            : "text-yellow-400"}`}>
                          {d.diferencia_pct === 0 ? "✅ Mejor" : `+${d.diferencia_pct}%`}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}