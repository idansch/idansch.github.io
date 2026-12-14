// Opt-in only. Fetch public pages and exercise Cloudflare's remote AI binding.
const { getPlatformProxy } = require('wrangler')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')

// Exercise the same conversion service without a workers.dev preview session.
function restProxy(account) {
  assert.match(account, /^[a-f0-9]{32}$/)
  const { token } = JSON.parse(require('node:child_process').execFileSync(
    'wrangler', ['auth', 'token', '--json'], { encoding: 'utf8' }))
  const AI = { async toMarkdown(files) {
    const body = new FormData()
    for (const { name, blob } of files) body.append('files', blob, name)
    const response = await fetch('https://api.cloudflare.com/client/v4/accounts/' + account + '/ai/tomarkdown', {
      method: 'POST', body, redirect: 'error', headers: { Authorization: 'Bearer ' + token }
    })
    const json = await response.json()
    if (!json.success) console.error(response.status, json.errors)
    assert(json.success)
    return json.result
  }}
  return { env: { AI }, dispose() {} }
}

async function main() {
  const { default: worker } = await import('./index.mjs')
  const proxy = process.env.MARKDOWN_TEST_ACCOUNT ? restProxy(process.env.MARKDOWN_TEST_ACCOUNT) : await getPlatformProxy({ persist: false, remoteBindings: true })
  try {
    const sitemap = readFileSync('../sitemap.xml', 'utf8')
    for (const [, href] of sitemap.matchAll(/<loc>(.*?)<\/loc>/g)) {
      const url = new URL(href)
      assert.equal(url.origin, 'https://isapps.app')
      const run = accept => worker.fetch(new Request(url, { headers: { accept } }), proxy.env,
        { passThroughOnException() {} })
      const page = await run('text/markdown')
      assert.equal(page.status, 200, href)
      assert.match(page.headers.get('content-type'), /^text\/markdown/, href)
      assert.equal(page.headers.get('cache-control'), 'no-store')
      const body = await page.text()
      assert(Number(page.headers.get("x-markdown-tokens")) > 0)
      assert.doesNotMatch(body, /<(?:html|script|style)\b/i)
      const names = url.pathname === '/' ? [/^# IS Apps$/m, /Echo/i, /Boop/i, /Pit\.?Kit/i] :
        [new RegExp(url.pathname.slice(1).replace('.html', '').replace('pitkit', 'pit[.]?kit'), 'i')]
      for (const name of names) assert.match(body, name)
      const browser = await run('text/html')
      assert.match(browser.headers.get('content-type'), /^text\/html/)
      assert.match(await browser.text(), /<html\b/i)
      console.log('Passed', href, 'tokens', page.headers.get('x-markdown-tokens'))
    }
  } finally {
    await proxy.dispose()
  }
}
main().catch(error => { console.error(error); process.exitCode = 1 })
