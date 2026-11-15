import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import "../i18n";
import type { Map as MlMap } from "maplibre-gl";
import { beforeEach, describe, expect, it } from "vitest";
import { appels } from "../test/maplibre";
import { Carte } from "./Carte";

const collection = {
  type: "FeatureCollection" as const,
  features: [
    {
      type: "Feature" as const,
      properties: { nom: "<b>Akwa</b>", niveau: "eleve" },
      geometry: {
        type: "Polygon" as const,
        coordinates: [
          [
            [9.7, 4.05],
            [9.71, 4.05],
            [9.71, 4.06],
            [9.7, 4.05],
          ],
        ],
      },
    },
  ],
};

describe("Carte", () => {
  beforeEach(() => {
    appels.layers.length = 0;
    appels.sources.length = 0;
    appels.textes.length = 0;
    for (const k of Object.keys(appels.visibilite)) delete appels.visibilite[k];
  });

  it("expose une région nommée pour les lecteurs d'écran", () => {
    render(<Carte couches={[]} libelle="Carte des scores" />);
    expect(screen.getByRole("region", { name: "Carte des scores" })).toBeInTheDocument();
  });

  it("remplit les niveaux par motif et non par la seule couleur", async () => {
    render(<Carte couches={[{ id: "risque", data: collection, motifNiveau: true }]} libelle="x" />);
    await waitFor(() => expect(appels.layers.length).toBeGreaterThan(0));
    const remplissage = appels.layers.find((l) => l.id === "risque") as { paint: Record<string, unknown> };
    expect(remplissage.paint["fill-pattern"]).toBeDefined();
    expect(remplissage.paint["fill-color"]).toBeUndefined();
  });

  it("construit l'infobulle en texte, jamais en HTML", async () => {
    let carte: MlMap | null = null;
    render(
      <Carte
        couches={[{ id: "q", data: collection, infobulle: (p) => String(p.nom) }]}
        libelle="x"
        onCarte={(m) => {
          carte = m;
        }}
      />,
    );
    await waitFor(() => expect(appels.layers.length).toBeGreaterThan(0));
    (carte as unknown as { survoler: (c: string, p: Record<string, unknown>) => void }).survoler("q", { nom: "<b>Akwa</b>" });
    expect(appels.textes).toContain("<b>Akwa</b>");
  });

  it("masque une couche depuis le panneau des calques (F-02)", async () => {
    render(<Carte couches={[{ id: "risque", nom: "Niveau par quartier", data: collection }]} libelle="x" />);
    await waitFor(() => expect(appels.layers.length).toBeGreaterThan(0));
    fireEvent.click(screen.getByRole("checkbox", { name: /Niveau par quartier/ }));
    await waitFor(() => expect(appels.visibilite["risque"]).toBe("none"));
    expect(appels.visibilite["risque-contour"]).toBe("none");
  });
});
