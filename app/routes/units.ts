import { data } from "react-router";

import type { Route } from "./+types/units";

/** Remembers the units. React Router then reloads the page's weather by itself. */
export const action = async ({ request }: Route.ActionArgs) => {
  const units = (await request.formData()).get("units") === "si" ? "si" : "us";
  return data(null, {
    headers: { "Set-Cookie": `units=${units}; Path=/; Max-Age=31536000; SameSite=Lax; Secure; HttpOnly` },
  });
};
