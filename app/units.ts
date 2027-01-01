import type { Cloudflare } from "~/context";
import type { Units } from "~/types";

/** The US and its territories, and the few other countries that use Fahrenheit. */
const FAHRENHEIT = ["US", "AS", "GU", "MP", "PR", "UM", "VI", "BS", "BZ", "FM", "KY", "LR", "MH", "PW"];

/** What the visitor picked, or else what their country uses. */
export function getUnits(request: Request, cf: Cloudflare["cf"]): Units {
  const picked = /(?:^|;\s*)units=(us|si)(?:;|$)/.exec(request.headers.get("Cookie") ?? "")?.[1];
  if (picked) return picked as Units;
  return !cf?.country || FAHRENHEIT.includes(cf.country) ? "us" : "si";
}
