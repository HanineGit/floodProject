/** Pictogrammes au trait, 24 × 24, couleur du texte (système de design, section « Icônes »). */
const PATHS: Record<string, string[]> = {
  accueil: ["M3 11l9-7 9 7", "M5 10v10h14V10"],
  quartiers: ["M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z", "M9 3v15", "M15 6v15"],
  prevision: ["M4 18h16", "M6 15l4-5 3 3 5-7"],
  projection: ["M3 17c3-2 6-2 9 0s6 2 9 0", "M3 12c3-2 6-2 9 0s6 2 9 0", "M12 3v5"],
  radar: ["M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18", "M12 7a5 5 0 1 0 0 10a5 5 0 1 0 0-10", "M12 12l6-5"],
  methode: ["M5 4h10l4 4v12H5z", "M9 12h6", "M9 16h6"],
  admin: ["M12 4.5a3.5 3.5 0 1 0 0 7a3.5 3.5 0 1 0 0-7", "M5 20c1-4 4-6 7-6s6 2 7 6"],
  pluie: ["M7 15a4 4 0 0 1 .6-8 6 6 0 0 1 11.2 1.6A3.5 3.5 0 0 1 18 15z", "M8 18l-1 3M12 18l-1 3M16 18l-1 3"],
  maree: ["M2 10c3-3 5-3 8 0s5 3 8 0 3-2 4-2", "M2 16c3-3 5-3 8 0s5 3 8 0 3-2 4-2"],
  sol: ["M3 9h18", "M3 14h18", "M3 19h18", "M8 4v5M12 4v5M16 4v5"],
  riviere: ["M4 3c4 4-2 6 2 10s-2 6 2 8", "M14 3c4 4-2 6 2 10s-2 6 2 8"],
  maison: ["M3 11l9-7 9 7", "M5 10v10h14V10", "M10 20v-6h4v6"],
  population: [
    "M8 5a3 3 0 1 0 0 6a3 3 0 1 0 0-6",
    "M2 20c.6-4 3-6 6-6s5.4 2 6 6",
    "M17 6.5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5",
    "M14 15.5c1-.9 2-1.3 3-1.3 2.4 0 4.2 1.6 5 5.8",
  ],
  hauteur: ["M12 3v18", "M8 7l4-4 4 4", "M8 17l4 4 4-4", "M3 21h18"],
  satellite: ["M9 9h6v6H9z", "M2 10h7M15 10h7M2 14h7M15 14h7", "M12 15v4", "M8 21c2.5-2 5.5-2 8 0"],
  alerte: ["M12 3L2 21h20z", "M12 10v5", "M12 18h.01"],
  info: ["M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18", "M12 11v5", "M12 8h.01"],
  telecharger: ["M12 4v11", "M7 10l5 5 5-5", "M5 20h14"],
  menu: ["M4 7h16M4 12h16M4 17h16"],
  valide: ["M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18", "M8 12l3 3 5-6"],
  modele: [
    "M6 4a2 2 0 1 0 0 4a2 2 0 1 0 0-4",
    "M6 16a2 2 0 1 0 0 4a2 2 0 1 0 0-4",
    "M18 10a2 2 0 1 0 0 4a2 2 0 1 0 0-4",
    "M8 6.5l8 5M8 17.5l8-5",
  ],
  grille: ["M3 3h18v18H3z", "M9 3v18M15 3v18M3 9h18M3 15h18"],
  document: ["M6 3h9l4 4v14H6z", "M9 12h7M9 16h7"],
};

export type NomIcone = keyof typeof PATHS;

export function Icone({ nom, taille = 20, titre }: { nom: NomIcone; taille?: number; titre?: string }) {
  return (
    <svg
      width={taille}
      height={taille}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      role={titre ? "img" : undefined}
      aria-label={titre}
      aria-hidden={titre ? undefined : true}
    >
      {(PATHS[nom] ?? []).map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
