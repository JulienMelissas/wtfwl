import type { RateLimit } from "@cloudflare/workers-types";

import type { ErrorResponse } from "~/types";

export class ApiError extends Error {
  constructor(readonly status: number, readonly code: string, message: string) {
    super(message);
  }
}

/** Answers an API request, and turns anything thrown into a JSON error. */
export async function respond(getResponse: () => Promise<Response>): Promise<Response> {
  try {
    return await getResponse();
  } catch (error) {
    if (!(error instanceof ApiError)) console.error(error);
    const { status, code, message } =
      error instanceof ApiError ? error : new ApiError(500, "internal", "Something broke.");
    const body: ErrorResponse = { error: { code, message } };
    return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
  }
}

/** Turns away other sites and simple scripts. Headers can be faked, so the limits still matter. */
export function requireOwnSite(request: Request) {
  const site = request.headers.get("Sec-Fetch-Site");
  // Browsers from before 2023 may not send it
  const isOwn = site
    ? site === "same-origin"
    : URL.parse(request.headers.get("Referer") ?? "")?.origin === new URL(request.url).origin;
  if (!isOwn) throw new ApiError(403, "forbidden", "This is only for the site itself.");
}

export async function limitRequests(limiter: RateLimit, request: Request) {
  const { success } = await limiter.limit({
    key: request.headers.get("CF-Connecting-IP") ?? "unknown",
  });
  if (!success) throw new ApiError(429, "rate_limited", "Too many requests. Try again in a minute.");
}
