import useCountUp from "../hooks/useCountUp";
function AnimatedValue({ value }) {
  const isNumeric = !isNaN(
    parseFloat(String(value)?.replace(/[₡,%\s]/g, ""))
  );
  const rawNumber = parseFloat(
    String(value)?.replace(/[₡,%\s.]/g, "").replace(",", ".")
  );
  const count = useCountUp(isNumeric ? rawNumber : 0);
  if (!isNumeric) return <span>{value}</span>;
  const formatted = String(value);
  if (formatted.includes("₡")) {
    return <span>₡{Math.round(count).toLocaleString("es-CR")}</span>;
  }
  if (formatted.includes("%")) {
    return <span>{count.toFixed(2)}%</span>;
  }
  return <span>{Math.round(count).toLocaleString("es-CR")}</span>;
}
export default function StatCard({
  title, value, subtitle, color = "blue", icon: Icon
}) {
  const colors = {
    blue:   "bg-blue-600",
    green:  "bg-emerald-600",
    purple: "bg-purple-600",
    orange: "bg-orange-500",
    red:    "bg-red-600",
    teal:   "bg-teal-600",
  };
  const borders = {
    blue:   "border-blue-500/30",
    green:  "border-emerald-500/30",
    purple: "border-purple-500/30",
    orange: "border-orange-500/30",
    red:    "border-red-500/30",
    teal:   "border-teal-500/30",
  };
  return (
    <div className={`bg-gray-800 rounded-xl p-5 border ${borders[color]}
      hover:scale-105 transition-transform duration-200`}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-gray-400 text-xs uppercase tracking-wider">
            {title}
          </p>
          <p className="text-white text-2xl font-bold mt-1">
            <AnimatedValue value={value} />
          </p>
          {subtitle && (
            <p className="text-gray-500 text-xs mt-1">{subtitle}</p>
          )}
        </div>
        {Icon && (
          <div className={`${colors[color]} p-2 rounded-lg`}>
            <Icon size={20} className="text-white" />
          </div>
        )}
      </div>
    </div>
  );
}