import type { latlongInterface } from "./interface";

export interface AddressMatch {
  formatted: string;
  address_line1?: string;
  address_line2?: string;
  lat: number;
  lon: number;
}

export interface GeocodeMatch extends latlongInterface {
  formatted: string;
}

// Searches addresses with Geoapify, limited to the congregation's country
// when it is known. A failed search finds nothing.
export async function searchAddresses(
  text: string,
  origin: string | undefined,
  limit: number,
  signal?: AbortSignal
): Promise<AddressMatch[]> {
  const params = new URLSearchParams({
    text,
    limit: String(limit),
    apiKey: import.meta.env.VITE_GEOAPIFY_API_KEY as string
  });
  if (origin) params.set("filter", `countrycode:${origin.toLowerCase()}`);
  const res = await fetch(
    `https://api.geoapify.com/v1/geocode/autocomplete?${params}`,
    { signal }
  );
  if (!res.ok) return [];
  const data = (await res.json()) as {
    features?: Array<{ properties: AddressMatch }>;
  };
  return (data.features ?? []).map((feature) => feature.properties);
}

// Keeps lookups within the address service's rate limit. An answer can hold
// many cards of new maps, each looking up its maps, so they share these.
const LOOKUPS_AT_ONCE = 3;
let lookups = 0;
const waiting: (() => void)[] = [];

const startLookup = async () => {
  if (lookups < LOOKUPS_AT_ONCE) {
    lookups++;
    return;
  }
  await new Promise<void>((resolve) => waiting.push(resolve));
};

const endLookup = () => {
  const next = waiting.shift();
  if (next) next();
  else lookups--;
};

// Addresses found this visit, so a panel opened again does not look up a
// file's maps twice. Misses are not kept: a failed search also finds nothing.
const found = new Map<string, GeocodeMatch>();

// The best match for an address, or null when nothing matches, so the admin
// picks the place on the map instead.
export async function geocodeAddress(
  text: string,
  origin?: string,
  signal?: AbortSignal
): Promise<GeocodeMatch | null> {
  const key = `${origin}|${text}`;
  const known = found.get(key);
  if (known) return known;
  await startLookup();
  try {
    const [match] = await searchAddresses(text, origin, 1, signal);
    if (!match) return null;
    const place = {
      lat: match.lat,
      lng: match.lon,
      formatted: match.formatted
    };
    found.set(key, place);
    return place;
  } finally {
    endLookup();
  }
}
