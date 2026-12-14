// Run with Miniflare 5. The origin is local and the AI binding is simulated.
const { Miniflare, convertV4MiniflareOptions } = require('miniflare')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const html = readFileSync('../index.html', 'utf8')
const mf = new Miniflare(convertV4MiniflareOptions({
  compatibilityDate: '2026-04-24',
  modules: [{type: "ESModule", path: "test-entry.mjs", contents: `
    import worker from './index.mjs'
    export default {
      fetch(request, env, ctx) {
        const AI = { async toMarkdown([{ blob }]) {
          if (!(await blob.text()).includes('<h1>IS Apps</h1>')) throw Error('wrong page')
          if (request.headers.has('X-Slow')) await new Promise(r => setTimeout(r, 5000))
          return [{format: 'markdown', data: '# IS Apps', tokens: 3}]
        }}
        return worker.fetch(request, { AI }, ctx)
      }
    }`}, {type: "ESModule", path: "index.mjs", contents: readFileSync("index.mjs","utf8")}],
  outboundService: () => new Response(html, { headers: { 'Content-Type': 'text/html', Vary: 'Accept-Encoding' } })
}))
async function check() {
  for (const [accept, slow] of [['text/html'], ['text/markdown'], ['*/*'], ['text/markdown', true]]) {
    const response = await mf.dispatchFetch('https://isapps.app/', {
      headers: slow ? { accept, 'X-Slow': 'true' } : { accept }
    })
    const md = accept === 'text/markdown' && !slow
    assert.equal(response.status, 200)
    assert.equal(response.headers.get('content-type').split(';')[0], md ? 'text/markdown' : 'text/html')
    assert.equal(await response.text(), md ? '# IS Apps' : html)
    console.log('Passed', accept, slow ? 'timeout fallback' : '')
  }
}
check().finally(() => mf.dispose())
