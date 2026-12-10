// Featured concern from the weather in the buyer's town.
// Dry air -> dry skin and lips; cold nights -> cracked heels, eczema-prone skin; humid heat ->
// body odour, breakouts; strong sun -> dark spots; wet spells -> itchy scalp and dandruff.
// Weather comes from Open-Meteo (free for testing; a paid plan is needed once Asili is commercial).
// If the weather can't be read, a month-by-month season calendar for Kenya is used instead.

export interface Weather {
  tempC: number;        // now
  humidity: number;     // today's lowest relative humidity (afternoon), % — steady through the day
  maxC: number;         // today's high
  minC: number;         // today's low
  rainMm: number;       // rain over the last 3 days + today
  uvMax: number;        // today's peak UV index
}

export interface FeaturedConcern {
  slug: string;
  /** Short "why you're seeing this" line, e.g. "Dry air in Nakuru today · humidity 32%". */
  reason: string;
  source: "weather" | "season";
}

interface Candidate { slug: string; score: number; reason: string }

/** Ranked concerns for this weather (best first). Pure: easy to test and tune. */
export function concernsForWeather(w: Weather, place: string): Candidate[] {
  const c: Candidate[] = [];
  const dry = w.humidity < 50 && w.rainMm < 3;
  const humidHeat = w.maxC >= 28 && w.humidity >= 60;
  const coldNights = w.minC <= 11;
  const wet = w.rainMm >= 15;
  const strongSun = w.uvMax >= 10 && w.rainMm < 10;

  if (dry) {
    const s = 3 + (50 - w.humidity) / 10;
    const why = `Dry air in ${place} today · humidity down to ${Math.round(w.humidity)}%`;
    c.push({ slug: "very-dry-skin", score: s, reason: why });
    c.push({ slug: "chapped-lips", score: s - 0.5, reason: why });
    c.push({ slug: "cracked-heels", score: s - 1, reason: why });
    c.push({ slug: "dry-itchy-scalp", score: s - 1.5, reason: why });
  }
  if (coldNights) {
    const s = 3 + (11 - w.minC) / 3;
    const why = `Cold nights in ${place} · down to ${Math.round(w.minC)}°C`;
    c.push({ slug: "very-dry-skin", score: s, reason: why });
    c.push({ slug: "chapped-lips", score: s - 0.3, reason: why });
    c.push({ slug: "eczema-prone-skin", score: s - 0.8, reason: why });
  }
  if (humidHeat) {
    const s = 3 + (w.maxC - 28) / 2 + (w.humidity - 60) / 20;
    const why = `Hot and humid in ${place} · ${Math.round(w.maxC)}°C`;
    c.push({ slug: "body-odour", score: s, reason: why });
    c.push({ slug: "acne-prone-skin", score: s - 0.5, reason: why });
    c.push({ slug: "razor-bumps", score: s - 1, reason: why });
  }
  if (wet) {
    const s = 2.5 + w.rainMm / 30;
    const why = `Rainy days in ${place} · ${Math.round(w.rainMm)} mm this week`;
    c.push({ slug: "dry-itchy-scalp", score: s, reason: why });
    c.push({ slug: "dandruff", score: s - 0.5, reason: why });
  }
  if (strongSun) {
    const s = 2 + (w.uvMax - 10) / 2;
    const why = `Strong sun in ${place} today · UV ${Math.round(w.uvMax)}`;
    c.push({ slug: "dark-spots", score: s, reason: why });
  }
  // Keep each concern's best reason only, best first.
  const best = new Map<string, Candidate>();
  for (const x of c) if (!best.has(x.slug) || best.get(x.slug)!.score < x.score) best.set(x.slug, x);
  return [...best.values()].sort((a, b) => b.score - a.score);
}

