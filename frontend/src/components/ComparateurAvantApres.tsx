/**
 * Comparateur avant / après (exigence F-03) : deux cartes superposées et synchronisées ; la carte « pendant la
 * crue » est découpée par le séparateur. Seule la carte du dessous reçoit les gestes, la seconde suit.
 */
import type { Map as MlMap } from "maplibre-gl";
import { useCallback, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Carte, type CoucheCarte, type ImageCarte } from "./Carte";
import { date } from "./format";

export function ComparateurAvantApres({
  avant,
  apres,
  couches,
  hauteur = 600,
}: {
  avant: ImageCarte & { date: string | null };
  apres: ImageCarte & { date: string | null };
  couches: CoucheCarte[];
  hauteur?: number;
}) {
  const { t } = useTranslation();
  const [pos, setPos] = useState(50);
  const bas = useRef<MlMap | null>(null);
  const haut = useRef<MlMap | null>(null);

  const lier = useCallback(() => {
    const a = bas.current,
      b = haut.current;
    if (!a || !b) return;
    const suivre = () => b.jumpTo({ center: a.getCenter(), zoom: a.getZoom() });
    a.on("move", suivre);
    a.once("idle", suivre);
  }, []);

  const imagesAvant = useMemo(() => [avant], [avant]);
  const imagesApres = useMemo(() => [apres], [apres]);
  const vide = useMemo<CoucheCarte[]>(() => [], []);
  // L'eau détectée appartient à l'image « pendant la crue » : elle n'est dessinée que de ce côté du séparateur.
  // Sans nom, la couche ne figure pas dans un panneau Calques, inutilisable sur la carte du dessus.
  const coucheCrue = useMemo<CoucheCarte[]>(() => couches.map((c) => ({ ...c, nom: undefined })), [couches]);
  const emprise = avant.emprise;

  return (
    <div>
      <div className="swipe" style={{ height: hauteur, background: "#0E1218" }}>
        <div className="couche">
          <Carte
            couches={vide}
            images={imagesAvant}
            emprise={emprise}
            hauteur={hauteur}
            libelle={`${t("episodes.sans_crue")} ${date(avant.date)}`}
            onCarte={(m) => {
              bas.current = m;
              lier();
            }}
          />
        </div>
        <div className="couche" style={{ clipPath: `inset(0 0 0 ${pos}%)`, pointerEvents: "none" }} aria-hidden="true">
          <Carte
            couches={coucheCrue}
            images={imagesApres}
            emprise={emprise}
            hauteur={hauteur}
            libelle={`${t("episodes.crue")} ${date(apres.date)}`}
            onCarte={(m) => {
              haut.current = m;
              m.getContainer().querySelector(".maplibregl-control-container")?.remove();
              lier();
            }}
          />
        </div>
        <div className="ligne" style={{ left: `${pos}%` }} aria-hidden="true" />
        <span className="etiquette" style={{ left: 56, background: "rgba(255,255,255,0.94)", color: "#0F1E2E" }}>
          {t("episodes.sans_crue")} · {date(avant.date)}
        </span>
        <span className="etiquette" style={{ right: 12, background: "#0F1E2E", color: "#FFFFFF" }}>
          {t("episodes.crue")} · {date(apres.date)}
        </span>
      </div>
      <label className="field" style={{ marginTop: 14 }}>
        {t("episodes.separateur")} <span className="mono">{pos} %</span>
        <input
          type="range"
          min={0}
          max={100}
          value={pos}
          onChange={(e) => setPos(Number(e.target.value))}
          style={{ width: "100%", accentColor: "var(--accent)" }}
        />
      </label>
    </div>
  );
}
