import { cloudflareTest } from '@cloudflare/vitest-plugin'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [
    cloudflareTest({
      wrangler: { configPath: './wrangler.jsonc' },
      miniflare: {
        bindings: { PIRATE_WEATHER_API_KEY: 'pirate-key', VISUAL_CROSSING_API_KEY: 'crossing-key' },
      },
    }),
  ],
})
