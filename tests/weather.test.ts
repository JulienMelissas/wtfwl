import { afterEach, beforeEach, expect, test, vi, type MockInstance } from "vitest";

import type { KVNamespace } from "@cloudflare/workers-types";

import { cloudflareContext, type Env } from "~/context";
import { loader as pageLoader, shouldRevalidate } from "~/routes/weather";
import { respond } from "~/server/api";
import { getWeather, parseCoordinate } from "~/server/weather";
import type { WeatherResponse } from "~/types";

import { load } from "./helpers";

// Trimmed from the example in Pirate Weather's documentation.
const PIRATE = {
  timezone: "America/Toronto",
  currently: { summary: "Flurries", temperature: -5.9 },
  daily: {
    summary: "Light snow today, with highs reaching -3°C on Saturday.",
    data: [
      {
        time: 1798088400, // midnight on Dec 24 in Toronto
        summary: "Light snow until night.",
        temperatureHigh: -4.15,
        temperatureLow: -8.15,
      },
    ],
  },
};

type Reply = () => Response | Promise<Response>;
const down: Reply = () => new Response("nope", { status: 500 });
let pirate: Reply;
let upstream: MockInstance<typeof fetch>;
let logged: MockInstance<typeof console.error>;

beforeEach(() => {
  pirate = () => Response.json(PIRATE);
  upstream = vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
    const { hostname } = new URL(input instanceof Request ? input.url : input);
    if (hostname === "api.pirateweather.net") return pirate();
    throw new Error(`Unexpected request to ${hostname}`);
  });
  logged = vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

/** Gets the weather for the query in a path, with errors as responses. */
const get = (path: string, options?: { env?: Partial<Env>; ip?: string }) =>
  load(({ context, request }) => respond(async () => {
    const params = new URL(request.url).searchParams;
    const query = {
      latitude: parseCoordinate(params.get("lat") ?? "", 90, "lat"),
      longitude: parseCoordinate(params.get("lon") ?? "", 180, "lon"),
      units: params.get("units") === "si" ? "si" as const : "us" as const,
    };
    return Response.json(await getWeather(query, request, context.get(cloudflareContext)));
  }), path, options);
const upstreamUrls = () => upstream.mock.calls.map(([input]) => String(input));

test("returns the forecast from Pirate Weather", async () => {
  const response = await get("/?lat=48.38&lon=-89.25&units=si");

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({
    units: "si",
    current: { temperature: -5.9, summary: "Flurries" },
    week: { summary: "Light snow today, with highs reaching -3°C on Saturday." },
    days: [{ date: "2026-12-24", summary: "Light snow until night.", high: -4.15, low: -8.15 }],
    fetchedAt: expect.any(String),
  });
  expect(upstreamUrls()).toEqual([
    "https://api.pirateweather.net/forecast/pirate-key/48.38,-89.25?units=si&exclude=minutely%2Chourly%2Calerts",
  ]);
});

test("uses the date at the location, not in UTC", async () => {
  // Midnight on Dec 25 in Tokyo is still Dec 24 in UTC.
  const day = { ...PIRATE.daily.data[0], time: Date.parse("2026-12-24T15:00:00Z") / 1000 };
  pirate = () =>
    Response.json({ ...PIRATE, timezone: "Asia/Tokyo", daily: { ...PIRATE.daily, data: [day] } });

  const body = await (await get("/?lat=35.68&lon=139.69")).json() as WeatherResponse;
  expect(body.days[0]?.date).toBe("2026-12-25");
});

test.each<[string, number, Reply]>([
  ["errors", 10, down],
  ["is unreachable", 11, () => Promise.reject(new Error("timed out"))],
  ["has no weekly summary", 12, () => Response.json({ ...PIRATE, daily: { data: PIRATE.daily.data } })],
  [
    "has no temperature",
    13,
    () => Response.json({ ...PIRATE, currently: { summary: "Clear", temperature: -999 } }),
  ],
])("returns 502 without leaking the key when Pirate Weather %s", async (_, latitude, reply) => {
  pirate = reply;
  const response = await get(`/?lat=${latitude}&lon=20`);

  expect(response.status).toBe(502);
  expect(response.headers.get("Cache-Control")).toBe("no-store");
  expect(await response.json()).toMatchObject({ error: { code: "weather_unavailable" } });
  expect(logged).toHaveBeenCalledTimes(1);
  expect(JSON.stringify(logged.mock.calls)).not.toContain("pirate-key");
});

