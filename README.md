# What The Fuck Is The Weather Like?

Tells you what the fucking weather is like. Lives at [whatthefuckistheweatherlike.com](https://whatthefuckistheweatherlike.com).

Built with [React Router](https://reactrouter.com), [Pirate Weather](https://pirateweather.net), [Google Places](https://developers.google.com/maps/documentation/places/web-service/op-overview) and [Cloudflare Workers](https://developers.cloudflare.com/workers/).

## Development

You need Node 22.22+.

```sh
cp .dev.vars.example .dev.vars # then add your API keys
npm install
npm run dev
```

Before pushing, run `npm run lint`, `npm run typecheck` and `npm test`. To try the production build locally, run `npm start`.

## API keys

| Name | For |
|---|---|
| `PIRATE_WEATHER_API_KEY` | Forecasts |
| `GOOGLE_PLACES_API_KEY` | Place search. Allow only "Places API (New)", with no website restriction, because the Worker makes the requests. Set a daily quota too. |
| `VISUAL_CROSSING_API_KEY` | Optional backup for when Pirate Weather is down |

## Deployment

This uses [`cf`](https://developers.cloudflare.com/cf/), Cloudflare's CLI. Settings are in `cloudflare.config.ts`.

The first time, log in, then deploy with the keys from your `.dev.vars`:

```sh
npx cf auth login
npm run deploy -- --secrets-file .dev.vars
```

After that, `npm run deploy` is enough, because Cloudflare keeps the keys. The optional backup key has to be added separately, once the Worker exists. Deploy again afterwards:

```sh
npx cf workers secrets update VISUAL_CROSSING_API_KEY --worker wtfwl
```

Use a custom domain: Cloudflare doesn't cache forecasts on `workers.dev` addresses.

## API

Other apps can use these too. Installed apps can't be forced to update, so only ever add fields. Anything else needs a `/v2`. The exact formats are in `app/types.ts`.

| Request | Returns |
|---|---|
| `GET /v1/weather?lat=&lon=&units=us\|si` | Current weather, a summary of the week, and each day. Cached for 15 minutes. Show the `attribution` it returns. |
| `GET /v1/places?q=&session=` | Places matching a search |
| `GET /v1/places/:id?session=` | A place's coordinates |

Use a new random `session` (a UUID works) for each search, and the same one for the lookup that ends it. Google bills them together.

Errors look like `{ "error": { "code": "invalid_location", "message": "..." } }`.
