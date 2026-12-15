import type { Coins } from "@/lib/coins/coin";
import { COIN_OPTIONS } from "@/lib/coins/coin";

export interface CountryOption {
  /** ISO 3166-1 alfa-2 */
  code: string;
  nombre: string;
  moneda: Coins;
  /** Prefijo telefónico sin "+" */
  telefono: string;
}

/**
 * Un país por moneda soportada (`COIN_OPTIONS`), para que "País de origen" y "Moneda base"
 * muestren siempre opciones coherentes entre sí (p. ej. ARS -> Argentina -> +54).
 */
export const COUNTRY_OPTIONS: CountryOption[] = [
  { code: "AR", nombre: "Argentina", moneda: "ARS", telefono: "54" },
  { code: "BO", nombre: "Bolivia", moneda: "BOB", telefono: "591" },
  { code: "CL", nombre: "Chile", moneda: "CLP", telefono: "56" },
  { code: "CO", nombre: "Colombia", moneda: "COP", telefono: "57" },
  { code: "ES", nombre: "España", moneda: "EUR", telefono: "34" },
  { code: "GB", nombre: "Reino Unido", moneda: "GBP", telefono: "44" },
  { code: "NZ", nombre: "Nueva Zelanda", moneda: "NZD", telefono: "64" },
  { code: "PE", nombre: "Perú", moneda: "PEN", telefono: "51" },
  { code: "PY", nombre: "Paraguay", moneda: "PYG", telefono: "595" },
  { code: "US", nombre: "Estados Unidos", moneda: "USD", telefono: "1" },
  { code: "UY", nombre: "Uruguay", moneda: "UYU", telefono: "598" },
  { code: "VE", nombre: "Venezuela", moneda: "VES", telefono: "58" },
];

export const CURRENCY_NAMES: Record<Coins, string> = {
  ARS: "Peso argentino",
  BOB: "Boliviano",
  CLP: "Peso chileno",
  COP: "Peso colombiano",
  EUR: "Euro",
  GBP: "Libra esterlina",
  NZD: "Dólar neozelandés",
  PEN: "Sol peruano",
  PYG: "Guaraní",
  USD: "Dólar estadounidense",
  UYU: "Peso uruguayo",
  VES: "Bolívar",
};

/** Verificación en desarrollo de que no falta nombre para ninguna moneda soportada. */
if (process.env.NODE_ENV !== "production") {
  for (const coin of COIN_OPTIONS) {
    if (!CURRENCY_NAMES[coin]) throw new Error(`Falta el nombre en español de la moneda ${coin}`);
  }
}