test("leaves out days with missing values", async () => {
  const [day] = PIRATE.daily.data;
  const days = [day, { ...day, temperatureLow: -999 }, { ...day, summary: undefined }];
  pirate = () => Response.json({ ...PIRATE, daily: { ...PIRATE.daily, data: days } });

  const body = await (await get("/?lat=14&lon=20")).json() as WeatherResponse;
  expect(body.days).toHaveLength(1);
});

test("reuses a forecast for nearby requests, but not for other units", async () => {
  await get("/?lat=30.001&lon=30.001");
  await get("/?lat=30.004&lon=29.998");
  expect(upstream).toHaveBeenCalledTimes(1);

  await get("/?lat=30&lon=30&units=si");
  expect(upstream).toHaveBeenCalledTimes(2);
});

test("refreshes after 15 minutes, and serves the old forecast if that fails", async () => {
  const path = "/?lat=31&lon=31";
  await get(path);
  vi.setSystemTime(Date.now() + 16 * 60 * 1000);

  pirate = down;
  const stale = await get(path);
  expect(stale.status).toBe(200);
  expect(await stale.json()).toMatchObject({ current: { summary: "Flurries" } });

  pirate = () => Response.json({ ...PIRATE, currently: { summary: "Clear", temperature: 1 } });
  expect(await (await get(path)).json()).toMatchObject({ current: { summary: "Clear" } });
});

test("still works when the cache doesn't", async () => {
  const fail = () => Promise.reject(new Error("limit exceeded"));
  const env = { WEATHER_CACHE: { get: fail, put: fail } as unknown as KVNamespace };
  expect((await get("/?lat=35&lon=35", { env })).status).toBe(200);
  expect(logged).toHaveBeenCalledTimes(2);
});

test("returns 502 when there is no key", async () => {
  expect((await get("/?lat=34&lon=34", { env: { PIRATE_WEATHER_API_KEY: undefined } })).status).toBe(502);
  expect(logged.mock.calls).toEqual([["Pirate Weather failed: PIRATE_WEATHER_API_KEY is not set"]]);
});

test("limits uncached requests per IP address", async () => {
  const statuses: number[] = [];
  for (let i = 0; i < 11; i++) {
    statuses.push((await get(`/?lat=${-i - 1}&lon=40`, { ip: "10.9.9.9" })).status);
  }
  expect(statuses.filter((status) => status === 200)).toHaveLength(10);
  expect(statuses.at(-1)).toBe(429);
  // Cached forecasts still work.
  expect((await get("/?lat=-1&lon=40", { ip: "10.9.9.9" })).status).toBe(200);
});

test.each([
  "",
  "?lat=1",
  "?lat=&lon=1",
  "?lat=abc&lon=1",
  "?lat=91&lon=1",
  "?lat=1&lon=-181",
  "?lat=NaN&lon=1",
])("rejects the query %j", async (query) => {
  expect((await get(`/${query}`)).status).toBe(400);
  expect(upstream).not.toHaveBeenCalled();
});

const page = (latitude: string, longitude: string, headers?: HeadersInit) =>
  load(pageLoader, `/${latitude}/${longitude}`, { params: { latitude, longitude }, headers });

test("loads the weather for a page", async () => {
  expect(await page("50", "50")).toMatchObject({ units: "us", current: { summary: "Flurries" } });
});

test.each([
  ["units=si", "si"],
  ["a=b; units=si; c=d", "si"],
  ["units=us", "us"],
  ["units=nope", "us"],
  ["xunits=si", "us"],
])("reads the units from the cookie %j", async (Cookie, units) => {
  expect(await page("51", "51", { Cookie })).toMatchObject({ units });
});

test("shows a 404 page for a bad location, and a 502 page when the weather is down", async () => {
  await expect(page("foo", "bar")).rejects.toMatchObject({ init: { status: 404 } });
  pirate = down;
  await expect(page("52", "52")).rejects.toMatchObject({ init: { status: 502 } });
});

test.each([
  ["refreshes the same page", "/1/2", "/1/2", undefined, true],
  ["keeps the weather between screens", "/1/2", "/1/2/forecast", undefined, false],
  ["loads another location", "/1/2", "/3/4", undefined, true],
  ["loads again after the units change", "/1/2", "/1/2", "POST", true],
] as const)("%s", (_, from, to, formMethod, expected) => {
  const [currentUrl, nextUrl] = [from, to].map((path) => new URL(path, "https://example.com"));
  const [currentParams, nextParams] = [from, to].map((path) => {
    const [, latitude, longitude] = path.split("/");
    return { latitude, longitude };
  });
  expect(shouldRevalidate({
    currentUrl, nextUrl, currentParams, nextParams, formMethod, defaultShouldRevalidate: true,
  })).toBe(expected);
});
