import { createExecutionContext, waitOnExecutionContext } from 'cloudflare:test'
import { env as testEnv } from 'cloudflare:workers'
import { afterEach, beforeEach, expect, test, vi, type MockInstance } from 'vitest'
import worker from '../src/index'
import type { Env, WeatherResponse } from '../src/types'

const env = testEnv as unknown as Env

// Trimmed from the examples in each provider's documentation.
const PIRATE = {
  timezone: 'America/Toronto',
  currently: { summary: 'Flurries', temperature: -5.9 },
  daily: {
    summary: 'Light snow today, with highs reaching -3°C on Saturday.',
    data: [
      {
        time: 1798088400, // midnight on Dec 24 in Toronto
        summary: 'Light snow until night.',
        temperatureHigh: -4.15,
        temperatureLow: -8.15,
      },
    ],
  },
}
const CROSSING = {
  description: 'Cooling down with a chance of rain on Friday.',
  currentConditions: { temp: 50.1, conditions: 'Overcast' },
  days: [
    { datetime: '2026-12-24', tempmax: 55, tempmin: 41.5, description: 'Cloudy skies throughout the day.' },
  ],
}

type Reply = () => Response | Promise<Response>
const down: Reply = () => new Response('nope', { status: 500 })
let pirate: Reply
let crossing: Reply
let upstream: MockInstance<typeof fetch>
let logged: MockInstance<typeof console.error>

beforeEach(() => {
  pirate = () => Response.json(PIRATE)
  crossing = () => Response.json(CROSSING)
  upstream = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
    const { hostname } = new URL(input instanceof Request ? input.url : input)
    if (hostname === 'api.pirateweather.net') return pirate()
    if (hostname === 'weather.visualcrossing.com') return crossing()
    throw new Error(`Unexpected request to ${hostname}`)
  })
  logged = vi.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.useRealTimers()
})

// Tests share a cache and a rate limiter, so each uses its own location and IP.
let ip = 0
async function get(path: string, init: { method?: string; ip?: string; env?: Partial<Env> } = {}) {
  const ctx = createExecutionContext()
  const request = new Request<unknown, IncomingRequestCfProperties>(`https://example.com${path}`, {
    method: init.method,
    headers: { 'CF-Connecting-IP': init.ip ?? `10.0.0.${++ip}` },
  })
  const response = await worker.fetch(request, { ...env, ...init.env }, ctx)
  await waitOnExecutionContext(ctx)
  return response
}
const upstreamUrls = () => upstream.mock.calls.map(([input]) => String(input))

test('returns the forecast from Pirate Weather', async () => {
  const response = await get('/v1/weather?lat=48.38&lon=-89.25&units=si')

  expect(response.status).toBe(200)
  expect(await response.json()).toEqual({
    location: { latitude: 48.38, longitude: -89.25 },
    units: 'si',
    current: { temperature: -5.9, summary: 'Flurries' },
    week: { summary: 'Light snow today, with highs reaching -3°C on Saturday.' },
    days: [{ date: '2026-12-24', summary: 'Light snow until night.', high: -4.15, low: -8.15 }],
    attribution: { name: 'Pirate Weather', url: 'https://pirateweather.net/' },
    fetchedAt: expect.any(String),
  })
  expect(upstreamUrls()).toEqual([
    'https://api.pirateweather.net/forecast/pirate-key/48.38,-89.25?units=si&exclude=minutely%2Chourly%2Calerts',
  ])
})

test('uses the date at the location, not in UTC', async () => {
  // Midnight on Dec 25 in Tokyo is still Dec 24 in UTC.
  const day = { ...PIRATE.daily.data[0], time: Date.parse('2026-12-24T15:00:00Z') / 1000 }
  pirate = () =>
    Response.json({ ...PIRATE, timezone: 'Asia/Tokyo', daily: { ...PIRATE.daily, data: [day] } })

  const body = await (await get('/v1/weather?lat=35.68&lon=139.69')).json<WeatherResponse>()
  expect(body.days[0]?.date).toBe('2026-12-25')
})

