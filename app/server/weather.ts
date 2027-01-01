import { pirateWeather } from "./providers/pirate-weather";
import { visualCrossing } from "./providers/visual-crossing";
import type { Provider } from "./providers/provider";
import { ApiError, limitRequests } from "./api";
import type { Cloudflare, Env } from "~/context";
import type { Query, WeatherResponse } from "~/types";

const FRESH_SECONDS = 15 * 60;
/** How long an old forecast stays available in case every provider is down. */
const KEEP_SECONDS = 6 * 60 * 60;

// workers-types has this, but the DOM's types hide it
const cache = () => (caches as unknown as { default: Cache }).default;

export function parseQuery(params: URLSearchParams): Query {
  const units = params.get("units") ?? "us";
  if (units !== "us" && units !== "si") {
    throw new ApiError(400, "invalid_units", 'units must be "us" or "si".');
  }
  return {
    latitude: coordinate(params.get("lat"), 90, "lat"),
    longitude: coordinate(params.get("lon"), 180, "lon"),
    units,
  };
}

/** Three decimals is about 100 m: finer than the forecasts, and close neighbours share a cache entry. */
function coordinate(value: string | null, max: number, name: string): number {
  const number = value?.trim() ? Number(value) : NaN;
  if (!(Math.abs(number) <= max)) {
    throw new ApiError(400, "invalid_location", `${name} must be a number from -${max} to ${max}.`);
  }
  return Math.round(number * 1000) / 1000 + 0; // + 0 turns -0 into 0
}

export async function getWeather(
  query: Query,
  request: Request,
  { env, ctx }: Cloudflare
): Promise<{ weather: WeatherResponse; maxAge: number }> {
  const cacheKey = new URL(
    `/v1/_cache/weather/${query.units}/${query.latitude},${query.longitude}`,
    request.url
  ).href;
  const cached = (await (await cache().match(cacheKey))?.json()) as WeatherResponse | undefined;
  if (cached) {
    const age = (Date.now() - Date.parse(cached.fetchedAt)) / 1000;
    if (age < FRESH_SECONDS) return { weather: cached, maxAge: Math.ceil(FRESH_SECONDS - age) };
  }

  try {
    await limitRequests(env.WEATHER_LIMIT, request);

    const weather = await fetchFromProviders(query, env);
    ctx.waitUntil(
      cache().put(
        cacheKey,
        Response.json(weather, { headers: { "Cache-Control": `max-age=${KEEP_SECONDS}` } })
      )
    );
    return { weather, maxAge: FRESH_SECONDS };
  } catch (error) {
    if (cached) return { weather: cached, maxAge: 60 };
    throw error;
  }
}

async function fetchFromProviders(query: Query, env: Env): Promise<WeatherResponse> {
  const providers: [Provider, string | undefined][] = [
    [pirateWeather, env.PIRATE_WEATHER_API_KEY],
    [visualCrossing, env.VISUAL_CROSSING_API_KEY],
  ];

  for (const [provider, apiKey] of providers) {
    if (!apiKey) continue;
    try {
      const forecast = await provider.fetchForecast(query, apiKey);
      return {
        location: { latitude: query.latitude, longitude: query.longitude },
        units: query.units,
        ...forecast,
        attribution: provider.attribution,
        fetchedAt: new Date().toISOString(),
      };
    } catch (error) {
      const reason = error instanceof Error ? error.message : "unknown error";
      console.error(`${provider.attribution.name} failed: ${reason}`);
    }
  }

  if (!providers.some(([, apiKey]) => apiKey)) console.error("No weather API key is set.");
  throw new ApiError(502, "weather_unavailable", "The weather is unavailable right now.");
}
