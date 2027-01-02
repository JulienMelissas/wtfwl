import { expect, test } from "vitest";

import { action } from "~/routes/units";
import { getUnits } from "~/units";

const submit = (headers: HeadersInit) =>
  action({
    request: new Request("https://example.com/units", {
      method: "POST",
      headers,
      body: new URLSearchParams({ units: "si" }),
    }),
  } as Parameters<typeof action>[0]);

test("remembers the units", async () => {
  const result = await submit({ Accept: "*/*" });
  expect(result).toMatchObject({ data: "si" });
  expect(new Headers(result instanceof Response ? {} : result.init?.headers).get("Set-Cookie")).toMatch(/^units=si; /);
});

test.each([
  ["https://example.com/35.60/-82.55/forecast", "/35.60/-82.55/forecast"],
  ["https://evil.example/35.60/-82.55", "/"],
  ["https://example.com//evil.example", "/evil.example"],
  ["", "/"],
])("without JavaScript, goes from %j back to %s", async (Referer, path) => {
  const response = await submit({ Accept: "text/html,*/*", Referer }) as Response;
  expect(response.status).toBe(303);
  expect(response.headers.get("Location")).toBe(path);
  expect(response.headers.get("Set-Cookie")).toMatch(/^units=si; /);
});

test.each([
  ["US", "", "us"],
  ["PR", "", "us"],
  ["CA", "", "si"],
  ["GB", "", "si"],
  [undefined, "", "us"],
  ["GB", "units=us", "us"],
  ["US", "units=si", "si"],
] as const)("in %s with the cookie %j, uses %s", (country, Cookie, units) => {
  const request = new Request("https://example.com/", { headers: { Cookie } });
  expect(getUnits(request, { country })).toBe(units);
});
