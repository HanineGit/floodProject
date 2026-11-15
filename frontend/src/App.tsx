import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import Accueil from './pages/Accueil'
import Quartiers from './pages/Quartiers'
import Prevision from './pages/Prevision'
import ObservationRadar from './pages/ObservationRadar'
import Methode from './pages/Methode'
import Projection2050 from './pages/Projection2050'
import Admin from './pages/Admin'
import AdminPipeline from './pages/AdminPipeline'
import AdminModeles from './pages/AdminModeles'
import AdminConnexion from './pages/AdminConnexion'
import AdminReferences from './pages/AdminReferences'
import AdminEpisodes from './pages/AdminEpisodes'


// ... dans le <Routes> :

export default function App() {
  return (
    
      <Routes>
        <Route path="/admin/connexion" element={<AdminConnexion />} />
        <Route element={<Layout />}>
          <Route path="/" element={<Accueil />} />
          <Route path="/quartiers" element={<Quartiers />} />
          <Route path="/prevision" element={<Prevision />} />
          <Route path="/projection" element={<Projection2050 />} />
          <Route path="/radar" element={<ObservationRadar />} />
          <Route path="/methode" element={<Methode />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="/admin/pipeline" element={<AdminPipeline />} />
          <Route path="/admin/modeles" element={<AdminModeles />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="/admin/episodes" element={<AdminEpisodes />} />
          <Route path="/admin" element={<Admin />} />
<Route path="/admin/references" element={<AdminReferences />} />
<Route path="/admin/episodes" element={<AdminEpisodes />} />
<Route path="/admin/pipeline" element={<AdminPipeline />} />
<Route path="/admin/modeles" element={<AdminModeles />} />
<Route path="/admin" element={<Admin />} />
<Route path="/admin/references" element={<AdminReferences />} />
<Route path="/admin/episodes" element={<AdminEpisodes />} />
<Route path="/admin/pipeline" element={<AdminPipeline />} />
<Route path="/admin/modeles" element={<AdminModeles />} />
<Route path="/admin/pipeline" element={<AdminPipeline />} />
<Route path="/admin/modeles" element={<AdminModeles />} />

        </Route>
      </Routes>
   
  )
}