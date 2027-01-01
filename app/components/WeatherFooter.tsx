import type { ReactNode } from "react";
import { Link, useFetcher } from "react-router";

import { useWeather } from "~/routes/weather";

/** The links under every weather screen. Children are the ones specific to it. */
export const WeatherFooter = ({ children }: { children: ReactNode }) => {
  const { units } = useWeather();
  const fetcher = useFetcher();

  return (
    <footer>
      {children}
      <fetcher.Form method="post" action="/units" className="small">
        <button name="units" value={units === "us" ? "si" : "us"}>
          {units === "us" ? "I speak Celsius." : "I speak Fahrenheit."}
        </button>
      </fetcher.Form>
      <p className="small"><Link to="/">I moved.</Link></p>
    </footer>
  );
};
