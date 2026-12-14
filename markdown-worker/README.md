# Markdown negotiation for isapps.app

Run these checks from this directory with Node 22. Install the test tools locally with
`npm install --no-save --package-lock=false wrangler@4.172.1 miniflare@5.20261207.1`.

1. Run `node --test test.mjs` for the local page and HTTP tests.
2. Run `node runtime-test.cjs` for the local Workers runtime with a simulated converter.
3. Run `npx wrangler deploy --dry-run` for a packaging check.
4. Sign in with `npx wrangler login` and run `node live-check.cjs`. This uses the remote AI binding for public sitemap pages and does not publish the site Worker. For accounts without a workers.dev subdomain, run `MARKDOWN_TEST_ACCOUNT=YOUR_ACCOUNT_ID node live-check.cjs` with Wrangler on PATH to use the Cloudflare Markdown REST API instead. Verify the output before rollout.

## Production checklist

- Keep the existing GitHub Pages origin and proxied DNS. Check for overlapping routes before attaching the Worker. Leave the managed Markdown converter off.
- Use only the exact routes in wrangler.toml. Query strings bypass these routes, as do scripts, styles, images, invite links and unlisted pages. Add both public URL variants when adding pages.
- Select **Fail open** for quota exhaustion on every Worker route in Cloudflare. Verify each setting when attaching routes and after route changes. The runtime exception handler cannot handle quota exhaustion because no code runs then.
- Check the homepage and each app URL with `curl -i -H 'Accept: text/markdown' https://isapps.app/`, then with `Accept: text/html`. Verify the response type, page content and no-store on Markdown. Check request counts, CPU and errors. Keep cache rules from overriding no-store.
- To roll back, detach only this Worker's routes. GitHub Pages continues serving the same URLs.

The 2.5-second deadline bounds the wait for conversion after origin headers arrive.
It cannot cancel an already-started AI binding call. Only HTML up to 256 KiB is converted.
