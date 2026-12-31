const ENDPOINT = import.meta.env.VITE_SHAMELA_PROXY_URL || 'https://mcp.shamela.ws/'
const RETRY_DELAYS = [500, 1200]

function delay(milliseconds) {
  return new Promise((resolve) => window.setTimeout(resolve, milliseconds))
}

async function callShamelaTool(name, arguments_) {
  const buildToolPayload = (id) => ({
    jsonrpc: '2.0',
    id,
    method: 'tools/call',
    params: { name, arguments: arguments_ },
  })
  const baseHeaders = {
    Accept: 'application/json, text/event-stream',
    'Content-Type': 'application/json',
  }

  const post = async (payload, extraHeaders = {}) => {
    for (let attempt = 0; ; attempt++) {
      try {
        const response = await fetch(ENDPOINT, {
          method: 'POST',
          headers: { ...baseHeaders, ...extraHeaders },
          body: JSON.stringify(payload),
          signal: AbortSignal.timeout(20000),
        })
        if ((response.status === 429 || response.status >= 500) && attempt < RETRY_DELAYS.length) {
          const retryAfter = Number(response.headers.get('retry-after'))
          const wait = Number.isFinite(retryAfter) && retryAfter > 0
            ? Math.min(retryAfter * 1000, 5000)
            : RETRY_DELAYS[attempt]
          await delay(wait)
          continue
        }
        return response
      } catch (error) {
        if (error?.name === 'TimeoutError' || error?.name === 'AbortError') {
          throw new Error('Koneksi ke Syamilah timeout. Coba lagi saat jaringan lebih stabil.')
        }
        if (!(error instanceof TypeError)) throw error
        if (attempt >= RETRY_DELAYS.length) {
          throw new Error(
            navigator.onLine
              ? 'Tidak dapat menghubungi MCP Syamilah. Periksa DNS; jika situs lain berfungsi, koneksi browser langsung mungkin dibatasi CORS oleh server Syamilah.'
              : 'Perangkat sedang offline. Sambungkan ke internet lalu coba lagi.',
          )
        }
        await delay(RETRY_DELAYS[attempt])
      }
    }
  }

  let response
  response = await post(buildToolPayload(Date.now()))

  if (!response.ok) {
    throw new Error(`Server Syamilah merespons HTTP ${response.status}.`)
  }

  let body = await response.text()
  let rpc = parseRpcBody(body)

  if (rpc?.error) {
    const initializePayload = {
      jsonrpc: '2.0',
      id: Date.now() + 1,
      method: 'initialize',
      params: {
        protocolVersion: '2025-06-18',
        capabilities: {},
        clientInfo: { name: 'maktabah-app', version: '1.0.0' },
      },
    }
    const initializeResponse = await post(initializePayload)
    if (!initializeResponse.ok) {
      throw new Error(`Inisialisasi Syamilah gagal (HTTP ${initializeResponse.status}).`)
    }
    body = await initializeResponse.text()
    rpc = parseRpcBody(body)
    if (rpc?.error) {
      throw new Error(rpc.error.message || 'Inisialisasi Syamilah ditolak.')
    }

    const sessionHeaders = {}
    const sessionId = initializeResponse.headers.get('mcp-session-id')
    if (sessionId) sessionHeaders['MCP-Session-Id'] = sessionId
    sessionHeaders['MCP-Protocol-Version'] = '2025-06-18'
    response = await post(buildToolPayload(Date.now() + 2), sessionHeaders)
    if (!response.ok) {
      throw new Error(`Permintaan Syamilah gagal (HTTP ${response.status}).`)
    }
    body = await response.text()
    rpc = parseRpcBody(body)
  }

  if (rpc?.error) {
    throw new Error(rpc.error.message || 'Permintaan Syamilah gagal.')
  }

  const result = rpc?.result
  if (!result || result.isError) {
    const message = result?.content?.find((item) => item.type === 'text')?.text
    throw new Error(message || 'Syamilah tidak dapat memproses permintaan ini.')
  }
  if (result.structuredContent != null) return result.structuredContent

  const text = (result.content || [])
    .filter((item) => item.type === 'text')
    .map((item) => item.text || '')
    .join('\n')
  if (!text) return {}

  try {
    return JSON.parse(text)
  } catch {
    return { text }
  }
}

function parseRpcBody(body) {
  const payloads = body
    .split(/\r?\n/)
    .filter((line) => line.startsWith('data:'))
    .map((line) => line.slice(5).trim())
    .filter((line) => line && line !== '[DONE]')
  let rpc

  if (payloads.length) {
    for (const payload of payloads.reverse()) {
      try {
        rpc = JSON.parse(payload)
        break
      } catch {
        // Stream may contain non-JSON keepalive events; try the next payload.
      }
    }
  } else {
    try {
      rpc = JSON.parse(body)
    } catch {
      throw new Error('Respons Syamilah bukan JSON yang valid.')
    }
  }
  return rpc
}

export async function searchShamela(query) {
  const data = await callShamelaTool('shamela_find', {
    keywords: [query.trim()],
    difficulty: 'medium',
    field: 'body',
  })

  const sources = [
    ...(Array.isArray(data?.evidence?.sources) ? data.evidence.sources : []),
    ...(Array.isArray(data?.layers)
      ? data.layers.flatMap((layer) => (Array.isArray(layer?.results) ? layer.results : []))
      : []),
  ]
  const seen = new Set()
  return sources
    .filter((source) => Number(source?.book_id) > 0 && Number(source?.page_id) > 0)
    .filter((source) => Number.isInteger(Number(source.book_id)) && Number.isInteger(Number(source.page_id)))
    .filter((source) => {
      const key = `${source.book_id}:${source.page_id}`
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
    .map((source) => ({
      bookId: Number(source.book_id),
      pageId: Number(source.page_id),
      title: source.book_title || source.title || `Kitab ${source.book_id}`,
      author: source.author || '',
      excerpt: source.text || source.preview || '',
      citation: source.citation?.markdown || '',
      url: `https://shamela.ws/book/${source.book_id}/${source.page_id}`,
    }))
}

export async function openShamelaPage(bookId, pageId) {
  return callShamelaTool('shamela_open', {
    book_id: bookId,
    page_id: pageId,
    max_chars: 12000,
  })
}
