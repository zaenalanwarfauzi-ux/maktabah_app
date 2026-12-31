const ENDPOINT = 'https://mcp.shamela.ws/'

async function callShamelaTool(name, arguments_) {
  const response = await fetch(ENDPOINT, {
    method: 'POST',
    headers: {
      Accept: 'application/json, text/event-stream',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: Date.now(),
      method: 'tools/call',
      params: { name, arguments: arguments_ },
    }),
    signal: AbortSignal.timeout(30000),
  })

  if (!response.ok) {
    throw new Error(`Server Syamilah merespons HTTP ${response.status}.`)
  }

  const body = await response.text()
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
