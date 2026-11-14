import { Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import Accueil from './pages/Accueil'
import Quartiers from './pages/Quartiers'
import Prevision from './pages/Prevision'

const Bientot = ({ titre }: { titre: string }) => <h1>{titre} (bientôt)</h1>

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Accueil />} />
        <Route path="/episodes" element={<Bientot titre="Épisodes" />} />
        <Route path="/quartiers" element={<Quartiers />} />
        <Route path="/prevision" element={<Prevision />} />
        <Route path="/douala-2050" element={<Bientot titre="Douala 2050" />} />
        <Route path="/methodologie" element={<Bientot titre="Méthodologie" />} />
      </Route>
    </Routes>
  )
}