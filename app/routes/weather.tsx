import { useEffect, useState } from "react";
import { data, isRouteErrorResponse, Link, Outlet, PrefetchPageLinks, useRevalidator, useRouteLoaderData } from "react-router";
import type { ShouldRevalidateFunctionArgs } from "react-router";

import { cloudflareContext } from "~/context";
import { Fucked } from "~/components/Fucked";
import { ApiError } from "~/server/api";
import { getWeather, parseCoordinate } from "~/server/weather";
import type { WeatherResponse } from "~/types";
import { getUnits } from "~/units";

import type { Route } from "./+types/weather";

const CHECK_MS = 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;
/** How old the weather on an open page gets before it loads again. */
const REFRESH_MS = HOUR_MS;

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

/** What's on screen. Only the browser sets this, because the server shares it between visitors. */
let shown: { path: string; weather: WeatherResponse } | undefined;

const weatherPath = ({ latitude, longitude }: Route.ComponentProps["params"]) => `/${latitude}/${longitude}`;

/** Old weather beats an error, such as when a phone wakes up before its connection does. */
export const clientLoader = async ({ params, serverLoader }: Route.ClientLoaderArgs) => {
  try {
    return await serverLoader();
  } catch (error) {
    if (shown?.path === weatherPath(params)) return shown.weather;
    throw error;
  }
};

/** Moving between the screens keeps the weather that's already there. A refresh stays on the same URL. */
export const shouldRevalidate = ({
  currentUrl, nextUrl, currentParams, nextParams, formMethod, defaultShouldRevalidate,
}: ShouldRevalidateFunctionArgs) =>
  !formMethod && currentUrl.pathname !== nextUrl.pathname
    && currentParams.latitude === nextParams.latitude && currentParams.longitude === nextParams.longitude
    ? false
    : defaultShouldRevalidate;

export function useWeather() {
  return useRouteLoaderData<typeof loader>("routes/weather")!;
}

export default function Weather({ params, loaderData: weather }: Route.ComponentProps) {
  const path = weatherPath(params);
  const { revalidate, state } = useRevalidator();
  // In the server's HTML, these links would load the weather again too
  const [loaded, setLoaded] = useState(false);
  useEffect(() => setLoaded(true), []);

  useEffect(() => {
    shown = { path, weather };
    const refresh = () => {
      const age = Date.now() - Date.parse(weather.fetchedAt);
      if (document.visibilityState === "visible" && age >= REFRESH_MS) revalidate();
    };
    const timer = setInterval(refresh, CHECK_MS);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      shown = undefined;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [path, weather, revalidate]);

  // Only changes once a refresh is over, so it doesn't flash while one is loading
  const [hoursOld, setHoursOld] = useState(0);
  useEffect(() => {
    if (state === "idle") setHoursOld(Math.floor((Date.now() - Date.parse(weather.fetchedAt)) / HOUR_MS));
  }, [state, weather]);

  return (
    <>
      {hoursOld > 0 && <p className="small">This is {hoursOld} fucking {hoursOld === 1 ? "hour" : "hours"} old.</p>}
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
