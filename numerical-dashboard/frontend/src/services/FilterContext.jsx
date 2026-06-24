import { createContext, useContext, useState } from "react";
const FilterContext = createContext(null);
export function FilterProvider({ children }) {
  const [filtros, setFiltros] = useState({
    institucion:     "",
    proveedor:       "",
    codigo_producto: "",
  });
  const limpiar = () => setFiltros({
    institucion: "", proveedor: "", codigo_producto: ""
  });
  return (
    <FilterContext.Provider value={{ filtros, setFiltros, limpiar }}>
      {children}
    </FilterContext.Provider>
  );
}
export const useFiltros = () => useContext(FilterContext);