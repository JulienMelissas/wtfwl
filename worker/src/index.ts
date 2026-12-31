import type { Env } from './types'
import { ApiError, getWeather, parseQuery } from './weather'

export default {
  async fetch(request, env, ctx) {
    try {
      const url = new URL(request.url)
      if (url.pathname !== '/v1/weather') throw new ApiError(404, 'not_found', 'Not found.')
      if (request.method !== 'GET') throw new ApiError(405, 'method_not_allowed', 'Use GET.')

      const { weather, maxAge } = await getWeather(parseQuery(url.searchParams), request, env, ctx)
      return Response.json(weather, { headers: { 'Cache-Control': `private, max-age=${maxAge}` } })
    } catch (error) {
      if (!(error instanceof ApiError)) console.error(error)
      const { status, code, message } =
        error instanceof ApiError ? error : new ApiError(500, 'internal', 'Something broke.')
      return Response.json(
        { error: { code, message } },
        { status, headers: { 'Cache-Control': 'no-store' } }
      )
    }
  },
} satisfies ExportedHandler<Env>
