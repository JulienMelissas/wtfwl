import type { Units } from "~/types";

export function getUnits(request: Request): Units {
  return /(?:^|;\s*)units=si(?:;|$)/.test(request.headers.get("Cookie") ?? "") ? "si" : "us";
}
