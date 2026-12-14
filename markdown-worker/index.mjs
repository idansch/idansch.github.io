function prefersMarkdown(accept) {
  let markdown = 0
  let html = 0
  for (const item of accept.toLowerCase().split(',')) {
    const [type, ...params] = item.split(';').map(part => part.trim())
    const quality = params.find(p => p.startsWith('q='))
    const weight = quality ? Number(quality.slice(2)) : 1
    if (!(weight > 0 && weight <= 1)) continue
    if (type === 'text/markdown') markdown = Math.max(markdown, weight)
    if (type === 'text/html') html = Math.max(html, weight)
  }
  return markdown > 0 && markdown >= html
}

// Keep the original stream available for fallback, even for a stalled origin body.
const maxBytes = 256 * 1024
async function convert(reader, ai, signal) {
  const chunks = []
  let bytes = 0
  while (true) {
    const { done, value } = await reader.read()
    if (signal.aborted) return
    if (done) break
    bytes += value.byteLength
    if (bytes > maxBytes) return
    chunks.push(value)
  }
  // Cloudflare strips header elements, including the homepage's main content.
  const source = await new Blob(chunks).text()
  const html = source.replace(/<header class="hero">([\s\S]*?)<\/header>/i, '<div class="hero">$1</div>')
  const blob = new Blob([html], { type: 'text/html' })
  const [doc] = await ai.toMarkdown([{ name: 'page.html', blob }])
  if (doc?.format === 'markdown' && typeof doc.data === 'string' && doc.data.trim()) return doc
}

async function boundedConversion(page, ai) {
  const reader = page.clone().body.getReader()
  const controller = new AbortController()
  let timer
  try {
    return await Promise.race([
      convert(reader, ai, controller.signal),
      new Promise(resolve => { timer = setTimeout(resolve, 2500) })
    ])
  } catch {
    console.warn('Markdown conversion failed, serving HTML')
  } finally {
    clearTimeout(timer)
    controller.abort()
    void reader.cancel().catch(() => {})
  }
}

export default {
  async fetch(request, env, ctx) {
    if (!['GET', 'HEAD'].includes(request.method)) return fetch(request)
    ctx.passThroughOnException()
    const head = request.method === 'HEAD'
    const markdown = prefersMarkdown(request.headers.get('Accept') || '') &&
      !request.headers.has('Range') && !request.headers.has('Authorization')
    const origin = markdown ? new Request(request, { method: 'GET' }) : request
    if (markdown) {
      origin.headers.set('Accept', 'text/html')
      origin.headers.delete('If-None-Match')
      origin.headers.delete('If-Modified-Since')
    }
    const page = await fetch(origin)
    const headers = new Headers(page.headers)
    if (page.status !== 200 || !/^text\/html(?:;|$)/i.test(headers.get('Content-Type'))) {
      return markdown && head ? new Response(null, page) : page
    }

    headers.append('Vary', 'Accept')
    if (!markdown) return new Response(page.body, { headers })

    // Don't cache either Markdown or a temporary HTML fallback as the other variant.
    const isPublic = !headers.has('Set-Cookie') &&
      !/\b(private|no-store|no-transform)\b/i.test(headers.get('Cache-Control'))
    headers.set('Cache-Control', 'no-store')
    headers.delete('CDN-Cache-Control')
    headers.delete('Cloudflare-CDN-Cache-Control')
    if (isPublic && page.body && Number(headers.get('Content-Length')) <= maxBytes) {
      const doc = await boundedConversion(page, env.AI)
      if (doc) {
        for (const key of ['Content-Length', 'Content-Encoding', 'ETag', 'Last-Modified',
          'Accept-Ranges', 'Content-MD5', 'Digest', 'Content-Digest', 'Repr-Digest']) headers.delete(key)
        headers.set('Content-Type', 'text/markdown; charset=utf-8')
        headers.set('Content-Signal', 'ai-train=yes, search=yes, ai-input=yes')
        if (Number.isFinite(doc.tokens)) headers.set('x-markdown-tokens', String(doc.tokens))
        return new Response(head ? null : doc.data, { headers })
      }
    }
    return new Response(head ? null : page.body, { headers })
  }
}
