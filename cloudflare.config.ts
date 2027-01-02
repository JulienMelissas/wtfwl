import { bindings, defineConfig } from "cf/config";

import * as entrypoint from "./workers/app.ts" with { type: "cf-worker" };

/** Requests per visitor per minute, to protect the API quotas. */
const perMinute = (namespace: string, limit: number) =>
  bindings.rateLimit({ namespace, simple: { limit, period: 60 } });

export default defineConfig(({ isPreview }) => ({
  worker: {
    name: "wtfwl",
    compatibilityDate: "2026-12-01",
    entrypoint,
    domains: ["whatthefuckistheweatherlike.com"],
    // Only previews use workers.dev
    workersDev: false,
    previewUrls: true,
    observability: { enabled: true },
    env: {
      PIRATE_WEATHER_API_KEY: bindings.secret(),
      GOOGLE_PLACES_API_KEY: bindings.secret(),
      // VISUAL_CROSSING_API_KEY is left out because it's optional, and secrets listed here are required

      // Previews have their own, so they can't change what the live site shows
      WEATHER_CACHE: bindings.kv({
        id: isPreview ? "1012ae1743e94ea7a84c674d20a11de4" : "7e31a338b34f4fd0bbc33b4ee08b8edd",
      }),

      // Forecasts that come from the cache don't count
      WEATHER_LIMIT: perMinute("1001", 10),
      PLACES_LIMIT: perMinute("1002", 30),
    },
  },
}));
