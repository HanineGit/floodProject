/** Accès aux données via TanStack Query, avec mise en cache (cahier des charges, section 11.1). */
import { useQuery } from "@tanstack/react-query";
import { api, type Projection } from "../services/api";

const long = { staleTime: 10 * 60_000 };

// Idée reprise du frontend de Marissa : vérifier toutes les minutes que le service répond.
export const useSante = () => useQuery({ queryKey: ["sante"], queryFn: api.sante, retry: 0, refetchInterval: 60_000 });
export const useZones = () => useQuery({ queryKey: ["zones"], queryFn: api.zones, ...long });
export const useSources = () => useQuery({ queryKey: ["sources"], queryFn: api.sources, ...long });
export const useArrondissements = (zone: string) =>
  useQuery({ queryKey: ["arrondissements", zone], queryFn: () => api.arrondissements(zone), ...long });
export const useQuartiers = (zone: string) => useQuery({ queryKey: ["quartiers", zone], queryFn: () => api.quartiers(zone), ...long });
export const useQuartier = (id: number | null) =>
  useQuery({ queryKey: ["quartier", id], queryFn: () => api.quartier(id as number), enabled: id !== null });
export const useVulnerabilite = (zone: string) =>
  useQuery({ queryKey: ["vulnerabilite", zone], queryFn: () => api.vulnerabilite(zone), ...long });
export const useEvenements = (zone: string) => useQuery({ queryKey: ["evenements", zone], queryFn: () => api.evenements(zone), ...long });
export const useEvenement = (id: number | null) =>
  useQuery({ queryKey: ["evenement", id], queryFn: () => api.evenement(id as number), enabled: id !== null });
export const useEmprise = (id: number | null) =>
  useQuery({ queryKey: ["emprise", id], queryFn: () => api.emprise(id as number), enabled: id !== null });
export const useImages = (id: number | null) =>
  useQuery({ queryKey: ["images", id], queryFn: () => api.images(id as number), enabled: id !== null });
export const useValidation = (id: number | null) =>
  useQuery({ queryKey: ["validation", id], queryFn: () => api.validation(id as number), enabled: id !== null });
export const usePrevisions = (zone: string, horizon: number) =>
  useQuery({ queryKey: ["previsions", zone, horizon], queryFn: () => api.previsions(zone, horizon) });
export const usePrevisionsQuartier = (id: number | null) =>
  useQuery({ queryKey: ["previsionsQuartier", id], queryFn: () => api.previsionsQuartier(id as number), enabled: id !== null });
export const useFenetres = (zone: string) => useQuery({ queryKey: ["fenetres", zone], queryFn: () => api.fenetres(zone) });
export const usePluieZone = (zone: string) => useQuery({ queryKey: ["pluieZone", zone], queryFn: () => api.pluieZone(zone), ...long });
export const useProjections = (p: Projection) => useQuery({ queryKey: ["projections", p], queryFn: () => api.projections(p), ...long });
export const useProjectionsQuartiers = (p: Projection) =>
  useQuery({ queryKey: ["projectionsQuartiers", p], queryFn: () => api.projectionsQuartiers(p), ...long });
export const useProjectionsResume = () => useQuery({ queryKey: ["projectionsResume"], queryFn: api.projectionsResume, ...long });
