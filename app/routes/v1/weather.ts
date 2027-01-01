import { cloudflareContext } from "~/context";
import { respond } from "~/server/api";
import { getWeather, parseQuery } from "~/server/weather";

import type { Route } from "./+types/weather";

/** GET /v1/weather?lat=&lon=&units=us|si */
export const loader = ({ context, request }: Route.LoaderArgs) =>
  respond(async () => {
    const query = parseQuery(new URL(request.url).searchParams);
    const { weather, maxAge } = await getWeather(query, request, context.get(cloudflareContext));
    return Response.json(weather, { headers: { "Cache-Control": `private, max-age=${maxAge}` } });
  });
