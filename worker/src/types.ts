export type Units = 'us' | 'si'

export interface Query {
  latitude: number
  longitude: number
  units: Units
}

export interface Day {
  /** Calendar date at the location, YYYY-MM-DD. */
  date: string
  summary: string
  high: number
  low: number
}

/** What a provider adapter has to produce, whatever its API looks like. */
export interface Forecast {
  current: { temperature: number; summary: string }
  week: { summary: string }
  days: Day[]
}

/**
 * The body of GET /v1/weather. Installed apps will depend on this shape, so
 * only add fields. Anything else needs a /v2.
 */
export interface WeatherResponse extends Forecast {
  location: { latitude: number; longitude: number }
  units: Units
  attribution: { name: string; url: string }
  fetchedAt: string
}

export interface Provider {
  attribution: { name: string; url: string }
  fetchForecast(query: Query, apiKey: string): Promise<Forecast>
}

export interface Env {
  UPSTREAM_LIMIT: RateLimit
  PIRATE_WEATHER_API_KEY?: string
  VISUAL_CROSSING_API_KEY?: string
}
