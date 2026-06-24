import {
  LayoutDashboard, BarChart2, TrendingUp,
  LineChart, Shuffle, GitBranch, FlaskConical
} from "lucide-react";
const links = [
  { id: "summary",  label: "Resumen General",       icon: LayoutDashboard },
  { id: "descriptive", label: "Estadística",         icon: BarChart2 },
  { id: "probability", label: "Probabilidad",        icon: TrendingUp },
  { id: "forecasting", label: "Pronósticos",         icon: LineChart },
  { id: "lp",          label: "Prog. Lineal",        icon: Shuffle },
  { id: "assignment",  label: "Asignación",          icon: GitBranch },
  { id: "simulation",  label: "Simulación",          icon: FlaskConical },
];
export default function Sidebar({ active, onChange }) {
  return (
    <aside className="w-64 min-h-screen bg-gray-900 border-r border-gray-700 flex flex-col">
      {/* Logo */}
      <div className="p-6 border-b border-gray-700">
        <h1 className="text-white font-bold text-lg leading-tight">
          Métodos Cuantitativos
        </h1>
        <p className="text-gray-400 text-xs mt-1">IF7200 — UCR 2026</p>
      </div>
      {/* Nav */}
      <nav className="flex-1 p-4 space-y-1">
        {links.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => onChange(id)}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors
              ${active === id
                ? "bg-blue-600 text-white"
                : "text-gray-400 hover:bg-gray-800 hover:text-white"
              }`}
          >
            <Icon size={18} />
            {label}
          </button>
        ))}
      </nav>
      {/* Footer */}
      <div className="p-4 border-t border-gray-700">
        <p className="text-gray-500 text-xs">Cristopher Zúñiga</p>
        <p className="text-gray-500 text-xs">Sirleni Aguilar</p>
      </div>
    </aside>
  );
}