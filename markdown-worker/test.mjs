import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import worker from './index.mjs'

const read = file => readFileSync(new URL(file, import.meta.url), 'utf8')
const html = read('../index.html')
const md = 'text/markdown'
const headers = { 'Content-Type': 'text/html; charset=utf-8', ETag: 'html',
  'Cache-Control': 'max-age=600', Vary: 'Accept-Encoding' }
const success = async () => [{ format: 'markdown', data: '# IS Apps', tokens: 3 }]
function run(t, accept = md, options = {}) {
  const { path = '/', method = 'GET', extra = {}, convert = success,
    origin = () => new Response(html, { headers }) } = options
  const incoming = new Request('https://isapps.app' + path, { method, headers: { accept, ...extra } })
  t.mock.method(globalThis, 'fetch', origin)
  const ctx = { passThroughOnException: t.mock.fn() }
  const AI = { toMarkdown: t.mock.fn(convert) }
  const result = worker.fetch(incoming, { AI }, ctx)
  return { result, ctx, AI }
}

for (const accept of ['', '*/*', 'text/html', 'text/markdown;q=0', 'text/html,text/markdown;q=0.5']) {
  test('HTML preference ' + accept, async t => {
    const { result, AI } = run(t, accept)
    const page = await result
    assert.equal(await page.text(), html)
    assert.equal(page.headers.get('Cache-Control'), 'max-age=600')
    assert.equal(page.headers.get('Vary'), 'Accept-Encoding, Accept')
    assert.equal(AI.toMarkdown.mock.callCount(), 0)
  })
}

test('Markdown removes stale validators and isolates the cache', async t => {
  const { result, ctx } = run(t, 'Text/Markdown, */*', {
    extra: { 'If-None-Match': 'html' },
    origin(request) {
      assert.equal(request.headers.get('accept'), 'text/html')
      assert.equal(request.headers.has('If-None-Match'), false)
      return new Response(html, { headers: { ...headers, 'Content-Encoding': 'gzip', 'CDN-Cache-Control': 'public' } })
    }
  })
  const response = await result
  assert.equal(ctx.passThroughOnException.mock.callCount(), 1)
  assert.equal(await response.text(), '# IS Apps')
  assert.equal(response.headers.get('Vary'), 'Accept-Encoding, Accept')
  assert.equal(response.headers.get('Cache-Control'), 'no-store')
  for (const key of ['ETag', 'Content-Encoding', 'CDN-Cache-Control']) assert(!response.headers.has(key))
  assert.equal(response.headers.get('x-markdown-tokens'), '3')
  assert.match(response.headers.get('Content-Type'), /^text\/markdown/)
  assert(read('../robots.txt').includes(response.headers.get('Content-Signal')))
})

test('HEAD negotiates without a body', async t => {
  const response = await run(t, md, { method: 'HEAD' }).result
  assert.equal(response.body, null)
  assert.match(response.headers.get('content-type'), /^text\/markdown/)
})

for (const [name, options] of Object.entries({
  range: { extra: { Range: 'bytes=0-50' } },
  authorized: { extra: { Authorization: 'Bearer test' } },
  post: { method: 'POST' },
  redirect: { origin: () => Response.redirect('https://isapps.app/') },
  missing: { origin: () => new Response(html, { status: 404, headers }) },
  asset: { origin: () => new Response('hello') },
  private: { origin: () => new Response(html, { headers: { ...headers, 'Cache-Control': 'private' } }) },
  oversize: { origin: () => new Response('x'.repeat(262145), { headers }) }
})) {
  test('skip conversion for ' + name, async t => {
    const { result, AI } = run(t, md, options)
    const page = await result
    assert.equal(AI.toMarkdown.mock.callCount(), 0)
    assert.equal(page.status, options.origin?.().status ?? 200)
    assert.equal(await page.text(), options.origin ? await options.origin().text() : html)
  })
}

for (const [name, convert] of Object.entries({
  error: async () => [{ format: 'error' }],
  empty: async () => [{ format: 'markdown', data: ' ' }],
  exception: async () => { throw new Error('offline') },
  timeout: () => new Promise(() => {})
})) {
  test('HTML fallback on ' + name, { timeout: 5000 }, async t => {
    const page = await run(t, md, { convert }).result
    assert.equal(await page.text(), html)
    assert.equal(page.headers.get('Cache-Control'), 'no-store')
    assert.match(page.headers.get('Content-Type'), /^text\/html/)
  })
}

const paths = [...read('wrangler.toml').matchAll(/pattern = "isapps\.app([^"]+)"/g)].map(m => m[1])
test('exact routes include the sitemap and exclude assets', () => {
  for (const [, location] of read('../sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)) {
    assert(paths.includes(new URL(location).pathname))
  }
  for (const path of paths) assert.match(path, /^\/(?:[\w-]+(?:\.html)?)?$/)
})
for (const path of paths) {
  test('public page input ' + path, async t => {
    const source = read('..' + (path === '/' ? '/index.html' : path.replace(/(\.html)?$/, '.html')))
    const { result, AI } = run(t, md, { path, origin: () => new Response(source, { headers }) })
    assert.equal(await (await result).text(), '# IS Apps')
    const [{ blob }] = AI.toMarkdown.mock.calls[0].arguments[0]
    const input = await blob.text()
    if (source.includes('<header class="hero">')) {
      assert(!input.includes('<header class="hero">'))
      assert(input.includes('<h1>IS Apps</h1>'))
      assert.equal(input, source.replace('<header class="hero">', '<div class="hero">').replace('</header>', '</div>'))
    } else assert.equal(input, source)
    assert.equal(blob.type, 'text/html')
  })
}
