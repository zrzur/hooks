<p align="center">
  <a href="https://zrzur.com"><img src="https://zrzur.com/brand/favicon.svg" alt="Zrzur" width="96"></a>
</p>

<h1 align="center">Zrzur Hooks</h1>

<p align="center">Design a message, see it as Zrzur will show it, and send it through a webhook.</p>

<p align="center">
  <a href="./LICENSE"><img src="https://img.shields.io/github/license/zrzur/hooks" alt="License: AGPL-3.0"></a>
  <a href="https://github.com/zrzur/hooks/actions/workflows/ci.yml"><img src="https://github.com/zrzur/hooks/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
</p>

<p align="center">
  <a href="https://hooks.zrzur.com">Open Zrzur Hooks</a> ·
  <a href="https://zrzur.com">Website</a> ·
  <a href="https://developers.zrzur.com">Developers</a> ·
  <a href="https://zrzur.cc/zrzur">Official server</a> ·
  <a href="https://github.com/zrzur/zrzur">Zrzur on GitHub</a>
</p>

Design a message and send it to your Zrzur server through a webhook: text, a custom name,
picture and name colour, embeds, cards and blocks (text, text with a picture or button beside
it, galleries, files shown in place, separators, link buttons, coloured strips, spoilers),
reactions members can vote with, replies to up to five messages (pinging their authors or not), files,
posting into a thread or starting a forum post with tags, and who the mentions may notify. The
preview is drawn the way the Zrzur app draws a message, with the app's colours, fonts, sizes and
default pictures. Edit or delete a message the webhook sent (its uploaded files stay), and keep
your designs in the browser, as files, or as a share link (the design lives in the part of the
link after `#`, which browsers never send to a server). A formatting bar over each text field
adds bold, italic, underline, strikethrough, spoilers, code, headings, quotes, lists, links,
mentions of people, roles and channels, and times (`<t:…>`) that every reader sees in their own
time zone. Fifteen ready-made templates (welcome and rules, detailed rules, FAQ, roles guide,
join the team, announcement, event, tournament, poll, update notes, giveaway, going live,
maintenance, links, partners) start you off; their dates are live times.

Before sending, the site checks the design against the server's own rules and shows, for each
webhook, which of its permissions the design lacks (embeds, files, own name and picture,
reactions, role and @everyone pings, threads, forum posts).

In seven languages (English, العربية, Deutsch, Français, Español, Русский, 简体中文), right to
left for Arabic.

## How it keeps your webhook safe

A webhook link is a password: anyone who has it can post in that channel. Zrzur Hooks:

- has no server of its own. The page is static files; your browser talks to the Zrzur API
  and its file server directly, and to nothing else (the Content Security Policy allows only
  those two). A file a block shows in place is uploaded to the file server first, with the
  token in a header, never in an address.
- only accepts links to the configured API, so a link cannot send your token elsewhere.
- keeps the link in memory unless you turn on "Remember these links on this device".
- never puts webhook links in saved designs or exported files.
- sends no cookies and no referrer, renders message text without HTML, and only lets
  `http(s)` addresses become links.
- does not load pictures from an imported design until you choose to show them.

## What is where

| Folder or file | What it is |
| --- | --- |
| [`src/`](./src) | The app |
| [`public/`](./public) | Icons, avatars and the headers the host sends |
| [`scripts/`](./scripts) | Checks, icon import and a stand-in server for tests |
| [`test/`](./test) | Tests |
| [`.github/`](./.github) | Checks that run on GitHub |
| [`index.html`](./index.html) | The page the app starts in |
| [`package.json`](./package.json), [`package-lock.json`](./package-lock.json), [`vite.config.ts`](./vite.config.ts), [`tsconfig.json`](./tsconfig.json) | The packages and the build settings |
| [`.env.example`](./.env.example) | The optional settings |
| [`PUBLIC_SOURCE_MANIFEST.json`](./PUBLIC_SOURCE_MANIFEST.json) | The list of reviewed files; `scripts/publication_guard.py` checks it |
| [`LICENSE`](./LICENSE), [`NOTICE`](./NOTICE) | The licence, and where the code comes from |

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

The Zrzur API and its file server (autumn, `cdn.` next to `api.`) must allow the site's origin
in CORS (for example `https://hooks.zrzur.com` in `crates/core/config/src/cors.rs` or
`ZRZUR_CORS_ORIGINS`; both read the same list), otherwise the browser blocks every request.

## What the webhook API offers, and what the site uses

Checked against the backend's `main` on 2026-12-09 (`crates/delta/src/routes/webhooks`,
`crates/core/models/src/v0/webhook_execute.rs`, `components.rs`).

| API | Site |
|---|---|
| `content`, `username`, `avatar_url`, `masquerade.colour` | yes |
| `embeds` (title, description, url, colour, author, fields, footer, timestamp, image, thumbnail; by address, `attachment://`, or a file id) | yes (`icon_url`: no, the app does not draw it) |
| `components`: link buttons, Text, Section, Gallery, File, Separator, Container | yes |
| interactive buttons and selects | no: only a webhook a bot made may send them, and a bot must answer them |
| `interactions.reactions`, `restrict_reactions` | yes |
| `replies` (up to 5), `allowed_mentions.replied_user` | yes, ping or not |
| `allowed_mentions.parse` | yes: nobody / people / + roles / + @everyone |
| `flags` 4 (no link previews), 4096 (silent) | yes |
| `?thread_id`, `thread_name`, `applied_tags` | yes |
| multipart `files[n]`, uploads by id (`/webhooks/{id}/attachments` on the file server) | yes, the second when a block shows the file |
| `GET /webhooks/{id}/{token}` with `permissions` | yes, for the warnings |
| `GET`/`PATCH`/`DELETE .../messages/{id}` | yes; an edit leaves unchanged embeds alone |
| `tts`, Slack and GitHub formats | no (ignored by the server / meant for other tools) |

## Licence

AGPL-3.0-only, see `LICENSE`. The fonts are IBM Plex (SIL Open Font License 1.1). See `NOTICE`.
The Zrzur name and logo are not covered by the code licence.
