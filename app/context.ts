import { createContext } from "react-router";
import type { ExecutionContext, IncomingRequestCfProperties, KVNamespace, RateLimit } from "@cloudflare/workers-types";

export interface Env {
  WEATHER_CACHE: KVNamespace;
  WEATHER_LIMIT: RateLimit;
  PLACES_LIMIT: RateLimit;
  PIRATE_WEATHER_API_KEY?: string;
  VISUAL_CROSSING_API_KEY?: string;
  GOOGLE_PLACES_API_KEY?: string;
}

export interface Cloudflare {
  env: Env;
  ctx: Pick<ExecutionContext, "waitUntil">;
  /** Roughly where the visitor is, from their IP address. */
  cf?: Pick<IncomingRequestCfProperties, "country" | "latitude" | "longitude">;
}

/** Set for every request in workers/app.ts. */
export const cloudflareContext = createContext<Cloudflare>();
