import { afterEach, beforeEach, expect, test, vi, type MockInstance } from "vitest";

import { loader as placeLoader } from "~/routes/v1/place";
import { loader as searchLoader } from "~/routes/v1/places";

import { load as loadFrom } from "./helpers";

const load: typeof loadFrom = (loader, path, options) =>
  loadFrom(loader, path, { headers: { "Sec-Fetch-Site": "same-origin" }, ...options });

let google: MockInstance<typeof fetch>;
let logged: MockInstance<typeof console.error>;

beforeEach(() => {
  google = vi.spyOn(globalThis, "fetch");
  logged = vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => vi.restoreAllMocks());

const googleReturns = (body: unknown, status = 200) =>
  google.mockImplementation(async () => Response.json(body, { status }));

const suggestion = (placeId: string, main: string, secondary?: string) => ({
  placePrediction: {
    placeId,
    structuredFormat: { mainText: { text: main }, secondaryText: secondary && { text: secondary } },
  },
});

test("returns suggestions", async () => {
  googleReturns({ suggestions: [suggestion("a1", "Asheville", "NC, USA"), suggestion("b2", "Singapore")] });
  const response = await load(searchLoader, "/v1/places?q=%20ashe%20&session=abc-123");

  expect(await response.json()).toEqual({
    places: [
      { id: "a1", name: "Asheville", detail: "NC, USA" },
      { id: "b2", name: "Singapore", detail: "" },
    ],
  });
  // Google doesn't allow caching these
  expect(response.headers.get("Cache-Control")).toBe("no-store");

  const [url, init] = google.mock.calls[0];
  expect(url).toBe("https://places.googleapis.com/v1/places:autocomplete");
  expect(JSON.parse(init?.body as string)).toEqual({ input: "ashe", sessionToken: "abc-123" });
  expect(init?.headers).toMatchObject({ "X-Goog-Api-Key": "places-key" });
});

test("favors places near the visitor", async () => {
  googleReturns({});
  await load(searchLoader, "/v1/places?q=ashe", { cf: { latitude: "35.5951", longitude: "-82.5515" } });
  expect(JSON.parse(google.mock.calls[0][1]?.body as string).locationBias).toEqual({
    circle: { center: { latitude: 35.6, longitude: -82.6 }, radius: 50_000 },
  });
});

test("returns an empty list when nothing matches", async () => {
  googleReturns({});
  expect(await (await load(searchLoader, "/v1/places?q=zzzz")).json()).toEqual({ places: [] });
});

test("returns a place's coordinates", async () => {
  googleReturns({ location: { latitude: 35.59, longitude: -82.55 } });
  const response = await load(placeLoader, "/v1/places/a1?session=abc", { params: { placeId: "a1" } });

  expect(await response.json()).toEqual({ latitude: 35.59, longitude: -82.55 });
  expect(google.mock.calls[0][0]).toBe("https://places.googleapis.com/v1/places/a1?sessionToken=abc");
});

test.each(["", "?q=a", `?q=${"a".repeat(101)}`, "?q=ashe&session=no%20spaces"])(
  "rejects /v1/places%s",
  async (query) => {
    expect((await load(searchLoader, `/v1/places${query}`)).status).toBe(400);
    expect(google).not.toHaveBeenCalled();
  }
);

test("rejects place IDs that would change the Google URL", async () => {
  const response = await load(placeLoader, "/v1/places/x", { params: { placeId: "../evil?x" } });
  expect(response.status).toBe(400);
  expect(google).not.toHaveBeenCalled();
});

test("returns 502 without leaking the key when Google fails or there is no key", async () => {
  googleReturns({ error: "denied" }, 403);
  const failed = await load(searchLoader, "/v1/places?q=ashe");
  expect(failed.status).toBe(502);
  expect(await failed.json()).toMatchObject({ error: { code: "places_unavailable" } });
  expect(logged.mock.calls).toEqual([["Google Places failed: HTTP 403"]]);

  const noKey = await load(searchLoader, "/v1/places?q=ashe", { env: { GOOGLE_PLACES_API_KEY: undefined } });
  expect(noKey.status).toBe(502);
  expect(google).toHaveBeenCalledTimes(1);
});

test.each<[Record<string, string>, number]>([
  [{ "Sec-Fetch-Site": "same-origin" }, 200],
  [{ Referer: "https://example.com/" }, 200],
  [{}, 403],
  [{ "Sec-Fetch-Site": "none" }, 403],
  [{ "Sec-Fetch-Site": "cross-site", Referer: "https://example.com/" }, 403],
  [{ Referer: "https://evil.example/" }, 403],
])("with the headers %j, returns %i", async (headers, status) => {
  googleReturns({ location: { latitude: 1, longitude: 2 } });
  expect((await load(searchLoader, "/v1/places?q=ashe", { headers })).status).toBe(status);
  expect((await load(placeLoader, "/v1/places/a1", { params: { placeId: "a1" }, headers })).status).toBe(status);
  expect(google).toHaveBeenCalledTimes(status === 200 ? 2 : 0);
});

test("limits requests per IP address", async () => {
  googleReturns({});
  const statuses: number[] = [];
  for (let i = 0; i < 31; i++) {
    statuses.push((await load(searchLoader, "/v1/places?q=ashe", { ip: "10.9.9.9" })).status);
  }
  expect(statuses.filter((status) => status === 200)).toHaveLength(30);
  expect(statuses.at(-1)).toBe(429);
});
