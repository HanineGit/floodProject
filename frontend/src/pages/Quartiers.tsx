import { useMemo, useState } from 'react'
import CarteMapLibre from '../components/CarteMapLibre'
import Etat from '../components/Etat'
import FicheQuartier from '../components/FicheQuartier'
import Icone from '../components/Icone'
import { useZone } from '../context/ZoneContext'
import { usePrevisions, useQuartiers } from '../hooks/useApi'
import { nombre } from '../lib/format'
import type { QuartierProps } from '../services/api'

type Cle = 'rang' | 'nom' | 'arrondissement' | 'score' | 'population'
const PAR_PAGE = 15

export default function Quartiers() {
  const { zone } = useZone()
  const q = useQuartiers()
  const prev = usePrevisions(24)
  const [recherche, setRecherche] = useState('')
  const [arr, setArr] = useState('Tous')
  const [choisi, setChoisi] = useState<number | null>(null)
  const [tri, setTri] = useState<{ cle: Cle; sens: 1 | -1 }>({ cle: 'rang', sens: 1 })
  const [page, setPage] = useState(1)

  // Classement par score décroissant : le rang est fixé sur la liste complète
  const classes = useMemo(() => {
    const feats = q.data?.features ?? []
    return [...feats]
      .sort((a, b) => (b.properties.score_vulnerabilite ?? -1) - (a.properties.score_vulnerabilite ?? -1))
      .map((f, i) => ({ ...f.properties, rang: i + 1 }))
  }, [q.data])

  const arrondissements = useMemo(
    () => Array.from(new Set(classes.map((c) => c.arrondissement))).sort(),
    [classes],
  )

  const filtres = useMemo(() => {
    const t = recherche.trim().toLowerCase()
    const liste = classes.filter(
      (c) => (arr === 'Tous' || c.arrondissement === arr) && (t === '' || c.nom.toLowerCase().includes(t)),
    )
    const val = (c: QuartierProps & { rang: number }) =>
      tri.cle === 'score'
        ? (c.score_vulnerabilite ?? -1)
        : tri.cle === 'population'
          ? (c.population ?? -1)
          : tri.cle === 'rang'
            ? c.rang
            : tri.cle === 'nom'
              ? c.nom
              : c.arrondissement
    return [...liste].sort((a, b) => {
      const va = val(a)
      const vb = val(b)
      return (typeof va === 'string' ? va.localeCompare(vb as string, 'fr') : (va as number) - (vb as number)) * tri.sens
    })
  }, [classes, recherche, arr, tri])

  const geoFiltre = useMemo(() => {
    if (!q.data) return undefined
    const ids = new Set(filtres.map((f) => f.id))
    return { ...q.data, features: q.data.features.filter((f) => ids.has(f.properties.id)) }
  }, [q.data, filtres])

  const idEffectif = choisi ?? classes[0]?.id ?? null
  const rangChoisi = classes.find((c) => c.id === idEffectif)?.rang
  const nbPages = Math.max(1, Math.ceil(filtres.length / PAR_PAGE))
  const pageCourante = Math.min(page, nbPages)
  const visibles = filtres.slice((pageCourante - 1) * PAR_PAGE, pageCourante * PAR_PAGE)

  function trier(cle: Cle) {
    setTri((t) => (t.cle === cle ? { cle, sens: t.sens === 1 ? -1 : 1 } : { cle, sens: cle === 'score' || cle === 'population' ? -1 : 1 }))
    setPage(1)
  }

  function exporterCsv() {
    const lignes = [
      'rang,quartier,arrondissement,score_vulnerabilite,population',
      ...filtres.map((c) =>
        [c.rang, `"${c.nom.replace(/"/g, '""')}"`, `"${c.arrondissement}"`, c.score_vulnerabilite ?? '', c.population ?? ''].join(','),
      ),
      '# Source : floodProject, contours OpenStreetMap (ODbL), population WorldPop (CC BY 4.0)',
    ]
    const url = URL.createObjectURL(new Blob([lignes.join('\n')], { type: 'text/csv;charset=utf-8' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `quartiers_${zone?.code ?? 'zone'}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const entete = (cle: Cle, label: string, droite = false) => (
    <th
      scope="col"
      aria-sort={tri.cle === cle ? (tri.sens === 1 ? 'ascending' : 'descending') : 'none'}
      className={`px-3 py-2.5 ${droite ? 'text-right' : ''}`}
    >
      <button type="button" onClick={() => trier(cle)} className="font-semibold hover:text-brand-ink">
        {label} {tri.cle === cle ? (tri.sens === 1 ? '↑' : '↓') : ''}
      </button>
    </th>
  )

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <section className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <span className="text-[11px] font-bold text-brand-blue">
            {zone?.nom ?? 'Zone'} · Exposition aux inondations
          </span>
          <h1 className="mt-0.5 font-barlow text-2xl font-bold tracking-tight text-brand-ink">Quartiers</h1>
          <p className="mt-1 max-w-3xl text-xs leading-relaxed text-brand-ink3">
            Le score (0 à 100) combine la fréquence d’inondation observée, la hauteur au-dessus du réseau
            hydrographique, la population, la perte de mangrove et la part de surface bâtie.
          </p>
        </div>
        <div className="flex items-end gap-3">
          <div>
            <label htmlFor="recherche" className="mb-1 block text-[11px] font-semibold text-slate-500">
              Rechercher un quartier
            </label>
            <input
              id="recherche"
              type="search"
              value={recherche}
              onChange={(e) => {
                setRecherche(e.target.value)
                setPage(1)
              }}
              placeholder="Nom du quartier"
              className="w-56 rounded border border-slate-300 bg-white px-3 py-1.5 text-xs placeholder-slate-400"
            />
          </div>
          <div>
            <label htmlFor="arr" className="mb-1 block text-[11px] font-semibold text-slate-500">
              Arrondissement
            </label>
            <select
              id="arr"
              value={arr}
              onChange={(e) => {
                setArr(e.target.value)
                setPage(1)
              }}
              className="w-44 rounded border border-slate-300 bg-white px-3 py-1.5 pr-8 text-xs text-slate-700"
            >
              <option value="Tous">Tous</option>
              {arrondissements.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      <Etat query={q} vide={(d) => d.features.length === 0}>
        {() => (
          <>
            <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              <div className="flex flex-col rounded-md border border-brand-line bg-white p-4 shadow-sm lg:col-span-7">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h2 className="text-xs font-bold tracking-wider text-brand-ink">Carte des scores</h2>
                  <span className="text-[11px] text-slate-500">Cliquer sur un quartier pour afficher sa fiche</span>
                </div>
                <div className="relative mt-3 h-[400px] overflow-hidden rounded border border-slate-200">
                  {zone && (
                    <CarteMapLibre
                      emprise={zone.emprise}
                      quartiers={geoFiltre}
                      selectedId={idEffectif}
                      onSelect={setChoisi}
                    />
                  )}
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px]">0</span>
                    <div
                      className="h-2.5 w-32 rounded-sm border border-slate-300 bg-gradient-to-r from-score-c1 via-score-c3 to-score-c5"
                      aria-hidden="true"
                    />
                    <span className="font-mono text-[10px]">100</span>
                    <span className="ml-1 text-[10px] text-slate-600">Classes de 20 points</span>
                  </div>
                  <span className="text-[11px] text-slate-500">
                    Contours approchés (Voronoï) à partir d’OpenStreetMap
                  </span>
                </div>
              </div>

              <div className="rounded-md border border-brand-line bg-white p-5 shadow-sm lg:col-span-5">
                <FicheQuartier id={idEffectif} rang={rangChoisi} total={classes.length} />
              </div>
            </section>

            <section className="rounded-md border border-brand-line bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <h2 className="font-barlow text-base font-bold tracking-tight text-brand-ink">
                  Classement des {classes.length} quartiers
                </h2>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-slate-500">{filtres.length} affichés</span>
                  <button
                    type="button"
                    onClick={exporterCsv}
                    className="flex items-center gap-1.5 rounded border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Icone nom="telecharger" className="h-3.5 w-3.5 text-slate-500" epaisseur={2} />
                    CSV
                  </button>
                </div>
              </div>

              <div className="custom-scrollbar mt-2 overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-[11px] text-slate-500">
                      {entete('rang', 'Rang')}
                      {entete('nom', 'Quartier')}
                      {entete('arrondissement', 'Arrondissement')}
                      {entete('score', 'Score')}
                      {entete('population', 'Population', true)}
                    </tr>
                  </thead>
                  <tbody className="font-mono-val divide-y divide-slate-100">
                    {visibles.map((c) => (
                      <tr
                        key={c.id}
                        onClick={() => setChoisi(c.id)}
                        className={`cursor-pointer hover:bg-slate-50 ${c.id === idEffectif ? 'bg-brand-softBlue' : ''}`}
                      >
                        <td className="px-3 py-2.5">{c.rang}</td>
                        <td className="px-3 py-2.5 font-sans font-semibold text-brand-ink">
                          <button type="button" onClick={() => setChoisi(c.id)} className="text-left hover:underline">
                            {c.nom}
                          </button>
                        </td>
                        <td className="px-3 py-2.5 font-sans text-slate-600">{c.arrondissement}</td>
                        <td className="w-48 px-3 py-2.5">
                          <div className="flex items-center gap-2">
                            <div className="h-2 w-24 overflow-hidden rounded-sm bg-slate-100">
                              <div
                                className="h-full bg-brand-blue"
                                style={{ width: `${Math.min(100, c.score_vulnerabilite ?? 0)}%` }}
                              />
                            </div>
                            <span>{nombre(c.score_vulnerabilite, 1)}</span>
                          </div>
                        </td>
                        <td className="px-3 py-2.5 text-right">{nombre(c.population)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="mt-4 flex flex-col items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs text-slate-500 sm:flex-row">
                <div>
                  {filtres.length === 0
                    ? '0 résultat'
                    : `${(pageCourante - 1) * PAR_PAGE + 1}–${Math.min(pageCourante * PAR_PAGE, filtres.length)} sur ${filtres.length}`}
                </div>
                <div className="flex items-center gap-1">
                  {Array.from({ length: nbPages }, (_, i) => i + 1).map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setPage(n)}
                      aria-current={n === pageCourante ? 'page' : undefined}
                      className={`flex h-7 w-7 items-center justify-center rounded font-medium ${
                        n === pageCourante ? 'bg-brand-navy text-white' : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>
            </section>

            <section className="rounded-md border border-brand-line bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h2 className="text-xs font-bold tracking-wider text-brand-ink">Modèle et limites</h2>
                {prev.data && (
                  <span className="rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                    Actif · {prev.data.modele.nom} {prev.data.modele.version}
                  </span>
                )}
              </div>
              <ul className="mt-4 space-y-2 text-xs text-slate-600">
                <li>Limites de quartier approchées (polygones de Voronoï à partir d’OpenStreetMap).</li>
                <li>
                  <strong className="text-brand-ink">Score élevé = exposition, pas certitude.</strong>
                </li>
                <li>Épisodes connus par la presse, les rapports OCHA et les observations radar.</li>
              </ul>
            </section>
          </>
        )}
      </Etat>

      <p className="border-t border-slate-200 pt-2 text-[11px] text-slate-500">
        Sources : OpenStreetMap (ODbL), WorldPop (CC BY 4.0), Copernicus DEM GLO-30, HAND GLO-30 (ASF),
        ESA WorldCover (CC BY 4.0), Global Mangrove Watch (CC BY 4.0), références d’impact.
      </p>
    </div>
  )
}
