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

Cloudflare builds this from GitHub. Pushing to `master` deploys the site, and pushing to any other branch deploys a preview, linked from its pull request. To set that up, create a Worker named `wtfwl` from this repo in the Cloudflare dashboard, with these build settings:

| Setting | Value |
|---|---|
| Build command | Leave empty, the other commands build the site |
| Deploy command | `npm run deploy` |
| Preview command | `npx cf previews deploy` |

Then add the API keys above as secrets in the Worker's **Settings > Variables and Secrets**, for both Production and Previews Base. Previews copy the Previews Base keys when they're created, so later changes only reach new ones.

The Worker's own settings are in `cloudflare.config.ts`. To deploy from your computer instead with [`cf`](https://developers.cloudflare.com/cf/), Cloudflare's CLI, and the keys from your `.dev.vars`:

```sh
npx cf auth login
npm run deploy -- --secrets-file .dev.vars
```

Turn on **Always Use HTTPS** for the domain, under **SSL/TLS > Edge Certificates**. Search, location and the units setting need it.

Forecasts are cached in Workers KV. Production and previews each have their own namespace, set in `cloudflare.config.ts`.

## API

Other apps can use these too. Installed apps can't be forced to update, so only ever add fields. Anything else needs a `/v2`. The exact formats are in `app/types.ts`.

| Request | Returns |
|---|---|
| `GET /v1/weather?lat=&lon=&units=us\|si` | Current weather, a summary of the week, and each day. Cached for 15 minutes. Show the `attribution` it returns. |
| `GET /v1/places?q=&session=` | Places matching a search |
| `GET /v1/places/:id?session=` | A place's coordinates |

Use a new random `session` (a UUID works) for each search, and the same one for the lookup that ends it. Google bills them together.

Errors look like `{ "error": { "code": "invalid_location", "message": "..." } }`.
