import { useFetcher } from "react-router";

import type { Units } from "~/types";

export const UnitsSwitch = ({ units }: { units: Units }) => {
  const fetcher = useFetcher();

  return (
    <fetcher.Form method="post" action="/units">
      <button name="units" value={units === "us" ? "si" : "us"}>
        {units === "us" ? "Give me celsius" : "Give me freedom units"}
      </button>
    </fetcher.Form>
  );
};
