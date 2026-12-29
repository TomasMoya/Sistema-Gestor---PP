import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/supabase-server";
import type { GeocodeResult } from "@/lib/repositories/geocode-repository";

interface NominatimPlace {
  lat: string;
  lon: string;
  name?: string;
  display_name: string;
  address?: Record<string, string>;
}

// Política de uso de Nominatim: máximo 1 pedido por segundo, cachear resultados, identificarse y no
// usarlo para autocompletar (por eso la búsqueda es con botón). Caché y cola viven en memoria, o sea
// que valen por instancia del servidor: alcanza para el uso actual, no para muchos usuarios a la vez.
const MIN_INTERVAL_MS = 1100;
const MAX_WAITING = 5;
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const CACHE_MAX_ENTRIES = 500;

const cache = new Map<string, { expires: number; results: GeocodeResult[] }>();
let nextSlot = 0;

function remember(key: string, results: GeocodeResult[]) {
  if (cache.size >= CACHE_MAX_ENTRIES) cache.delete(cache.keys().next().value!);
  cache.set(key, { expires: Date.now() + CACHE_TTL_MS, results });
}

/** Altura pedida: el último número que sigue a una palabra ("Avenida 9 de Julio 500" → 500). */
function requestedNumber(query: string): string | undefined {
  return [...query.matchAll(/[\p{L}.]\s+(\d{1,5})(?=[\s,]|$)/gu)].at(-1)?.[1];
}

/** `true` si el lugar corresponde a ese número: es su altura o parte de su nombre ("Ruta 40"). */
function matchesNumber(place: NominatimPlace, number: string): boolean {
  if (place.address?.house_number === number) return true;
  return `${place.name ?? ""} ${place.address?.road ?? ""}`.split(/\s+/).includes(number);
}

function toResult(place: NominatimPlace, number: string | undefined): GeocodeResult {
  const address = place.address ?? {};
  const street = [address.road, address.house_number].filter(Boolean).join(" ");
  const city = address.city ?? address.town ?? address.village ?? address.municipality ?? address.state;
  const parts = [place.name || street, city, address.country].filter(Boolean) as string[];
  return {
    label: [...new Set(parts)].join(", ") || place.display_name,
    detail: place.display_name,
    lat: Number(place.lat),
    lng: Number(place.lon),
    approximate: number !== undefined && !matchesNumber(place, number),
  };
}

/** Una avenida viene partida en tramos que solo difieren en el código postal: se deja uno por barrio. */
function dropRepeated(places: NominatimPlace[]): NominatimPlace[] {
  const seen = new Set<string>();
  return places.filter((place) => {
    const key = place.address?.postcode ? place.display_name.replace(place.address.postcode, "") : place.display_name;
    return !seen.has(key) && seen.add(key);
  });
}

class TooManySearches extends Error {}

/** Un pedido a Nominatim, esperando su turno para no pasar de uno por segundo. */
async function fetchPlaces(query: Record<string, string>): Promise<NominatimPlace[]> {
  const now = Date.now();
  const wait = Math.max(0, nextSlot - now);
  if (wait > MAX_WAITING * MIN_INTERVAL_MS) throw new TooManySearches();
  nextSlot = now + wait + MIN_INTERVAL_MS;
  if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));

  const params = new URLSearchParams({ ...query, format: "jsonv2", addressdetails: "1", limit: "5", "accept-language": "es" });
  const response = await fetch(`https://nominatim.openstreetmap.org/search?${params}`, {
    headers: { "User-Agent": "personal-organizer-map/1.0" },
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error(`Nominatim respondió con estado ${response.status}`);
  return response.json();
}

async function searchPlaces(query: string): Promise<GeocodeResult[]> {
  const number = requestedNumber(query);
  let places = await fetchPlaces({ q: query });

  // La búsqueda libre a veces devuelve solo la calle aunque la altura exista; por campos sí aparece.
  if (number && !places.some((place) => matchesNumber(place, number))) {
    const address = /^(.+?)\s+(\d{1,5})\s*,\s*([^,]+)/.exec(query);
    if (address) {
      const exact = await fetchPlaces({ street: `${address[2]} ${address[1]}`, city: address[3].trim() }).catch(() => []);
      if (exact.some((place) => matchesNumber(place, number))) places = exact;
    }
  }
  return dropRepeated(places).map((place) => toResult(place, number));
}

/** Busca una dirección o lugar en OpenStreetMap (Nominatim). Solo le llega el texto buscado, nada del usuario. */
export async function GET(request: NextRequest) {
  const user = await getAuthenticatedUser(request);
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

  const query = request.nextUrl.searchParams.get("q")?.trim().replace(/\s+/g, " ") ?? "";
  if (query.length < 3 || query.length > 200) {
    return NextResponse.json({ error: "La búsqueda debe tener entre 3 y 200 caracteres" }, { status: 400 });
  }

  const key = query.toLowerCase();
  const cached = cache.get(key);
  if (cached && cached.expires > Date.now()) return NextResponse.json(cached.results);

  try {
    const results = await searchPlaces(query);
    remember(key, results);
    return NextResponse.json(results);
  } catch (error) {
    if (error instanceof TooManySearches) {
      return NextResponse.json({ error: "Hay muchas búsquedas en curso, probá en unos segundos" }, { status: 429 });
    }
    return NextResponse.json({ error: "No se pudo contactar al buscador de direcciones" }, { status: 502 });
  }
}
