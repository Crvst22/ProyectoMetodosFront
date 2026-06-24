import { useState } from "react";
import Sidebar        from "./components/Sidebar";
import Header         from "./components/Header";
import LoadingScreen  from "./components/LoadingScreen";
import Summary        from "./pages/Summary";
import Descriptive    from "./pages/Descriptive";
import Probability    from "./pages/Probability";
import Forecasting    from "./pages/Forecasting";
import LinearProg     from "./pages/LinearProgramming";
import Assignment     from "./pages/Assignment";
import Simulation     from "./pages/Simulation";
import { FilterProvider } from "./services/FilterContext.jsx";

const pages = {
  summary:     Summary,
  descriptive: Descriptive,
  probability: Probability,
  forecasting: Forecasting,
  lp:          LinearProg,
  assignment:  Assignment,
  simulation:  Simulation,
};
export default function App() {
  const [activePage, setActivePage] = useState("summary");
  const [listo,      setListo]      = useState(false);
  const Page = pages[activePage];
  if (!listo) {
    return <LoadingScreen onReady={() => setListo(true)} />;
  }
  return (
    <FilterProvider>
      <div className="flex min-h-screen bg-gray-950 text-white">
        <Sidebar active={activePage} onChange={setActivePage} />
        <div className="flex-1 flex flex-col overflow-hidden">
          <Header paginaActual={activePage} />
          <main className="flex-1 px-8 pb-8 overflow-y-auto">
            <Page />
          </main>
        </div>
      </div>
    </FilterProvider>
  );
}