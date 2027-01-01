import type { Forecast, Query } from "~/types";

export interface Provider {
  attribution: { name: string; url: string };
  fetchForecast(query: Query, apiKey: string): Promise<Forecast>;
}
