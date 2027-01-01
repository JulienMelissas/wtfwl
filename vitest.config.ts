import { cloudflareTest } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";

// Separate from vite.config.ts, so the React Router plugin doesn't run in tests
export default defineConfig({
  plugins: [
    cloudflareTest({
      // Runs the tests in Cloudflare's runtime, with its real cache and rate limiter
      wrangler: { configPath: "./wrangler.jsonc" },
      miniflare: {
        bindings: {
          PIRATE_WEATHER_API_KEY: "pirate-key",
          VISUAL_CROSSING_API_KEY: "crossing-key",
          GOOGLE_PLACES_API_KEY: "places-key",
        },
      },
    }),
  ],
  resolve: { tsconfigPaths: true },
});
