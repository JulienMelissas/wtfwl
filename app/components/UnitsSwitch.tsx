import { useFetcher } from "react-router";

import type { Units } from "~/types";

export const UnitsSwitch = ({ units }: { units: Units }) => {
  const fetcher = useFetcher();

  return (
    <fetcher.Form method="post" action="/units">
      <button name="units" value={units === "us" ? "si" : "us"}>
        {units === "us" ? "I speak Celsius." : "I speak Fahrenheit."}
      </button>
    </fetcher.Form>
  );
};
