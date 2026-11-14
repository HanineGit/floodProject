import { useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useZone } from '../context/ZoneContext'
import { useHealth } from '../hooks/useApi'
import Icone, { type NomIcone } from './Icone'

type Lien = { to: string; label: string; icone: NomIcone }
type Section = { titre: string; zone?: 'DLA' | 'EXN'; liens: Lien[] }

const SECTIONS: Section[] = [
  { titre: 'Vue générale', liens: [{ to: '/', label: 'Accueil', icone: 'accueil' }] },
  {
    titre: 'Douala',
    zone: 'DLA',
    liens: [
      { to: '/quartiers', label: 'Quartiers', icone: 'carte' },
      { to: '/prevision', label: 'Prévision 72 h', icone: 'tendance' },
      { to: '/projection-2050', label: 'Projection 2050', icone: 'projection' },
    ],
  },
  {
    titre: 'Extrême-Nord',
    zone: 'EXN',
    liens: [{ to: '/observation-radar', label: 'Observation radar', icone: 'horloge' }],
  },
  {
    titre: 'Référence',
    liens: [{ to: '/methode', label: 'Méthode et données', icone: 'document' }],
  },
]

const FIL_ARIANE: Record<string, string> = {
  '/': 'Accueil',
  '/quartiers': 'Quartiers',
  '/prevision': 'Prévision 72 h',
  '/projection-2050': 'Projection 2050',
  '/observation-radar': 'Observation radar',
  '/methode': 'Méthode et données',
}

export default function Layout() {
  const [ouvert, setOuvert] = useState(false)
  const { pathname } = useLocation()
  const { zone, zones, setZoneCode } = useZone()
  const sante = useHealth()
  const enLigne = sante.isSuccess

  return (
    <div className="flex min-h-screen bg-brand-bg font-sans text-brand-ink">
      {ouvert && (
        <button
          type="button"
          aria-label="Fermer le menu"
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
          onClick={() => setOuvert(false)}
        />
      )}

      {/* ───── Barre latérale ───── */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[232px] flex-shrink-0 transform select-none flex-col justify-between overflow-y-auto border-r border-[#0d2a4e] bg-brand-navy transition-transform lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          ouvert ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          <div className="border-b border-[#122b49] px-5 pb-6 pt-5">
            <NavLink to="/" className="group flex items-start gap-2.5" onClick={() => setOuvert(false)}>
              <div className="mt-0.5 flex h-7 w-7 items-center justify-center rounded bg-brand-blue text-white shadow-sm group-hover:bg-blue-500">
                <svg className="h-4 w-4 fill-none stroke-white" strokeWidth="2.2" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M2 12c3-4 6-4 9 0s6 4 9 0" />
                  <path d="M2 17c3-4 6-4 9 0s6 4 9 0" opacity="0.6" />
                </svg>
              </div>
              <div>
                <div className="font-barlow text-lg font-bold leading-tight tracking-wide text-white">
                  floodProject
                </div>
                <div className="text-[11px] font-medium text-slate-300">Douala · Extrême-Nord</div>
              </div>
            </NavLink>
          </div>

          <nav className="space-y-6 py-4 text-[13px]" aria-label="Navigation principale">
            {SECTIONS.map((s) => (
              <div key={s.titre}>
                <div className="px-5 pb-2 font-barlow text-[11px] font-semibold tracking-wider text-slate-300">
                  {s.titre}
                </div>
                <ul className="space-y-0.5">
                  {s.liens.map((l) => (
                    <li key={l.to}>
                      <NavLink
                        to={l.to}
                        end={l.to === '/'}
                        onClick={() => {
                          if (s.zone) setZoneCode(s.zone)
                          setOuvert(false)
                        }}
                        className={({ isActive }) =>
                          `relative flex items-center gap-3 px-5 py-2 transition-colors ${
                            isActive
                              ? 'bg-white/10 font-medium text-white'
                              : 'text-slate-300 hover:bg-white/5 hover:text-white'
                          }`
                        }
                      >
                        {({ isActive }) => (
                          <>
                            {isActive && (
                              <span className="absolute inset-y-0 left-0 w-1 rounded-r bg-brand-activeBar" />
                            )}
                            <Icone
                              nom={l.icone}
                              className={`h-4 w-4 ${isActive ? 'text-brand-activeBar' : 'text-slate-400'}`}
                            />
                            <span>{l.label}</span>
                          </>
                        )}
                      </NavLink>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        <div className="border-t border-[#122b49] p-4 text-[11px] leading-relaxed text-slate-300">
          <p className="font-medium text-white">NASA Space Apps Challenge 2026</p>
          <p>Défi « Dancing with the SARs »</p>
        </div>
      </aside>

      {/* ───── Contenu ───── */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-[52px] items-center justify-between gap-3 border-b border-brand-line bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="rounded p-1 text-brand-ink2 hover:bg-slate-100 lg:hidden"
              aria-label="Ouvrir le menu"
              onClick={() => setOuvert(true)}
            >
              <Icone nom="menu" className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-xs font-medium text-brand-ink3">
              <span className="hidden sm:inline">floodProject</span>
              <span className="hidden text-slate-300 sm:inline">/</span>
              <span className="font-semibold text-brand-ink">{FIL_ARIANE[pathname] ?? '—'}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-4">
            <div
              role="status"
              className="hidden items-center gap-1.5 rounded border border-brand-line bg-slate-50 px-2.5 py-1 font-mono text-[11px] text-brand-ink2 sm:flex"
            >
              <span
                className={`h-2 w-2 rounded-full ${enLigne ? 'bg-emerald-500' : 'bg-red-500'}`}
                aria-hidden="true"
              />
              <span className="font-medium">API · {enLigne ? 'en ligne' : 'hors ligne'}</span>
            </div>

            <label className="sr-only" htmlFor="selecteur-zone">
              Zone d’étude
            </label>
            <select
              id="selecteur-zone"
              value={zone?.code ?? ''}
              onChange={(e) => setZoneCode(e.target.value)}
              disabled={zones.length === 0}
              className="cursor-pointer rounded border border-brand-line bg-white py-1.5 pl-3 pr-8 text-xs font-medium text-brand-ink shadow-sm hover:border-brand-line2 focus:border-brand-blue"
            >
              {zones.map((z) => (
                <option key={z.code} value={z.code}>
                  {z.nom}
                </option>
              ))}
            </select>

            <div className="inline-flex rounded border border-brand-line bg-slate-100 p-px text-xs">
              <button type="button" aria-pressed="true" className="rounded-sm bg-brand-blue px-2.5 py-1 font-semibold text-white">
                FR
              </button>
              <button
                type="button"
                disabled
                title="Version anglaise : bientôt disponible"
                className="px-2.5 py-1 text-brand-ink3"
              >
                EN
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1520px] flex-1">
          <Outlet />
        </main>

        <footer className="border-t border-brand-line bg-white px-4 py-4 text-[11px] leading-relaxed text-brand-ink3 sm:px-6">
          <div className="mx-auto max-w-[1520px]">
            Fond de carte © OpenFreeMap, © OpenMapTiles, données © OpenStreetMap contributors (ODbL).
            Données : NASA (GPM IMERG, OPERA, NISAR, Sea Level Projection Tool), Copernicus (Sentinel-1,
            DEM GLO-30), ASF, WorldPop, ESA WorldCover, Open-Meteo (CC BY 4.0). Données d’exemple
            fictives tant que les données réelles ne sont pas chargées.
          </div>
        </footer>
      </div>
    </div>
  )
}
