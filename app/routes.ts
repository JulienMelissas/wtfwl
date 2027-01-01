import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
  index("routes/index.tsx"),
  route(":latitude/:longitude", "routes/weather.tsx", [
    index("routes/current.tsx"),
    route("forecast", "routes/forecast.tsx"),
    route("play-by-play", "routes/play-by-play.tsx"),
  ]),
  route("units", "routes/units.ts"),

  // The public API. Apps depend on it, see README.md before changing anything.
  route("v1/weather", "routes/v1/weather.ts"),
  route("v1/places", "routes/v1/places.ts"),
  route("v1/places/:placeId", "routes/v1/place.ts"),
  // Just "v1/*" would lose to ":latitude/:longitude"
  route("v1/:path/*", "routes/v1/$.ts"),

  route("*", "routes/$.tsx"),
] satisfies RouteConfig;
