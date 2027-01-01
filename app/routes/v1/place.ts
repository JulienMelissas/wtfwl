import { cloudflareContext } from "~/context";
import { respond } from "~/server/api";
import { getPlace } from "~/server/places";

import type { Route } from "./+types/place";

/** GET /v1/places/:placeId?session= */
export const loader = ({ context, params, request }: Route.LoaderArgs) =>
  respond(async () =>
    Response.json(await getPlace(params.placeId, request, context.get(cloudflareContext).env), {
      headers: { "Cache-Control": "no-store" },
    })
  );
