export interface AirQualityPoint {
  time: string;
  label: string;
  pm2_5: number;
  pm10: number;
  ozone: number;
}

export interface AirQualitySnapshot {
  stationId: string;
  fetchedAt: string;
  fromCache: boolean;
  current: {
    time: string;
    pm2_5: number;
    pm10: number;
    nitrogen_dioxide: number;
    ozone: number;
    european_aqi: number;
  };
  hourly: AirQualityPoint[];
}

export interface RiverFloodPoint {
  date: string;
  discharge: number;
  dischargeMax: number;
  isForecast: boolean;
}

export interface RiverFloodSnapshot {
  basinId: string;
  fetchedAt: string;
  fromCache: boolean;
  series: RiverFloodPoint[];
  rawTimes: string[];
  rawDischarges: number[];
}

export interface IndiaHazardEvent {
  id: string;
  title: string;
  category: string;
  date: string;
  latitude: number;
  longitude: number;
  link: string;
}

export interface EonetSnapshot {
  fetchedAt: string;
  fromCache: boolean;
  totalGlobalOpen: number;
  indiaEvents: IndiaHazardEvent[];
}

const CACHE_PREFIX = "vayutwin_cache_v1_";

function readCache<T>(key: string): T | null {
  try {
    if (typeof window === "undefined" || !window.localStorage) return null;
    const raw = window.localStorage.getItem(CACHE_PREFIX + key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function writeCache<T>(key: string, value: T): void {
  try {
    if (typeof window === "undefined" || !window.localStorage) return;
    window.localStorage.setItem(CACHE_PREFIX + key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors in restricted browser modes
  }
}

/** Pure parser exposed for unit testing and resilient hydration */
export function parseAirQualityPayload(
  stationId: string,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  json: any,
  fromCache = false,
): AirQualitySnapshot {
  const times: string[] = Array.isArray(json?.hourly?.time) ? json.hourly.time : [];
  const pm25Arr: number[] = Array.isArray(json?.hourly?.pm2_5) ? json.hourly.pm2_5 : [];
  const pm10Arr: number[] = Array.isArray(json?.hourly?.pm10) ? json.hourly.pm10 : [];
  const o3Arr: number[] = Array.isArray(json?.hourly?.ozone) ? json.hourly.ozone : [];

  const hourly: AirQualityPoint[] = times.slice(0, 48).map((t, idx) => ({
    time: t,
    label: t.slice(11, 16) || t,
    pm2_5: Number((pm25Arr[idx] ?? 0).toFixed(1)),
    pm10: Number((pm10Arr[idx] ?? 0).toFixed(1)),
    ozone: Number((o3Arr[idx] ?? 0).toFixed(1)),
  }));

  return {
    stationId,
    fetchedAt: new Date().toISOString(),
    fromCache,
    current: {
      time: String(json?.current?.time ?? new Date().toISOString()),
      pm2_5: Number(json?.current?.pm2_5 ?? pm25Arr[0] ?? 0),
      pm10: Number(json?.current?.pm10 ?? pm10Arr[0] ?? 0),
      nitrogen_dioxide: Number(json?.current?.nitrogen_dioxide ?? 0),
      ozone: Number(json?.current?.ozone ?? o3Arr[0] ?? 0),
      european_aqi: Number(json?.current?.european_aqi ?? 0),
    },
    hourly,
  };
}

/** Pure parser for Open-Meteo GloFAS flood API */
export function parseFloodPayload(
  basinId: string,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  json: any,
  pastDays = 7,
  fromCache = false,
): RiverFloodSnapshot {
  const rawTimes: string[] = Array.isArray(json?.daily?.time) ? json.daily.time : [];
  const rawDischarges: number[] = Array.isArray(json?.daily?.river_discharge)
    ? json.daily.river_discharge.map((v: unknown) => Number(v ?? 0))
    : [];
  const rawMax: number[] = Array.isArray(json?.daily?.river_discharge_max)
    ? json.daily.river_discharge_max.map((v: unknown) => Number(v ?? 0))
    : [];

  const series: RiverFloodPoint[] = rawTimes.map((date, idx) => ({
    date,
    discharge: Number((rawDischarges[idx] ?? 0).toFixed(2)),
    dischargeMax: Number((rawMax[idx] ?? rawDischarges[idx] ?? 0).toFixed(2)),
    isForecast: idx >= pastDays,
  }));

  return {
    basinId,
    fetchedAt: new Date().toISOString(),
    fromCache,
    series,
    rawTimes,
    rawDischarges,
  };
}

/** Filters NASA EONET v3 global events to India's bounding box (6.5N-35.5N, 68E-97.5E) */
export function filterIndiaEonetEvents(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  json: any,
): { totalGlobalOpen: number; indiaEvents: IndiaHazardEvent[] } {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const events: any[] = Array.isArray(json?.events) ? json.events : [];
  const indiaEvents: IndiaHazardEvent[] = [];

  for (const ev of events) {
    const geoms = Array.isArray(ev?.geometry) ? ev.geometry : [];
    const latest = geoms[geoms.length - 1];
    const coords = Array.isArray(latest?.coordinates) ? latest.coordinates : null;
    if (!coords || coords.length < 2) continue;

    const lon = Number(coords[0]);
    const lat = Number(coords[1]);
    const inIndiaBox = lat >= 6.5 && lat <= 35.5 && lon >= 68.0 && lon <= 97.5;
    const mentionsIndia =
      typeof ev?.title === "string" && /\bindia\b/i.test(ev.title);

    if (inIndiaBox || mentionsIndia) {
      indiaEvents.push({
        id: String(ev.id ?? Math.random()),
        title: String(ev.title ?? "Active Hazard"),
        category: String(ev?.categories?.[0]?.title ?? "Hazard"),
        date: String(latest?.date ?? ""),
        latitude: lat,
        longitude: lon,
        link: String(ev.link ?? "https://eonet.gsfc.nasa.gov"),
      });
    }
  }

  return { totalGlobalOpen: events.length, indiaEvents };
}

export async function fetchIndiaAirQuality(
  stationId: string,
  latitude: number,
  longitude: number,
  offlineMode: boolean,
): Promise<AirQualitySnapshot> {
  const cacheKey = `aq_${stationId}`;
  if (offlineMode) {
    const cached = readCache<AirQualitySnapshot>(cacheKey);
    if (cached) return { ...cached, fromCache: true };
    throw new Error("Offline blackout active and no cached air quality snapshot found yet.");
  }

  const url = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${latitude}&longitude=${longitude}&current=pm2_5,pm10,nitrogen_dioxide,ozone,european_aqi&hourly=pm2_5,pm10,ozone&forecast_days=2&timezone=Asia%2FKolkata`;
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Open-Meteo AQ HTTP ${res.status}`);
    const json = await res.json();
    const parsed = parseAirQualityPayload(stationId, json, false);
    writeCache(cacheKey, parsed);
    return parsed;
  } catch (err) {
    const cached = readCache<AirQualitySnapshot>(cacheKey);
    if (cached) return { ...cached, fromCache: true };
    throw err;
  }
}

export async function fetchIndiaRiverFlood(
  basinId: string,
  latitude: number,
  longitude: number,
  offlineMode: boolean,
): Promise<RiverFloodSnapshot> {
  const cacheKey = `flood_${basinId}`;
  if (offlineMode) {
    const cached = readCache<RiverFloodSnapshot>(cacheKey);
    if (cached) return { ...cached, fromCache: true };
    throw new Error("Offline blackout active and no cached river discharge snapshot found yet.");
  }

  const url = `https://flood-api.open-meteo.com/v1/flood?latitude=${latitude}&longitude=${longitude}&daily=river_discharge,river_discharge_max&past_days=7&forecast_days=14`;
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Open-Meteo Flood HTTP ${res.status}`);
    const json = await res.json();
    const parsed = parseFloodPayload(basinId, json, 7, false);
    writeCache(cacheKey, parsed);
    return parsed;
  } catch (err) {
    const cached = readCache<RiverFloodSnapshot>(cacheKey);
    if (cached) return { ...cached, fromCache: true };
    throw err;
  }
}

export async function fetchIndiaEonetHazards(
  offlineMode: boolean,
): Promise<EonetSnapshot> {
  const cacheKey = "eonet_india";
  if (offlineMode) {
    const cached = readCache<EonetSnapshot>(cacheKey);
    if (cached) return { ...cached, fromCache: true };
    return {
      fetchedAt: new Date().toISOString(),
      fromCache: true,
      totalGlobalOpen: 0,
      indiaEvents: [],
    };
  }

  const url = "https://eonet.gsfc.nasa.gov/api/v3/events?status=open&limit=80";
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`NASA EONET HTTP ${res.status}`);
    const json = await res.json();
    const filtered = filterIndiaEonetEvents(json);
    const snapshot: EonetSnapshot = {
      fetchedAt: new Date().toISOString(),
      fromCache: false,
      ...filtered,
    };
    writeCache(cacheKey, snapshot);
    return snapshot;
  } catch {
    const cached = readCache<EonetSnapshot>(cacheKey);
    if (cached) return { ...cached, fromCache: true };
    return {
      fetchedAt: new Date().toISOString(),
      fromCache: true,
      totalGlobalOpen: 0,
      indiaEvents: [],
    };
  }
}
