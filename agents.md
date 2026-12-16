# Working on isapps.app

IS Apps is an independent iPhone studio. This repository serves static HTML, CSS and JavaScript from GitHub Pages behind Cloudflare. Keep the site usable without a build step.

## Product and design

- Adapt the page structure, copy and interactions to the task. Check the shipping app, current listing and supplied assets before making feature, pricing or availability claims. Never invent reviews or ratings.
- Keep the studio mobile-first with clear typography and restrained motion. Match each product’s identity. Echo is tactile and musical, Pit.Kit is calm and private, and Boop is playful and social.
- Preserve working interactions such as Echo’s user-initiated turntable preview. Use semantic controls, visible keyboard focus, descriptive labels, adequate contrast and reduced-motion support. Keep essential copy and download links in HTML.
- Scope product styles to avoid changing other pages or locales. Check the shared header, floating dock and safe areas on narrow screens.
- Prefer existing assets and native browser features. Size and compress images for their display, reserve layout space and defer offscreen media. Document where app assets came from in images/README.md.

## Search and routing

- Use /, /echo, /pitkit and /boop in public links. Keep the underlying HTML files. Align the canonical URL, sitemap, navigation, Open Graph and JSON-LD. Use a single descriptive H1 and natural search terms.
- Keep public URLs working. For migrations, plan exact redirects that preserve query parameters, check for loops and record any external configuration in the release notes.
- Protect /vs/*, /app/*, apple-app-site-association, legal links and app-ads.txt. Check markdown-worker/README.md and its exact routes when changing public pages. Preserve HTML fallback and Markdown negotiation.

## Measurement and delivery

- Keep clean App Store links in HTML and structured data. Use acquisition.js for optional campaign links and click events. Downloads must work without tracking. Respect consent and keep secrets and private analytics exports out of this public repo.
- Separate crawler requests, browser visits, search clicks and attributed downloads when reporting results.
- Run `node --test seo.test.mjs markdown-worker/test.mjs` and `git diff --check` from the repo root. Add focused checks for changes in behavior. For Worker changes follow the relevant Worker README.
- Preview affected pages over HTTP at mobile and desktop widths. Verify links, keyboard access, interactions and layout with and without JavaScript as relevant.
- Check the actual publishing branch and workflow before deploying. Report local changes, live changes and remaining dashboard steps separately.
