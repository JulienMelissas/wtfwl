import { data, isRouteErrorResponse, Link, Outlet, useRouteLoaderData } from "react-router";

import { cloudflareContext } from "~/context";
import { Fucked } from "~/components/Fucked";
import { ApiError } from "~/server/api";
import { getWeather, parseQuery } from "~/server/weather";
import { getUnits } from "~/units";

import type { Route } from "./+types/weather";

/** Loads the weather for all of the screens below it. */
export const loader = async ({ context, params, request }: Route.LoaderArgs) => {
  try {
    const query = parseQuery(
      new URLSearchParams({ lat: params.latitude, lon: params.longitude, units: getUnits(request) })
    );
    return (await getWeather(query, request, context.get(cloudflareContext))).weather;
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    // Not a real location, so not a real page
    throw data(null, { status: error.status === 400 ? 404 : error.status });
  }
};

export function useWeather() {
  return useRouteLoaderData<typeof loader>("routes/weather")!;
}

export default function Weather() {
  return <Outlet />;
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
