import { data, redirect } from "react-router";

import type { Route } from "./+types/units";

/** Remembers the units. React Router then reloads the page's weather by itself. */
export const action = async ({ request }: Route.ActionArgs) => {
  const units = (await request.formData()).get("units") === "si" ? "si" : "us";
  const headers = { "Set-Cookie": `units=${units}; Path=/; Max-Age=31536000; SameSite=Lax; Secure; HttpOnly` };

  // Before the JavaScript loads, the browser submits the form itself and needs a page to show
  if (request.headers.get("Accept")?.includes("text/html")) {
    return redirect(previousPath(request), { status: 303, headers });
  }
  return data(units, { headers });
};

/** Only ever a path on this site. */
function previousPath(request: Request): string {
  const referrer = URL.parse(request.headers.get("Referer") ?? "");
  return referrer?.origin === new URL(request.url).origin ? referrer.pathname.replace(/^\/+/, "/") : "/";
}
