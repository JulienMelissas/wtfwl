# What The Fuck Is The Weather Like?

Tells you what the fucking weather is like: right now, this week, and day by day. Search for a place or let it find you. Lives at [whatthefuckistheweatherlike.com](https://whatthefuckistheweatherlike.com).

Built with [React Router](https://reactrouter.com), [Pirate Weather](https://pirateweather.net), [Google Places](https://developers.google.com/maps/documentation/places/web-service/op-overview) and [Cloudflare Workers](https://developers.cloudflare.com/workers/).

## Development

You need Node 22.22+.

```sh
cp .dev.vars.example .dev.vars # then add your API keys
npm install
npm run dev
```

Before pushing, run `npm run lint`, `npm run typecheck` and `npm test`. To try the production build locally, run `npm start`.