/** Kenya's seasons, used when the weather can't be read. Month 0 = January. */
const SEASONS: { months: number[]; label: string; concerns: string[] }[] = [
  { months: [0, 1], label: "Hot, dry season", concerns: ["very-dry-skin", "chapped-lips", "cracked-heels", "dark-spots"] },
  { months: [2, 3, 4], label: "Long rains", concerns: ["dry-itchy-scalp", "dandruff", "acne-prone-skin"] },
  { months: [5, 6, 7], label: "Cool, dry season", concerns: ["very-dry-skin", "chapped-lips", "eczema-prone-skin"] },
  { months: [8], label: "Warm, dry season", concerns: ["very-dry-skin", "dark-spots", "body-odour"] },
  { months: [9, 10, 11], label: "Short rains", concerns: ["dry-itchy-scalp", "dandruff", "acne-prone-skin"] },
]; label: string; concerns: string[] }[] = [
  { months: [11, 0, 1], label: "Hot, dry season", concerns: ["very-dry-skin", "chapped-lips", "cracked-heels", "dark-spots"] },
  { months: [2, 3, 4], label: "Long rains", concerns: ["dry-itchy-scalp", "dandruff", "acne-prone-skin"] },
  { months: [5, 6, 7], label: "Cool, dry season", concerns: ["very-dry-skin", "chapped-lips", "eczema-prone-skin"] },
  { months: [8, 9], label: "Warm, dry season", concerns: ["very-dry-skin", "dark-spots", "body-odour"] },
  { months: [10], label: "Short rains", concerns: ["dry-itchy-scalp", "dandruff", "acne-prone-skin"] },
];

export function seasonConcerns(date: Date): FeaturedConcern[] {
  const s = SEASONS.find((x) => x.months.includes(date.getMonth()))!;
  return s.concerns.map((slug) => ({ slug, reason: `${s.label} in Kenya`, source: "season" as const }));
}

/** Weather-led concerns first, then the season's, without repeats. */
export function featuredConcernOrder(w: Weather | null, place: string, date: Date): FeaturedConcern[] {
  const fromWeather: FeaturedConcern[] = w ? concernsForWeather(w, place).map((c) => ({ slug: c.slug, reason: c.reason, source: "weather" })) : [];
  const out = [...fromWeather];
  for (const s of seasonConcerns(date)) if (!out.some((x) => x.slug === s.slug)) out.push(s);
  return out;
}

// ---------------------------------------------------------------------------------------------
// Reading the weather (server only), cached per town for an hour.

interface OpenMeteo {
  current?: { temperature_2m?: number; relative_humidity_2m?: number };
  daily?: { temperature_2m_max?: number[]; temperature_2m_min?: number[]; precipitation_sum?: number[]; uv_index_max?: number[]; relative_humidity_2m_min?: number[] };
}

export function weatherUrl(lat: number, lng: number): string {
  return `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(3)}&longitude=${lng.toFixed(3)}`
    + "&current=temperature_2m,relative_humidity_2m"
    + "&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,uv_index_max,relative_humidity_2m_min"
    + "&past_days=3&forecast_days=1&timezone=Africa%2FNairobi";
}

export function parseOpenMeteo(j: unknown): Weather | null {
  const d = j as OpenMeteo;
  const n = d?.daily?.temperature_2m_max?.length ?? 0;
  if (!d?.current || n === 0) return null;
  const today = n - 1; // past_days come first, today is last
  const w: Weather = {
    tempC: d.current.temperature_2m ?? NaN,
    humidity: d.daily!.relative_humidity_2m_min?.[today] ?? d.current.relative_humidity_2m ?? NaN,
    maxC: d.daily!.temperature_2m_max![today],
    minC: d.daily!.temperature_2m_min?.[today] ?? NaN,
    rainMm: (d.daily!.precipitation_sum ?? []).reduce((a, b) => a + (b ?? 0), 0),
    uvMax: d.daily!.uv_index_max?.[today] ?? 0,
  };
  return [w.tempC, w.humidity, w.maxC, w.minC].every(Number.isFinite) ? w : null;
}

const cache = new Map<string, { at: number; w: Weather | null }>();

export async function getWeather(lat: number, lng: number): Promise<Weather | null> {
  const key = `${lat.toFixed(2)},${lng.toFixed(2)}`;
  const hit = cache.get(key);
  // Good readings are kept for an hour; failed ones are retried after 10 minutes.
  if (hit && Date.now() - hit.at < (hit.w ? 60 : 10) * 60 * 1000) return hit.w;
  try {
    const res = await fetch(weatherUrl(lat, lng), { signal: AbortSignal.timeout(4000), cache: "no-store" });
    const w = res.ok ? parseOpenMeteo(await res.json()) : null;
    cache.set(key, { at: Date.now(), w });
    return w;
  } catch {
    return hit?.w ?? null; // fall back to the season calendar
  }
}
