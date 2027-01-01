import { env as testEnv } from "cloudflare:workers";
import { RouterContextProvider } from "react-router";

import { cloudflareContext, type Cloudflare, type Env } from "~/context";

interface Options {
  env?: Partial<Env>;
  headers?: HeadersInit;
  ip?: string;
  cf?: Cloudflare["cf"];
}

// Tests share a cache and rate limiters, so each request gets its own IP address by default.
let requests = 0;

/** Calls a route's loader like the Worker does, and waits for its background work. */
export async function load<T>(
  loader: (args: any) => Promise<T> | T,
  path: string,
  { params = {}, env, headers, ip, cf }: Options & { params?: Record<string, string> } = {}
): Promise<T> {
  const background: Promise<unknown>[] = [];
  const context = new RouterContextProvider();
  context.set(cloudflareContext, {
    env: { ...testEnv, ...env },
    ctx: { waitUntil: (promise) => void background.push(promise) },
    cf,
  });
  const request = new Request(`https://example.com${path}`, { headers });
  request.headers.set("CF-Connecting-IP", ip ?? `10.0.${++requests >> 8}.${requests & 255}`);

  try {
    return await loader({ context, params, request });
  } finally {
    await Promise.all(background);
  }
}
