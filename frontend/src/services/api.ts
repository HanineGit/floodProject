import type { QuartierCollection } from '../types/quartier';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api/v1';

export async function fetchQuartiers(): Promise<QuartierCollection> {
  const response = await fetch(`${API_BASE_URL}/quartiers`);
  if (!response.ok) {
    throw new Error(`Erreur ${response.status} lors de la récupération des quartiers`);
  }
  return response.json();
}