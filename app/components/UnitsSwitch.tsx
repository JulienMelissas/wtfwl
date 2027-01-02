import { useState } from "react";
import { useFetcher } from "react-router";

import type { action } from "~/routes/units";
import type { Units } from "~/types";

export const UnitsSwitch = ({ units }: { units: Units }) => {
  const fetcher = useFetcher<typeof action>();
  const [offline, setOffline] = useState(false);
  // The units were saved, but the weather in them didn't load
  const failed = fetcher.state === "idle" && fetcher.data && fetcher.data !== units;

  return (
    <fetcher.Form
      method="post"
      action="/units"
      onSubmit={(event) => {
        setOffline(!navigator.onLine);
        // Without a connection, React Router would replace the page with the browser's error
        if (!navigator.onLine) event.preventDefault();
      }}
    >
      <button name="units" value={units === "us" ? "si" : "us"}>
        {units === "us" ? "Give me celsius" : "Give me freedom units"}
      </button>
      <div role="status">{(offline || failed) && "Switching is fucked right now."}</div>
    </fetcher.Form>
  );
};
