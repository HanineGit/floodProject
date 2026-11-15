import { lazy, Suspense } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Chargement } from "./components/Commun";
import { Structure } from "./components/Structure";

// Une page par écran de la section 3.9 du cahier des charges, chargée à la demande.
const Accueil = lazy(() => import("./pages/Accueil"));
const Episodes = lazy(() => import("./pages/Episodes"));
const Quartiers = lazy(() => import("./pages/Quartiers"));
const Prevision = lazy(() => import("./pages/Prevision"));
const Douala2050 = lazy(() => import("./pages/Douala2050"));
const Methodologie = lazy(() => import("./pages/Methodologie"));
const Administration = lazy(() => import("./pages/Administration"));

export function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<Chargement />}>
        <Routes>
          <Route element={<Structure />}>
            <Route index element={<Accueil />} />
            <Route path="episodes" element={<Episodes />} />
            <Route path="quartiers" element={<Quartiers />} />
            <Route path="prevision" element={<Prevision />} />
            <Route path="douala-2050" element={<Douala2050 />} />
            <Route path="methodologie" element={<Methodologie />} />
            <Route path="administration" element={<Administration />} />
            <Route path="*" element={<Accueil />} />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
