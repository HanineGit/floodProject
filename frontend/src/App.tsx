import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Layout } from './components/layout/Layout';
import { Accueil } from './pages/Accueil';
import { Quartiers } from './pages/Quartiers';
import { Prevision } from './pages/Prevision';
import { ObservationRadar } from './pages/ObservationRadar';
import { Projection2050 } from './pages/Projection2050';
import { Methodologie } from './pages/Methodologie';
import { SystemeDesign } from './pages/SystemeDesign';
import { Admin } from './pages/Admin';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Accueil />} />
          <Route path="/quartiers" element={<Quartiers />} />
          <Route path="/prevision" element={<Prevision />} />
          <Route path="/radar" element={<ObservationRadar />} />
          <Route path="/projection" element={<Projection2050 />} />
          <Route path="/methodologie" element={<Methodologie />} />
          <Route path="/design" element={<SystemeDesign />} />
          <Route path="/admin" element={<Admin />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
