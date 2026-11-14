import { Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import Accueil from './pages/Accueil'
import Methode from './pages/Methode'
import ObservationRadar from './pages/ObservationRadar'
import Prevision from './pages/Prevision'
import Projection2050 from './pages/Projection2050'
import Quartiers from './pages/Quartiers'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Accueil />} />
        <Route path="/quartiers" element={<Quartiers />} />
        <Route path="/prevision" element={<Prevision />} />
        <Route path="/projection-2050" element={<Projection2050 />} />
        <Route path="/observation-radar" element={<ObservationRadar />} />
        <Route path="/methode" element={<Methode />} />
      </Route>
    </Routes>
  )
}
