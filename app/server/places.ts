import { ApiError, limitRequests, requireOwnSite } from "./api";
import { getJson, number, text } from "./http";
import type { Cloudflare, Env } from "~/context";
import type { PlaceResponse, PlacesResponse } from "~/types";

// https://developers.google.com/maps/documentation/places/web-service/place-autocomplete
// Google doesn't allow caching these results.
const API = "https://places.googleapis.com/v1";

/** Google bills a search and the lookup that ends it together if they share a session. */
function parseSession(params: URLSearchParams): string | undefined {
  const session = params.get("session") ?? undefined;
  if (session !== undefined && !/^[\w-]{1,36}$/.test(session)) {
    throw new ApiError(400, "invalid_session", "session must be up to 36 letters, numbers, - or _.");
  }
  return session;
}

/** Without this, Google favors places near Cloudflare's server. Rounded to about 10 km. */
function nearVisitor(cf: Cloudflare["cf"]) {
  if (!cf?.latitude || !cf.longitude) return undefined;
  const round = (value: string) => Math.round(Number(value) * 10) / 10;
  const center = { latitude: round(cf.latitude), longitude: round(cf.longitude) };
  return { circle: { center, radius: 50_000 } };
}

export async function searchPlaces(request: Request, { env, cf }: Cloudflare): Promise<PlacesResponse> {
  const params = new URL(request.url).searchParams;
  const input = params.get("q")?.trim() ?? "";
  if (input.length < 2 || input.length > 100) {
    throw new ApiError(400, "invalid_query", "q must be 2 to 100 characters.");
  }
  const sessionToken = parseSession(params);

  const data = await callGoogle(request, env, `${API}/places:autocomplete`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-FieldMask":
        "suggestions.placePrediction.placeId,suggestions.placePrediction.structuredFormat",
    },
    body: JSON.stringify({ input, sessionToken, locationBias: nearVisitor(cf) }),
  });

  // Google leaves out `suggestions` when nothing matches
  return {
    places: (data.suggestions ?? []).map(({ placePrediction: place }: any) => ({
      id: text(place?.placeId, "place ID"),
      name: text(place.structuredFormat?.mainText?.text, "place name"),
      detail: place.structuredFormat.secondaryText?.text ?? "",
    })),
  };
}

export async function getPlace(placeId: string, request: Request, env: Env): Promise<PlaceResponse> {
  if (!/^[\w-]{1,500}$/.test(placeId)) {
    throw new ApiError(400, "invalid_place", "That isn't a place ID.");
  }
  const url = new URL(`${API}/places/${placeId}`);
  const sessionToken = parseSession(new URL(request.url).searchParams);
  if (sessionToken) url.searchParams.set("sessionToken", sessionToken);

  const { location } = await callGoogle(request, env, url.href, {
    headers: { "X-Goog-FieldMask": "location" },
  });

  return {
    latitude: number(location?.latitude, "latitude"),
    longitude: number(location?.longitude, "longitude"),
  };
}

async function callGoogle(request: Request, env: Env, url: string, init: RequestInit) {
  requireOwnSite(request);
  await limitRequests(env.PLACES_LIMIT, request);

  try {
    if (!env.GOOGLE_PLACES_API_KEY) throw new Error("GOOGLE_PLACES_API_KEY is not set");
    return await getJson(url, {
      ...init,
      headers: { ...init.headers, "X-Goog-Api-Key": env.GOOGLE_PLACES_API_KEY },
    });
  } catch (error) {
    console.error(`Google Places failed: ${error instanceof Error ? error.message : "unknown error"}`);
    throw new ApiError(502, "places_unavailable", "Place search is unavailable right now.");
  }
}
