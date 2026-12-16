# Release 1 · Echo and website discovery

The site remains static. The homepage and three products share canonical links, social metadata, publisher identity and optional App Store measurement. Echo keeps the audio preview. The product explanation, FAQ and download links work without JavaScript. The illustrations are not gameplay footage.

## Before publishing

1. **Check the deployment source.** This checkout was on `feature/addPitKit`. Local `main` points at a redirect commit. Check GitHub Pages settings and any deployment workflow before publishing. Do not switch the source to main based on its name. Keep account exports outside this public repository.
2. **Search Console.** Open [Search Console](https://search.google.com/search-console). Use the existing isapps.app Domain property if available. Otherwise add it and verify with Google's supplied TXT record at the apex in Cloudflare DNS. Keep the verification record. No host migration is needed. A new property may have little history.
3. **Capture a baseline.** Use up to 28 complete days when available. With a new Search Console property, save the first available dates and proceed with launch. Check indexing now and revisit queries after 28 complete days. For an earlier traffic baseline, check [Cloudflare Web Analytics](https://developers.cloudflare.com/web-analytics/data-metrics/dimensions/) if already enabled. Exclude bots and capture daily visits, page views and referring hosts for /echo and /echo.html separately over the same available dates. Keep HTTP request totals separate from browser visits. Record dates, time zones, the Dec 13, 2026 Echo 1.4 release and promotion dates. In Performance → Search results select Web. Export CSV once without filters, then filter Page by custom regex `^https://isapps[.]app/echo([.]html)?([?].*)?$` and export again. Keep Queries, Pages, Dates, Countries and Devices with clicks, impressions, CTR and position. Record the Google-selected canonical from URL Inspection for both Echo URLs. Missing history is unknown, not zero.
4. **App Store Connect.** For Echo, export the same dates in Analytics with daily impressions, product page views and first-time downloads by source type. Break down Web Referrer by isapps.app if available. Keep App Store Search, Browse, ads and Reddit separate where possible. Repeat for the other apps when useful.
5. **Campaigns.** In [App Store Connect Analytics](https://developer.apple.com/help/app-store-connect-analytics/acquisition/campaign-links), create a website campaign per app (suggested names echoWeb, pitkitWeb, boopWeb). Copy each full public apps.apple.com URL into the matching empty string in `acquisition.js`. Keep the pt and ct parameters. The clean HTML links remain the fallback. Test in Safari. Reporting needs first-time downloads from at least five users per campaign. A website campaign includes all traffic that uses those buttons. It cannot isolate organic downloads.
6. **Optional web analytics.** No tracker is installed by this release. If using [GA4](https://support.google.com/analytics/answer/9304153), use one web stream and the consent-managed Google tag on the homepage and three product pages. Review site privacy disclosures and consent before enabling. Supply the public G- measurement ID and existing consent setup for integration, or use an existing tag exposing window.gtag. A GTM container alone does not supply that function. Register event-scoped dimensions app_name and placement. Verify page_view and exactly one app_store_click per normal activation in DebugView. Echo placements are hero and footer. Do not add automatic outbound clicks to the custom count. No historical clicks can be reconstructed if no tag was active.
7. Run `node --test seo.test.mjs markdown-worker/test.mjs` and `git diff --check`. Publish the site files including acquisition.js and the new images. No Worker code changes are required.

## Cloudflare after publication

Verify the four destinations return 200 with the updated HTML first. In [Single Redirects](https://developers.cloudflare.com/rules/url-forwarding/single-redirects/create-dashboard/) use one rule per row. Match hostname equals isapps.app AND URI Path equals the exact source. Use a static destination and preserve the query string. Test with 302 first, then change to 301 after confirming no loops. Keep the current proxied DNS and GitHub Pages origin.

| URI Path | Static destination |
|---|---|
| /index.html | https://isapps.app/ |
| /echo.html | https://isapps.app/echo |
| /pitkit.html | https://isapps.app/pitkit |
| /boop.html | https://isapps.app/boop |

Avoid wildcard redirects. Leave /vs/*, /app/*, association files, assets, legal pages and Markdown Worker routes alone. If a redirect loops, disable that rule and inspect the origin. Purge only affected URLs if stale.

```sh
for page in index echo pitkit boop; do
  curl -sSL -o /dev/null -w '%{http_code} %{num_redirects} %{url_effective}\n' "https://isapps.app/$page.html?utm_source=qa"
done
curl -fsS https://isapps.app/sitemap.xml
curl -fsS -H 'Accept: text/html' https://isapps.app/echo | grep '<title>'
curl -fsS -H 'Accept: text/markdown' https://isapps.app/echo | head -30
curl -fsS https://isapps.app/apple-app-site-association
```

Expect one redirect, final 200 and retained utm_source. Check the Markdown title and download link if negotiation is enabled. Test an existing invite on iPhone. Submit https://isapps.app/sitemap.xml in Search Console and [Bing Webmaster Tools](https://www.bing.com/webmasters/). Inspect /echo and request indexing once. Check the rendered page and canonical again in a week.

## Evaluation

Compare equal 28-day windows after launch. Separate branded queries (Echo, EchoBeat, IS Apps and spelling variants) from discovery terms such as offline rhythm game, beat matching, musical puzzles and rhythm memory. Keep ambiguous queries separate. Use actual query impressions before spending on keyword research. Check the organic landing sessions that clicked the App Store divided by organic landing sessions, then review Apple campaign downloads independently. Do not infer installs from crawlers, or attribute release-week changes solely to SEO. Revisit at 8–12 weeks.
