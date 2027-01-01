export type Units = "us" | "si";

export interface Query {
  latitude: number;
  longitude: number;
  units: Units;
}

export interface Day {
  /** Calendar date at the location, YYYY-MM-DD. */
  date: string;
  summary: string;
  high: number;
  low: number;
}

/** What a provider adapter has to produce, whatever its API looks like. */
export interface Forecast {
  current: { temperature: number; summary: string };
  week: { summary: string };
  days: Day[];
}

/**
 * The body of GET /v1/weather. Installed apps depend on everything under /v1,
 * so only add fields. Anything else needs a /v2.
 */
export interface WeatherResponse extends Forecast {
  location: { latitude: number; longitude: number };
  units: Units;
  attribution: { name: string; url: string };
  fetchedAt: string;
}

/** The body of GET /v1/places. */
export interface PlacesResponse {
  places: { id: string; name: string; detail: string }[];
}

/** The body of GET /v1/places/:placeId. */
export interface PlaceResponse {
  latitude: number;
  longitude: number;
}

/** The body of every error from /v1. */
export interface ErrorResponse {
  error: { code: string; message: string };
}
