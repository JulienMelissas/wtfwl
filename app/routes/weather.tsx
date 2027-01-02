import { useEffect, useState } from "react";
import { data, isRouteErrorResponse, Link, Outlet, PrefetchPageLinks, useRouteLoaderData } from "react-router";
import type { ShouldRevalidateFunctionArgs } from "react-router";

import { cloudflareContext } from "~/context";
import { Fucked } from "~/components/Fucked";
import { ApiError } from "~/server/api";
import { getWeather, parseCoordinate } from "~/server/weather";
import { getUnits } from "~/units";

import type { Route } from "./+types/weather";

/** Loads the weather for all of the screens below it. */
export const loader = async ({ context, params, request }: Route.LoaderArgs) => {
  const cloudflare = context.get(cloudflareContext);
  try {
    const query = {
      latitude: parseCoordinate(params.latitude, 90, "latitude"),
      longitude: parseCoordinate(params.longitude, 180, "longitude"),
      units: getUnits(request, cloudflare.cf),
    };
    return await getWeather(query, request, cloudflare);
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    // Not a real location, so not a real page
    throw data(null, { status: error.status === 400 ? 404 : error.status });
  }
};

/** Moving between the screens keeps the weather that's already there. */
export const shouldRevalidate = ({
  currentParams, nextParams, formMethod, defaultShouldRevalidate,
}: ShouldRevalidateFunctionArgs) =>
  !formMethod && currentParams.latitude === nextParams.latitude && currentParams.longitude === nextParams.longitude
    ? false
    : defaultShouldRevalidate;

export function useWeather() {
  return useRouteLoaderData<typeof loader>("routes/weather")!;
}

export default function Weather({ params }: Route.ComponentProps) {
  const path = `/${params.latitude}/${params.longitude}`;
  // In the server's HTML, these links would load the weather again too
  const [loaded, setLoaded] = useState(false);
  useEffect(() => setLoaded(true), []);

  return (
    <>
      <Outlet />
      {/* Loads the other screens' code, so they still open if the connection drops */}
      {loaded && ["", "/forecast", "/play-by-play"].map((screen) => <PrefetchPageLinks key={screen} page={path + screen} />)}
    </>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  if (isRouteErrorResponse(error) && error.status === 404) return <Fucked />;

  return (
    <>
      <h1>The fucking weather is broken.</h1>
      <footer>
        <p className="small"><a href="">Try again.</a></p>
        <p className="small"><Link to="/">I moved.</Link></p>
      </footer>
    </>
  );
}
