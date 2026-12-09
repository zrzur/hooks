# Zrzur Hooks

Design a message and send it to your Zrzur server through a webhook: text, a custom name,
picture and name colour, embeds, cards and blocks (text, text with a picture or button beside
it, galleries, separators, link buttons, coloured strips, spoilers), reactions members can
vote with, a reply to another message, and files. The preview is drawn the way the Zrzur app
draws a message, with the app's colours, fonts, sizes and default pictures. Edit or delete a
message the webhook sent, and keep your designs in the browser or as files.

In seven languages (English, العربية, Deutsch, Français, Español, Русский, 简体中文), right to
left for Arabic.

## How it keeps your webhook safe

A webhook link is a password: anyone who has it can post in that channel. Zrzur Hooks:

- has no server of its own. The page is static files; your browser talks to the Zrzur API
  directly, and to nothing else (the Content Security Policy allows only the API).
- only accepts links to the configured API, so a link cannot send your token elsewhere.
- keeps the link in memory unless you turn on "Remember these links on this device".
- never puts webhook links in saved designs or exported files.
- sends no cookies and no referrer, renders message text without HTML, and only lets
  `http(s)` addresses become links.
- does not load pictures from an imported design until you choose to show them.

## Run it

Requires Node 22 or newer.

```sh
npm ci
npm run dev        # http://127.0.0.1:14830, talks to VITE_API_URL
npm test           # unit tests
npm run build      # type check, build to dist/, check the output
```

`VITE_API_URL` (default `https://api.zrzur.com`) and `VITE_APP_URL` (default
`https://app.zrzur.com`) are read at build time; see `.env.example`.

### Testing without a Zrzur server

`scripts/test-stack.mjs` starts a stand-in for the webhook API on `127.0.0.1:14831` (same
routes and checks, two made-up webhooks) and serves a test build on `127.0.0.1:14830`:

```sh
VITE_API_URL=http://127.0.0.1:14831 npx vite build --outDir dist-test
npm run test-stack
```

It prints the two test webhook links. It logs every request without the token.

## Deploy

`dist/` is plain static files. Serve them over HTTPS with these headers (the page also carries
the policy in a meta tag, but `frame-ancestors` only works as a header):

```
Content-Security-Policy: <the policy from dist/index.html>; frame-ancestors 'none'
X-Content-Type-Options: nosniff
Referrer-Policy: no-referrer
Cross-Origin-Opener-Policy: same-origin
Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()
```

The Zrzur API must allow the site's origin in CORS (for example `https://hooks.zrzur.com` in
`crates/core/config/src/cors.rs` or `ZRZUR_CORS_ORIGINS`), otherwise the browser blocks every
request.

## Licence

AGPL-3.0-only, see `LICENSE`. The fonts are IBM Plex (SIL Open Font License 1.1). See `NOTICE`.
The Zrzur name and logo are not covered by the code licence.
