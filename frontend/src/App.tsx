import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Accueil from './pages/Accueil';
import Quartiers from './pages/Quartiers';
import Prevision from './pages/Prevision';

const Placeholder = ({ title }: { title: string }) => <div className="p-12 text-xl text-slate-500">{title} — En construction</div>;

export default function App() {
  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<Accueil />} />
          <Route path="/quartiers" element={<Quartiers />} />
          <Route path="/prevision" element={<Prevision />} />
          <Route path="/projection" element={<Placeholder title="Projection 2050" />} />
          <Route path="/radar" element={<Placeholder title="Observation radar" />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}