const UPSTREAM = 'https://mcp.shamela.ws/'
const ALLOWED_ORIGINS = new Set([
  'https://zaenalanwarfauzi-ux.github.io',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
])
const ALLOWED_TOOLS = new Set([
  'shamela_find',
  'shamela_find_scoped',
  'shamela_open',
  'shamela_open_many',
])
const RATE_LIMIT = 30
const RATE_WINDOW_MS = 60_000
const requestsByIp = new Map()

function corsHeaders(origin) {
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Accept, MCP-Protocol-Version, MCP-Session-Id',
    'Access-Control-Expose-Headers': 'MCP-Session-Id, MCP-Protocol-Version, Retry-After',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  }
}

function jsonResponse(body, status, origin) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders(origin),
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  })
}

function consumeRateLimit(ip, now = Date.now()) {
  const record = requestsByIp.get(ip)
  if (!record || now - record.startedAt >= RATE_WINDOW_MS) {
    requestsByIp.set(ip, { startedAt: now, count: 1 })
    return false
  }
  if (record.count >= RATE_LIMIT) return true
  record.count++
  return false
}

function isValidMcpRequest(payload) {
  if (!payload || payload.jsonrpc !== '2.0' || !('id' in payload)) return false
  if (payload.method === 'initialize') return true
  if (payload.method !== 'tools/call') return false
  return ALLOWED_TOOLS.has(payload.params?.name)
}

export default {
  async fetch(request) {
    const origin = request.headers.get('Origin')
    if (!origin || !ALLOWED_ORIGINS.has(origin)) {
      return new Response('Origin not allowed', { status: 403 })
    }

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(origin) })
    }
    if (request.method !== 'POST') {
      return jsonResponse({ error: 'Method not allowed' }, 405, origin)
    }

    const ip = request.headers.get('CF-Connecting-IP') || 'unknown'
    if (consumeRateLimit(ip)) {
      return jsonResponse({ error: 'Rate limit exceeded. Try again in one minute.' }, 429, origin)
    }

    const contentLength = Number(request.headers.get('Content-Length') || 0)
    if (contentLength > 32_000) {
      return jsonResponse({ error: 'Request is too large.' }, 413, origin)
    }

    let payload
    try {
      payload = await request.json()
    } catch {
      return jsonResponse({ error: 'Request body must be valid JSON.' }, 400, origin)
    }
    if (!isValidMcpRequest(payload)) {
      return jsonResponse({ error: 'Unsupported MCP method or tool.' }, 400, origin)
    }

    const headers = new Headers({
      Accept: request.headers.get('Accept') || 'application/json, text/event-stream',
      'Content-Type': 'application/json',
    })
    for (const header of ['MCP-Protocol-Version', 'MCP-Session-Id']) {
      const value = request.headers.get(header)
      if (value) headers.set(header, value)
    }

    try {
      const upstream = await fetch(UPSTREAM, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(25_000),
      })
      const responseHeaders = new Headers(corsHeaders(origin))
      responseHeaders.set(
        'Content-Type',
        upstream.headers.get('Content-Type') || 'application/json; charset=utf-8',
      )
      responseHeaders.set('Cache-Control', 'no-store')
      for (const header of ['MCP-Session-Id', 'MCP-Protocol-Version', 'Retry-After']) {
        const value = upstream.headers.get(header)
        if (value) responseHeaders.set(header, value)
      }
      return new Response(upstream.body, {
        status: upstream.status,
        headers: responseHeaders,
      })
    } catch {
      return jsonResponse(
        { error: 'Syamilah upstream is unavailable. Try again later.' },
        502,
        origin,
      )
    }
  },
}
