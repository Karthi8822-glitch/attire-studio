import { WMO_WEATHER_LABELS } from "./constants";
import type { WeatherForecastDay, WeatherSnapshot } from "./types";

export interface CityCandidate {
  name: string;
  country: string;
  admin1?: string;
  latitude: number;
  longitude: number;
}

export async function searchCities(query: string): Promise<CityCandidate[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  const res = await fetch(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=6&language=en&format=json`
  );
  if (!res.ok) throw new Error("City lookup unavailable.");
  const data = await res.json();
  return (data.results || []).map((r: Record<string, unknown>) => ({
    name: String(r.name || ""),
    country: String(r.country || ""),
    admin1: r.admin1 ? String(r.admin1) : undefined,
    latitude: Number(r.latitude),
    longitude: Number(r.longitude),
  }));
}

export async function fetchWeatherByCoords(
  city: string,
  country: string,
  latitude: number,
  longitude: number
): Promise<WeatherSnapshot> {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&forecast_days=14&timezone=auto`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("Open-Meteo weather request failed.");
  const data = await res.json();
  const current = data.current;
  if (!current || !Number.isFinite(current.temperature_2m)) {
    throw new Error("Weather reading incomplete.");
  }

  const daily: WeatherForecastDay[] = [];
  if (data.daily?.time && Array.isArray(data.daily.time)) {
    for (let i = 0; i < data.daily.time.length; i++) {
      const code = Number(data.daily.weather_code?.[i] ?? 0);
      daily.push({
        date: String(data.daily.time[i]),
        temp_max: Math.round(Number(data.daily.temperature_2m_max?.[i] ?? current.temperature_2m)),
        temp_min: Math.round(Number(data.daily.temperature_2m_min?.[i] ?? current.temperature_2m)),
        precipitation_prob: Math.round(Number(data.daily.precipitation_probability_max?.[i] ?? 0)),
        weather_code: code,
        label: WMO_WEATHER_LABELS[code] || "Variable",
      });
    }
  }

  const code = Number(current.weather_code ?? 0);
  return {
    city,
    country,
    latitude,
    longitude,
    temperature: Math.round(Number(current.temperature_2m)),
    apparent_temperature: Number.isFinite(current.apparent_temperature) ? Math.round(Number(current.apparent_temperature)) : undefined,
    humidity: Number.isFinite(current.relative_humidity_2m) ? Math.round(Number(current.relative_humidity_2m)) : undefined,
    weather_code: code,
    label: WMO_WEATHER_LABELS[code] || "Clear",
    daily,
    fetched_at: new Date().toISOString(),
  };
}

export async function fetchWeatherForCity(cityName: string): Promise<WeatherSnapshot> {
  const candidates = await searchCities(cityName);
  if (!candidates.length) {
    throw new Error(`No city found matching "${cityName}". Try entering a nearby major city.`);
  }
  const c = candidates[0];
  return fetchWeatherByCoords(c.name, c.country, c.latitude, c.longitude);
}
