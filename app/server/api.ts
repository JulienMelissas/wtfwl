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

export async function limitRequests(limiter: RateLimit, request: Request) {
  const { success } = await limiter.limit({
    key: request.headers.get("CF-Connecting-IP") ?? "unknown",
  });
  if (!success) throw new ApiError(429, "rate_limited", "Too many requests. Try again in a minute.");
}
