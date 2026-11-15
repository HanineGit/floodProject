import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import "../i18n";
import { api, type S } from "../services/api";
import { FicheQuartier, Recherche } from "./Quartiers";

function enveloppe(enfant: ReactNode) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return (
    <QueryClientProvider client={qc}>
      <MemoryRouter>{enfant}</MemoryRouter>
    </QueryClientProvider>
  );
}

const base = {
  id: 7,
  nom: "Manoka",
  arrondissement: { code: "DLA6", nom: "Douala VI" },
  population: 1200,
  hand_moyen_m: "1.4",
  taux_bati: "0.12",
  nb_episodes_inondes: 0,
  dernier_episode: null,
  prevision: null,
  indice_vulnerabilite: null,
} as unknown as S["FicheQuartier"];

describe("FicheQuartier", () => {
  afterEach(() => vi.restoreAllMocks());

  it("affiche « non évalué » quand le score est absent (Douala VI)", async () => {
    vi.spyOn(api, "quartier").mockResolvedValue(base);
    render(enveloppe(<FicheQuartier id={7} vul={undefined} />));
    expect(await screen.findByText("Manoka")).toBeInTheDocument();
    expect(screen.getByText("non évalué")).toBeInTheDocument();
  });

  it("affiche le score du quartier", async () => {
    vi.spyOn(api, "quartier").mockResolvedValue({
      ...base,
      nom: "Bonadouma",
      indice_vulnerabilite: { score: "91.6", composantes: {} },
    } as unknown as S["FicheQuartier"]);
    render(enveloppe(<FicheQuartier id={7} vul={undefined} />));
    expect(await screen.findByText("Bonadouma")).toBeInTheDocument();
    expect(screen.getByText("92")).toBeInTheDocument();
  });

  it("affiche l'état d'erreur si l'API échoue", async () => {
    vi.spyOn(api, "quartier").mockRejectedValue(new Error("500"));
    render(enveloppe(<FicheQuartier id={7} vul={undefined} />));
    expect(await screen.findByRole("button", { name: /réessayer/i })).toBeInTheDocument();
  });
});

describe("Recherche de quartier", () => {
  const noms = [
    { id: 1, nom: "Bonabéri" },
    { id: 2, nom: "Bonamoussadi" },
  ];

  it("trouve un quartier sans tenir compte des accents ni de la casse", () => {
    const choisir = vi.fn();
    render(enveloppe(<Recherche noms={noms} choisir={choisir} />));
    fireEvent.change(screen.getByLabelText(/rechercher un quartier/i), { target: { value: "BONABERI" } });
    expect(choisir).toHaveBeenCalledWith(1);
  });

  it("accepte un début de nom à la validation et signale l'absence de résultat", () => {
    const choisir = vi.fn();
    render(enveloppe(<Recherche noms={noms} choisir={choisir} />));
    const champ = screen.getByLabelText(/rechercher un quartier/i);
    fireEvent.change(champ, { target: { value: "bonamou" } });
    fireEvent.submit(champ.closest("form") as HTMLFormElement);
    expect(choisir).toHaveBeenCalledWith(2);
    fireEvent.change(champ, { target: { value: "Kribi" } });
    fireEvent.submit(champ.closest("form") as HTMLFormElement);
    expect(screen.getByRole("status")).toHaveTextContent(/aucun quartier/i);
  });
});
