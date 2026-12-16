import assert from 'node:assert/strict'
import { readFileSync, statSync } from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8')
const sitemap = read('sitemap.xml')
const nav = read('header.html')
for (const page of ['index', 'echo', 'pitkit', 'boop']) {
    test(page + ' public identity', () => {
        const html = read(page + '.html')
        const path = page === 'index' ? '/' : '/' + page
        const url = 'https://isapps.app' + path
        assert(sitemap.includes('<loc>' + url + '</loc>'))
        assert(nav.includes('href="' + path + '"'))
        assert(html.includes('rel="canonical" href="' + url + '"'))
        assert(html.includes('property="og:url" content="' + url + '"'))
        assert.equal(html.match(/<h1\b/g)?.length, 1)
        const schema = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])
        if (page !== 'index') {
            assert.equal(schema.url, url)
            assert(html.includes('href="' + schema.downloadUrl + '"'))
        }
        for (const [, file] of (html + nav).matchAll(/src="(images\/[^"]+)"/g)) {
            assert(statSync(new URL(file, import.meta.url)).size > 0)
        }
    })
}

test('campaign links only replace the matching app and clicks work without a tag', () => {
    const original = 'https://apps.apple.com/us/app/echo-musical-puzzles/id6477832538'
    const valid = 'https://apps.apple.com/app/id6477832538?pt=123&ct=echoWeb'
    for (const campaign of ['', 'broken', valid.replace('6477832538','6748117264'), valid]) {
        let click
        const link = { href: original, dataset: { placement: 'hero' },
            addEventListener(name, callback) { assert.equal(name, 'click'); click = callback } }
        const window = {}
        vm.runInNewContext(read('acquisition.js').replace(/echo: '[^']*'/, "echo: '" + campaign + "'"),
            { document: { querySelectorAll: () => [link] }, window, URL })
        assert.equal(link.href, campaign === valid ? valid : original)
        click()
        const events = []
        window.gtag = (...args) => events.push(args)
        click()
        assert.deepEqual(JSON.parse(JSON.stringify(events)), [['event', 'app_store_click', { app_name: 'echo', placement: 'hero' }]])
    }
})
