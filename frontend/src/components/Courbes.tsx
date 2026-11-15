/**
 * Graphiques Recharts (cahier des charges, section 11) : un seul axe vertical, traits fins, grille discrète,
 * infobulle au survol. Le texte reste dans les couleurs d'encre ; la couleur ne porte que l'identité.
 */
import { type ReactNode, useMemo } from "react";
import { useTranslation } from "react-i18next";
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipProps,
} from "recharts";
import { date, fr } from "./format";

/** Vue en tableau repliée sous un graphique : les mêmes chiffres, lisibles sans la couleur ni la souris. */
function Chiffres({ entetes, lignes }: { entetes: string[]; lignes: ReactNode[][] }) {
  const { t } = useTranslation();
  return (
    <details style={{ marginTop: 8 }}>
      <summary className="muted" style={{ cursor: "pointer", fontSize: 13 }}>
        {t("commun.voir_chiffres")}
      </summary>
      <div className="table-wrap" style={{ marginTop: 8 }}>
        <table className="t">
          <thead>
            <tr>
              {entetes.map((h) => (
                <th key={h} scope="col">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {lignes.map((l, i) => (
              <tr key={i}>
                {l.map((c, j) => (
                  <td key={j}>{c}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

const AXE = { fontSize: 12, fill: "var(--ink-3)", fontFamily: "var(--font)" };

function Bulle({ lignes }: { lignes: string[] }) {
  return (
    <div
      style={{
        background: "var(--panel)",
        border: "1px solid var(--line)",
        borderRadius: 8,
        padding: "8px 10px",
        fontSize: 13,
        boxShadow: "0 4px 14px rgba(11,31,58,.12)",
      }}
    >
      {lignes.map((l, i) => (
        <div key={i} style={{ color: i === 0 ? "var(--ink)" : "var(--ink-2)", fontWeight: i === 0 ? 600 : 400 }}>
          {l}
        </div>
      ))}
    </div>
  );
}

/** Habitants sous la pleine mer de 2020 à 2100 : médiane (ligne) et fourchette basse-haute (bande). */
export function Trajectoire({
  points,
  annee,
  libelle,
  unite,
}: {
  points: { annee: number; basse: number; mediane: number; haute: number }[];
  annee: number;
  libelle: string;
  unite: string;
}) {
  const data = points.map((p) => ({ ...p, fourchette: [p.basse, p.haute] as [number, number] }));
  return (
    <figure aria-label={libelle} style={{ margin: 0 }}>
      <div style={{ height: 260 }}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 12, right: 16, bottom: 4, left: 4 }}>
            <CartesianGrid vertical={false} stroke="var(--line)" />
            <XAxis dataKey="annee" tick={AXE} tickLine={false} axisLine={{ stroke: "var(--line)" }} />
            <YAxis tick={AXE} tickLine={false} axisLine={false} width={56} tickFormatter={(v: number) => fr(v, 0)} />
            <Tooltip
              cursor={{ stroke: "var(--ink-3)", strokeDasharray: "3 3" }}
              content={({ active, payload }: TooltipProps<number, string>) => {
                const p = active ? (payload?.[0]?.payload as (typeof data)[number] | undefined) : undefined;
                return p ? (
                  <Bulle lignes={[String(p.annee), `${fr(p.mediane, 0)} ${unite}`, `${fr(p.basse, 0)} – ${fr(p.haute, 0)}`]} />
                ) : null;
              }}
            />
            <Area dataKey="fourchette" stroke="none" fill="var(--accent)" fillOpacity={0.14} isAnimationActive={false} />
            <ReferenceLine x={annee} stroke="var(--ink-3)" strokeDasharray="3 3" />
            <Line
              dataKey="mediane"
              stroke="var(--accent)"
              strokeWidth={2}
              dot={{ r: 4, fill: "var(--accent)", stroke: "var(--panel)", strokeWidth: 2 }}
              activeDot={{ r: 5 }}
              isAnimationActive={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <Chiffres
        entetes={["", "basse", "médiane", "haute"]}
        lignes={points.map((p) => [String(p.annee), fr(p.basse, 0), fr(p.mediane, 0), fr(p.haute, 0)])}
      />
    </figure>
  );
}

type Jour = { jour: string; pluie_max_mm: string; episode: boolean };
type Semaine = { t: number; max: number; ep: number | null; jour: string | null };

/** F-10 : pluie sur 2 jours, maximum de chaque semaine (2015-2026), jours d'inondation documentés et seuil d'alerte. */
export function PluieEtEpisodes({
  jours,
  seuil,
  libelle,
  texteSeuil,
  texteEpisode,
  texteSemaine,
}: {
  jours: Jour[];
  seuil: number;
  libelle: string;
  texteSeuil: string;
  texteEpisode: string;
  texteSemaine: string;
}) {
  // Une seule série par semaine (l'infobulle lit toujours la semaine survolée) :
  // pluie cumulée sur 2 jours, case la plus arrosée (la grandeur du seuil d'alerte), et jour d'inondation éventuel.
  const { semaines, annees } = useMemo(() => {
    const tri = [...jours].sort((a, b) => a.jour.localeCompare(b.jour));
    const parSemaine = new Map<number, Semaine>();
    tri.forEach((j, i) => {
      const t = Date.parse(j.jour);
      const v = (Number(j.pluie_max_mm) || 0) + (i > 0 ? Number(tri[i - 1]?.pluie_max_mm) || 0 : 0);
      const k = Math.floor(t / (7 * 864e5));
      const s = parSemaine.get(k) ?? { t, max: 0, ep: null, jour: null };
      s.max = Math.max(s.max, v);
      if (j.episode) {
        s.ep = v;
        s.jour = j.jour;
      }
      parSemaine.set(k, s);
    });
    const semaines = [...parSemaine.values()].sort((a, b) => a.t - b.t);
    const debut = new Date(semaines[0]?.t ?? 0).getUTCFullYear() + 1;
    const fin = new Date(semaines.at(-1)?.t ?? 0).getUTCFullYear();
    const annees = Array.from({ length: Math.max(0, fin - debut + 1) }, (_, i) => Date.UTC(debut + i, 0, 1));
    return { semaines, annees };
  }, [jours]);

  return (
    <figure aria-label={libelle} style={{ margin: 0 }}>
      <div style={{ height: 300 }}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={semaines} margin={{ top: 16, right: 16, bottom: 4, left: 4 }}>
            <CartesianGrid vertical={false} stroke="var(--line)" />
            <XAxis
              dataKey="t"
              type="number"
              scale="time"
              domain={["dataMin", "dataMax"]}
              ticks={annees}
              tick={AXE}
              tickLine={false}
              axisLine={{ stroke: "var(--line)" }}
              tickFormatter={(t: number) => String(new Date(t).getUTCFullYear())}
            />
            <YAxis tick={AXE} tickLine={false} axisLine={false} width={40} />
            <Tooltip
              cursor={{ stroke: "var(--ink-3)", strokeDasharray: "3 3" }}
              content={({ active, payload }: TooltipProps<number, string>) => {
                const p = active ? (payload?.[0]?.payload as Semaine | undefined) : undefined;
                if (!p) return null;
                const lignes = [`${texteSemaine} ${date(new Date(p.t).toISOString())}`, `${fr(p.max, 0)} mm`];
                if (p.jour !== null && p.ep !== null) lignes.push(`${texteEpisode} : ${date(p.jour)} (${fr(p.ep, 0)} mm)`);
                return <Bulle lignes={lignes} />;
              }}
            />
            <ReferenceLine y={seuil} stroke="var(--risk-high)" strokeDasharray="5 4" />
            <Area
              dataKey="max"
              type="stepAfter"
              stroke="var(--seq-4)"
              strokeWidth={1}
              fill="var(--seq-2)"
              fillOpacity={0.5}
              isAnimationActive={false}
            />
            <Line
              dataKey="ep"
              stroke="none"
              dot={{ r: 5, fill: "var(--risk-high)", stroke: "var(--panel)", strokeWidth: 2 }}
              activeDot={{ r: 6, fill: "var(--risk-high)" }}
              connectNulls={false}
              isAnimationActive={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <figcaption className="legend" style={{ marginTop: 8, fontSize: 13, color: "var(--ink-2)" }}>
        <span>
          <i
            aria-hidden="true"
            style={{ display: "inline-block", width: 18, borderTop: "2px dashed var(--risk-high)", verticalAlign: "middle" }}
          />{" "}
          {texteSeuil}
        </span>
        <span>
          <i
            aria-hidden="true"
            style={{
              display: "inline-block",
              width: 9,
              height: 9,
              borderRadius: 9,
              background: "var(--risk-high)",
              verticalAlign: "middle",
            }}
          />{" "}
          {texteEpisode}
        </span>
        <span>mm</span>
      </figcaption>
      <Chiffres
        entetes={[texteEpisode, "mm (2 j)"]}
        lignes={semaines.filter((x) => x.jour !== null).map((x) => [date(x.jour), fr(x.ep ?? 0, 0)])}
      />
    </figure>
  );
}

type Echeance = { horizon: string; valeur: number; habituel: number | null };

/** Graduations régulières (pas de 1, 2, 2,5 ou 5 × 10^n) couvrant [0, haut]. */
function graduations(haut: number): { max: number; ticks: number[] } {
  const brut = Math.max(haut, 1e-6) / 4;
  const p = 10 ** Math.floor(Math.log10(brut));
  const pas = ([1, 2, 2.5, 5, 10].find((m) => m * p >= brut) ?? 10) * p;
  const max = Math.ceil(haut / pas) * pas;
  return { max, ticks: Array.from({ length: Math.round(max / pas) + 1 }, (_, i) => +(i * pas).toFixed(6)) };
}

/**
 * Pluie et marée prévues aux trois échéances, chacune face à une journée habituelle.
 * Idée reprise du frontend de Georgettekom (GraphiquePluieMaree) ; deux petits graphiques côte à côte,
 * car les deux grandeurs n'ont pas la même unité (jamais de double axe).
 */
export function PluieMaree({ pluie, maree, titres }: { pluie: Echeance[]; maree: Echeance[]; titres: [string, string, string] }) {
  const mini = (data: Echeance[], titre: string, couleur: string, dec: number, unite: string) => {
    const habituel = data.find((d) => d.habituel !== null)?.habituel ?? null;
    const echelle = graduations(Math.max(...data.map((d) => d.valeur), habituel ?? 0) * 1.1);
    return (
      <figure aria-label={titre} style={{ margin: 0, flex: "1 1 220px", minWidth: 0 }}>
        <figcaption className="kpi-label" style={{ marginBottom: 6 }}>
          {titre}
        </figcaption>
        <div style={{ height: 170 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 18, right: 8, bottom: 0, left: 0 }}>
              <CartesianGrid vertical={false} stroke="var(--line)" />
              <XAxis dataKey="horizon" tick={AXE} tickLine={false} axisLine={{ stroke: "var(--line)" }} />
              <YAxis
                tick={AXE}
                tickLine={false}
                axisLine={false}
                width={36}
                domain={[0, echelle.max]}
                ticks={echelle.ticks}
                tickFormatter={(v: number) => fr(v, dec)}
              />
              <Tooltip
                cursor={{ fill: "var(--panel-2)" }}
                content={({ active, payload }: TooltipProps<number, string>) => {
                  const p = active ? (payload?.[0]?.payload as Echeance | undefined) : undefined;
                  return p ? (
                    <Bulle
                      lignes={[
                        p.horizon,
                        `${fr(p.valeur, dec)} ${unite}`,
                        p.habituel === null ? "" : `${fr(p.habituel, dec)} ${unite} d'habitude`,
                      ]}
                    />
                  ) : null;
                }}
              />
              {habituel !== null && <ReferenceLine y={habituel} stroke="var(--ink-3)" strokeDasharray="4 4" />}
              <Bar
                dataKey="valeur"
                fill={couleur}
                radius={[4, 4, 0, 0]}
                maxBarSize={44}
                isAnimationActive={false}
                label={{ position: "top", fill: "var(--ink-2)", fontSize: 12, formatter: (v: number) => fr(v, dec) }}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </figure>
    );
  };
  return (
    <div>
      <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
        {mini(pluie, titres[0], "var(--water)", 0, "mm")}
        {mini(maree, titres[1], "var(--seq-4)", 2, "m")}
      </div>
      <p className="muted" style={{ fontSize: 12.5, margin: "6px 0 0" }}>
        {titres[2]}
      </p>
    </div>
  );
}
