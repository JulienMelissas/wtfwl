import { cloudflareContext } from "~/context";
import { respond } from "~/server/api";
import { searchPlaces } from "~/server/places";

import type { Route } from "./+types/places";

/** GET /v1/places?q=&session= */
export const loader = ({ context, request }: Route.LoaderArgs) =>
  respond(async () =>
    Response.json(await searchPlaces(request, context.get(cloudflareContext).env), {
      headers: { "Cache-Control": "no-store" },
    })
  );