test.each<[string, number, Reply]>([
  ['errors', 10, down],
  ['is unreachable', 11, () => Promise.reject(new Error('timed out'))],
  ['has no weekly summary', 12, () => Response.json({ ...PIRATE, daily: { data: PIRATE.daily.data } })],
  ['has no temperature', 13, () => Response.json({ ...PIRATE, currently: { summary: 'Clear', temperature: -999 } })],
])('falls back to Visual Crossing when Pirate Weather %s', async (_, latitude, reply) => {
  pirate = reply
  const response = await get(`/v1/weather?lat=${latitude}&lon=20`)

  expect(response.status).toBe(200)
  expect(await response.json()).toMatchObject({
    units: 'us',
    current: { temperature: 50.1, summary: 'Overcast' },
    week: { summary: 'Cooling down with a chance of rain on Friday.' },
    days: [{ date: '2026-12-24', summary: 'Cloudy skies throughout the day.', high: 55, low: 41.5 }],
    attribution: { name: 'Visual Crossing' },
  })
})

test('reuses a forecast for nearby requests, but not for other units', async () => {
  await get('/v1/weather?lat=30.001&lon=30.001')
  await get('/v1/weather?lat=30.004&lon=29.998')
  expect(upstream).toHaveBeenCalledTimes(1)

  await get('/v1/weather?lat=30&lon=30&units=si')
  expect(upstream).toHaveBeenCalledTimes(2)
})

test('refreshes after 15 minutes, and serves the old forecast if that fails', async () => {
  const path = '/v1/weather?lat=31&lon=31'
  await get(path)
  vi.setSystemTime(Date.now() + 16 * 60 * 1000)

  pirate = crossing = down
  const stale = await get(path)
  expect(stale.status).toBe(200)
  expect(stale.headers.get('Cache-Control')).toBe('private, max-age=60')

  pirate = () => Response.json({ ...PIRATE, currently: { summary: 'Clear', temperature: 1 } })
  expect(await (await get(path)).json()).toMatchObject({ current: { summary: 'Clear' } })
})

test('returns 502 without leaking keys when every provider fails', async () => {
  pirate = crossing = down
  const response = await get('/v1/weather?lat=32&lon=32')

  expect(response.status).toBe(502)
  expect(response.headers.get('Cache-Control')).toBe('no-store')
  expect(await response.json()).toMatchObject({ error: { code: 'weather_unavailable' } })
  expect(logged).toHaveBeenCalledTimes(2)
  expect(JSON.stringify(logged.mock.calls)).not.toMatch(/pirate-key|crossing-key/)
})

test('skips providers that have no key', async () => {
  const onlyBackup = await get('/v1/weather?lat=33&lon=33', { env: { PIRATE_WEATHER_API_KEY: undefined } })
  expect(await onlyBackup.json()).toMatchObject({ attribution: { name: 'Visual Crossing' } })

  const noKeys = { PIRATE_WEATHER_API_KEY: undefined, VISUAL_CROSSING_API_KEY: undefined }
  expect((await get('/v1/weather?lat=34&lon=34', { env: noKeys })).status).toBe(502)
})

test('limits uncached requests per IP address', async () => {
  const statuses: number[] = []
  for (let i = 0; i < 21; i++) {
    statuses.push((await get(`/v1/weather?lat=${-i - 1}&lon=40`, { ip: '10.9.9.9' })).status)
  }
  expect(statuses.filter((status) => status === 200)).toHaveLength(20)
  expect(statuses.at(-1)).toBe(429)
  // Cached forecasts still work.
  expect((await get('/v1/weather?lat=-1&lon=40', { ip: '10.9.9.9' })).status).toBe(200)
})

test.each([
  '', '?lat=1', '?lat=&lon=1', '?lat=abc&lon=1', '?lat=91&lon=1', '?lat=1&lon=-181', '?lat=NaN&lon=1',
  '?lat=1&lon=1&units=kelvin',
])('rejects /v1/weather%s', async (query) => {
  expect((await get(`/v1/weather${query}`)).status).toBe(400)
  expect(upstream).not.toHaveBeenCalled()
})

test('rejects other paths and methods', async () => {
  expect((await get('/v1/nope')).status).toBe(404)
  expect((await get('/v1/weather?lat=1&lon=1', { method: 'POST' })).status).toBe(405)
})
