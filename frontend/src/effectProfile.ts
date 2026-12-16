import { glossary } from "./strings";

// A high logical CPU count does not guarantee a fast GPU on Retina displays.
export function effectProfile(level: string, mac: boolean, cores: number) {
  if (level !== glossary.automatique) return level;
  if (cores <= 2 || (mac && cores <= 4)) return glossary.minimale;
  return !mac && cores >= 8 ? glossary.elevee : glossary.equilibree;
}
