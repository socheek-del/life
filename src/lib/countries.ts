import healthy from "../data/healthyYears.json";
import data from "../data/lifeTables.json";
import type { HealthyYears } from "./energy";
import type { LifeTables } from "./life";

export const TABLES = data as LifeTables;
export const HEALTHY = healthy as HealthyYears;

export const COUNTRIES = Object.entries(TABLES.countries).map(([code, c]) => ({ code, name: c.name }));

/** Best guess at the viewer's country from the browser locale, matched by English name; else the world average. */
export function guessCountry(): string {
  try {
    const region = new Intl.Locale(navigator.language).maximize().region;
    if (!region) return "WLD";
    const name = new Intl.DisplayNames(["en"], { type: "region" }).of(region)?.toLowerCase();
    const hit = COUNTRIES.find((c) => c.name.toLowerCase() === name || c.name.toLowerCase().startsWith(`${name} (`));
    return hit?.code ?? "WLD";
  } catch {
    return "WLD";
  }
}

export const countryName = (code: string) => TABLES.countries[code]?.name ?? "World average";
