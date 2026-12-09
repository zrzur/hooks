// Local test stack: a stand-in for the Zrzur webhook API (the routes and
// rules of crates/delta/src/routes/webhooks) on :14831, and the built site
// (dist-test) on :14830 with the headers production should send.
//
//   VITE_API_URL=http://127.0.0.1:14831 npx vite build --outDir dist-test
//   node scripts/test-stack.mjs
//
// Test values only: one made-up webhook. Every request is logged without
// its token, so a test can see where the page sends things.

import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";

const SITE_PORT = 14830;
const API_PORT = 14831;
const SITE_ORIGIN = `http://127.0.0.1:${SITE_PORT}`;
const DIST = new URL("../dist-test/", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");

const WEBHOOK = {
  id: "01JTESTWEBH00KAAAAAAAAAAAA",
  token: "zrzur_wh_TESTtokenTESTtokenTESTtokenTESTtokenTES",
  name: "Test announcements",
  channel_id: "01JTESTCHANNE1AAAAAAAAAAAA",
};
const SECOND = {
  id: "01JTESTWEBH00KBBBBBBBBBBBB",
  token: "zrzur_wh_SECONDtokenSECONDtokenSECONDtokenSECON",
  name: "Test rules",
  channel_id: "01JTESTCHANNE1BBBBBBBBBBBB",
};
const bits = (...n) => n.reduce((a, b) => a + 2 ** b, 0);
// the first may do everything but ping @everyone; the second only sends text and embeds
WEBHOOK.permissions = bits(22, 26, 27, 28, 29, 38, 44, 45);
SECOND.permissions = bits(22, 26);
const HOOKS = [WEBHOOK, SECOND];
/** a thread of the first webhook's channel */
const THREAD = "01JTESTTHREAD0000000000000";
const messages = new Map();
/** files uploaded for a webhook: id -> { hook, filename, used } */
const uploads = new Map();
export const log = [];

const ulid = () => {
  const chars = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
  let s = "01J";
  while (s.length < 26) s += chars[Math.floor(Math.random() * 32)];
  return s;
};

const len = (s) => [...(s ?? "")].length;
const web = (s) => typeof s === "string" && /^https?:\/\/[^\s/][^\s]*$/i.test(s);

function fail(type, extra = {}) {
  return { status: type === "NotFound" ? 404 : 400, body: { type, ...extra } };
}

/** The server's checks (messages.rs, components.rs), in short */
function check(body, fileCount, editing = false) {
  if (body.content !== undefined && typeof body.content !== "string") return fail("FailedValidation", { error: "content" });
  if (len(body.content) > 2000) return fail("FailedValidation", { error: "content is longer than 2000" });
  if (body.username !== undefined && (len(body.username) < 1 || len(body.username) > 80)) return fail("FailedValidation", { error: "username" });
  if (body.avatar_url !== undefined && !web(body.avatar_url)) return fail("FailedValidation", { error: "avatar_url" });
  const embeds = body.embeds ?? [];
  if (embeds.length > 10) return fail("TooManyEmbeds", { max: 10 });
  let total = 0;
  for (const e of embeds) {
    if (e.color !== undefined && (!Number.isInteger(e.color) || e.color > 0xffffff)) return fail("FailedValidation", { error: "color must be at most 0xFFFFFF" });
    if (len(e.title) > 256 || len(e.description) > 4096) return fail("FailedValidation", { error: "embed text" });
    for (const [what, u] of [["url", e.url], ["author url", e.author?.url], ["icon", e.author?.icon_url], ["footer icon", e.footer?.icon_url]]) {
      if (u !== undefined && (!web(u) || len(u) > 256)) return fail("FailedValidation", { error: `${what} must be an http or https address` });
    }
    for (const m of [e.image, e.thumbnail]) {
      if (m?.url !== undefined && !m.url.startsWith("attachment://") && !web(m.url)) return fail("FailedValidation", { error: "image" });
    }
    if ((e.fields ?? []).length > 25) return fail("FailedValidation", { error: "an embed has at most 25 fields" });
    total += len(e.title) + len(e.description) + len(e.author?.name) + len(e.footer?.text);
    for (const f of e.fields ?? []) {
      if (!f.name || !f.value || len(f.name) > 256 || len(f.value) > 1024) return fail("FailedValidation", { error: "field" });
      total += len(f.name) + len(f.value);
    }
  }
  if (total > 6000) return fail("FailedValidation", { error: "embeds hold more than 6000 characters" });
  // blocks, as backend crates/core/models/src/v0/components.rs checks them
  const budget = { parts: 0, text: 0 };
  const link = (b) => b?.type === "Button" && b.style === "Link" && web(b.url) && len(b.url) <= 512 && (b.label || b.emoji);
  const listed = (body.attachments ?? []).filter((x) => typeof x === "string");
  const attached = (id) => typeof id === "string" && listed.includes(id);
  const media = (m) => m && (m.url !== undefined ? web(m.url) && m.attachment === undefined : attached(m.attachment)) && len(m.description) <= 1024;
  const block = (c, nested) => {
    budget.parts += 1;
    switch (c.type) {
      case "ActionRow":
        if (!(c.components ?? []).length || c.components.length > 5) return "row";
        for (const b of c.components) {
          budget.parts += 1;
          // a webhook no bot made may carry link buttons only
          if (!link(b)) return "interactive components need a bot's webhook";
        }
        return undefined;
      case "Text":
        if (!c.content) return "empty text";
        budget.text += len(c.content);
        return undefined;
      case "Section":
        if (!Array.isArray(c.text) || c.text.length < 1 || c.text.length > 3) return "section text";
        if (c.button && c.thumbnail) return "a section has a button or a thumbnail, not both";
        for (const x of c.text) budget.text += len(x);
        if (c.button) { budget.parts += 1; if (!link(c.button)) return "section button"; }
        if (c.thumbnail) { budget.parts += 1; if (!media(c.thumbnail)) return "thumbnail"; }
        return undefined;
      case "Gallery":
        if (!(c.items ?? []).length || c.items.length > 10 || !c.items.every(media)) return "gallery";
        return undefined;
      case "File":
        if (!attached(c.attachment)) return "a block refers to a file that is not attached to this message";
        return undefined;
      case "Separator":
        if (c.spacing !== undefined && c.spacing !== "Small" && c.spacing !== "Large") return "spacing";
        return undefined;
      case "Container":
        if (nested) return "a container cannot hold a container";
        if (c.accent !== undefined && !/^#[0-9A-Fa-f]{6}$/.test(c.accent)) return "accent";
        if (!(c.components ?? []).length) return "empty container";
        if (c.components.filter((x) => x.type === "ActionRow").length > 5) return "rows";
        for (const x of c.components) { const e = block(x, true); if (e) return e; }
        return undefined;
      default:
        return `unknown block ${c.type}`;
    }
  };
  const components = body.components ?? [];
  if (components.filter((x) => x.type === "ActionRow").length > 5) return fail("FailedValidation", { error: "at most 5 rows" });
  for (const c of components) {
    const error = block(c, false);
    if (error) return fail("FailedValidation", { error });
  }
  if (budget.parts > 40) return fail("FailedValidation", { error: "at most 40 components" });
  if (budget.text > 4000) return fail("FailedValidation", { error: "blocks hold more than 4000 characters" });
  const reactions = body.interactions?.reactions ?? [];
  if (reactions.length > 20) return fail("FailedValidation", { error: "at most 20 reactions" });
  for (const r of reactions) {
    if (typeof r !== "string" || !(/^[0-9A-HJKMNP-TV-Z]{26}$/.test(r) || /^\p{Extended_Pictographic}|^\p{Regional_Indicator}|^[0-9#*]\u{FE0F}?\u{20E3}$/u.test(r))) {
      return fail("InvalidOperation");
    }
  }
  if (body.masquerade?.colour !== undefined && !/^#[0-9A-Fa-f]{6}$/.test(body.masquerade.colour)) return fail("FailedValidation", { error: "colour" });
  for (const r of body.replies ?? []) {
    if (!/^[0-9A-HJKMNP-TV-Z]{26}$/.test(r.id)) return fail("FailedValidation", { error: "reply" });
  }
  const tags = body.applied_tags ?? [];
  if (tags.length > 5 || !tags.every((x) => /^[0-9A-HJKMNP-TV-Z]{26}$/.test(x))) return fail("FailedValidation", { error: "applied_tags" });
  if (tags.length && !body.thread_name) return fail("FailedValidation", { error: "applied_tags need thread_name" });
  const am = body.allowed_mentions;
  if (am && (!Array.isArray(am.parse) || !am.parse.every((x) => ["everyone", "roles", "users"].includes(x)))) {
    return fail("FailedValidation", { error: "allowed_mentions" });
  }
  if (fileCount + listed.length > 5) return fail("TooManyAttachments", { max: 5 });
  if (!editing && !body.content && !embeds.length && !(body.components ?? []).length && !fileCount) {
    return fail("EmptyMessage");
  }
  return undefined;
}

/** A sent message in the API's shape */
function stored(hook, body, files, id = ulid()) {
  return {
    _id: id,
    channel: hook.channel_id,
    author: hook.id,
    webhook: { name: body.username ?? hook.name, avatar: body.avatar_url ?? null },
    content: body.content ?? "",
    masquerade:
      body.username || body.avatar_url || body.masquerade?.colour
        ? { name: body.username, avatar: body.avatar_url, colour: body.masquerade?.colour }
        : undefined,
    interactions: body.interactions,
    replies: (body.replies ?? []).map((r) => r.id),
    embeds: (body.embeds ?? []).map((e) => ({
      type: "Text",
      title: e.title,
      description: e.description,
      url: e.url,
      colour: e.color !== undefined ? `#${e.color.toString(16).padStart(6, "0").toUpperCase()}` : undefined,
      author: e.author,
      fields: e.fields,
      footer: e.footer,
      timestamp: e.timestamp,
      image_url: e.image?.url?.startsWith("attachment://") ? undefined : e.image?.url,
      thumbnail_url: e.thumbnail?.url?.startsWith("attachment://") ? undefined : e.thumbnail?.url,
      media:
        typeof e.image === "string"
          ? { _id: e.image, tag: "attachments", filename: uploads.get(e.image)?.filename }
          : e.image?.url?.startsWith("attachment://")
            ? { filename: e.image.url.slice(13) }
            : undefined,
      thumbnail: typeof e.thumbnail === "string" ? { _id: e.thumbnail, tag: "attachments" } : undefined,
    })),
    components: body.components,
    attachments: [
      ...files.map((f) => ({ filename: f })),
      ...(body.attachments ?? []).filter((x) => typeof x === "string").map((id) => ({ _id: id, tag: "attachments", filename: uploads.get(id)?.filename })),
    ],
    flags: body.flags,
    thread_name: body.thread_name,
    applied_tags: body.applied_tags,
    thread_id: body.thread_id,
    allowed_mentions: body.allowed_mentions,
  };
}

async function readBody(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 30_000_000) throw new Error("too big");
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

/** Enough multipart for this test: payload_json and files[n] */
function multipart(buffer, type) {
  const boundary = /boundary=(?:"([^"]+)"|([^;]+))/.exec(type);
  if (!boundary) return { body: {}, files: [] };
  const text = buffer.toString("latin1");
  const parts = text.split(`--${boundary[1] ?? boundary[2]}`).slice(1, -1);
  let body = {};
  const files = [];
  for (const part of parts) {
    const [head, ...rest] = part.split("\r\n\r\n");
    const name = /name="([^"]+)"/.exec(head)?.[1];
    const filename = /filename="([^"]*)"/.exec(head)?.[1];
    const value = rest.join("\r\n\r\n").replace(/\r\n$/, "");
    if (name === "payload_json") body = JSON.parse(Buffer.from(value, "latin1").toString("utf8"));
    else if (/^files\[\d+\]$/.test(name ?? "") || name === "file") files.push(Buffer.from(filename ?? "", "latin1").toString("utf8"));
  }
  return { body, files };
}

function cors(req, res) {
  const origin = req.headers.origin;
  // only the test site may read answers, as the real API lists its sites
  if (origin === SITE_ORIGIN) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, PATCH, DELETE");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, x-webhook-token");
    res.setHeader("Access-Control-Max-Age", "600");
  }
}

const api = createServer(async (req, res) => {
  cors(req, res);
  const url = new URL(req.url, `http://127.0.0.1:${API_PORT}`);
  const safePath = url.pathname.replace(/zrzur_wh_[A-Za-z0-9_-]+/g, "<token>");
  const entry = { method: req.method, path: safePath, origin: req.headers.origin ?? "", cookie: !!req.headers.cookie, referer: req.headers.referer ?? "" };
  log.push(entry);
  console.log(`[api] ${req.method} ${safePath} origin=${entry.origin} cookie=${entry.cookie} referer=${entry.referer || "-"}`);
  const send = (status, body) => {
    if (body === undefined) {
      res.writeHead(status);
      return res.end();
    }
    res.writeHead(status, { "Content-Type": "application/json" });
    res.end(JSON.stringify(body));
  };
  if (req.method === "OPTIONS") return send(204);
  if (url.pathname === "/__log") return send(200, log);

  // the file server (autumn): a webhook's own uploads, its token in a header
  const up = /^\/autumn\/webhooks\/([^/]+)\/attachments$/.exec(url.pathname);
  if (up && req.method === "POST") {
    const hook = HOOKS.find((h) => h.id === up[1]);
    if (!hook || req.headers["x-webhook-token"] !== hook.token) return send(401, { type: "NotAuthenticated" });
    const raw = await readBody(req);
    const { files } = multipart(raw, req.headers["content-type"] ?? "");
    if (files.length !== 1) return send(400, { type: "FailedValidation", error: "one file" });
    const id = ulid();
    uploads.set(id, { hook: hook.id, filename: files[0], used: false });
    console.log(`[files] ${hook.id.slice(-4)} uploaded ${files[0]} as ${id}`);
    return send(200, { id });
  }
  /** claim uploaded files once, for this webhook, as the server does */
  const claim = (hook, ids) => {
    for (const id of ids) {
      const f = uploads.get(id);
      if (!f || f.used || f.hook !== hook.id) return false;
    }
    for (const id of ids) uploads.get(id).used = true;
    return true;
  };
  const embedIds = (body) => (body.embeds ?? []).flatMap((e) => [e.image, e.thumbnail]).filter((x) => typeof x === "string");

  const m = /^\/webhooks\/([^/]+)\/([^/]+)(?:\/messages\/([^/]+))?$/.exec(url.pathname);
  if (!m) return send(404, { type: "NotFound" });
  const hook = HOOKS.find((h) => h.id === m[1]);
  if (!hook || hook.token !== m[2]) return send(404, { type: "NotFound" });
  const messageId = m[3];

  try {
    if (!messageId && req.method === "GET") {
      return send(200, { id: hook.id, name: hook.name, avatar: null, channel_id: hook.channel_id, permissions: hook.permissions });
    }
    if (!messageId && req.method === "POST") {
      const raw = await readBody(req);
      const type = req.headers["content-type"] ?? "";
      const { body, files } = type.startsWith("multipart/") ? multipart(raw, type) : { body: JSON.parse(raw.toString("utf8") || "{}"), files: [] };
      const problem = check(body, files.length);
      if (problem) return send(problem.status, problem.body);
      const thread = url.searchParams.get("thread_id");
      if (thread && (hook !== WEBHOOK || thread !== THREAD)) return send(404, { type: "UnknownChannel" });
      if (thread) body.thread_id = thread;
      const has = (n) => (hook.permissions & 2 ** n) !== 0 || Math.floor(hook.permissions / 2 ** n) % 2 === 1;
      if ((body.username || body.avatar_url || body.masquerade) && !has(28)) return send(403, { type: "MissingPermission", permission: "Masquerade" });
      if ((body.embeds ?? []).length && !has(26)) return send(403, { type: "MissingPermission", permission: "SendEmbeds" });
      if (body.interactions?.reactions?.length && !has(29)) return send(403, { type: "MissingPermission", permission: "React" });
      const ids = [...(body.attachments ?? []).filter((x) => typeof x === "string"), ...embedIds(body)];
      if ((files.length || ids.length) && !has(27)) return send(403, { type: "MissingPermission", permission: "UploadFiles" });
      if (!claim(hook, ids)) return send(404, { type: "NotFound" });
      for (const e of body.embeds ?? []) {
        for (const media of [e.image, e.thumbnail]) {
          const name = media?.url?.startsWith("attachment://") ? media.url.slice(13) : undefined;
          if (name && !files.includes(name)) return send(400, { type: "FailedValidation", error: `no file named ${name} in this request` });
        }
      }
      const message = stored(hook, body, files);
      messages.set(message._id, { hook: hook.id, message });
      console.log(`[api]   stored ${message._id}: ${JSON.stringify(body).slice(0, 300)}`);
      return send(200, url.searchParams.get("wait") === "true" ? message : undefined);
    }
    const found = messages.get(messageId);
    if (!found || found.hook !== hook.id) return send(404, { type: "NotFound" });
    if (req.method === "GET") return send(200, found.message);
    if (req.method === "DELETE") {
      messages.delete(messageId);
      return send(204);
    }
    if (req.method === "PATCH") {
      const body = JSON.parse((await readBody(req)).toString("utf8") || "{}");
      // an edit's blocks may name the message's own files
      const own = (found.message.attachments ?? []).map((a) => a._id).filter(Boolean);
      const problem = check({ ...body, attachments: own }, 0, true);
      if (problem) return send(problem.status, problem.body);
      // a file is used once: the server refuses one an embed already uses
      if (!claim(hook, embedIds(body))) return send(404, { type: "NotFound" });
      if (body.embeds === undefined) body.keepEmbeds = true;
      const next = stored(hook, { ...body, username: found.message.masquerade?.name, avatar_url: found.message.masquerade?.avatar, masquerade: found.message.masquerade, interactions: found.message.interactions }, [], messageId);
      if (body.keepEmbeds) next.embeds = found.message.embeds;
      next.attachments = found.message.attachments;
      found.message = next;
      return send(200, next);
    }
  } catch (error) {
    return send(400, { type: "FailedValidation", error: String(error).slice(0, 200) });
  }
  return send(405, { type: "MethodNotAllowed" });
});

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".json": "application/json",
};

const site = createServer(async (req, res) => {
  const url = new URL(req.url, SITE_ORIGIN);
  let path = normalize(decodeURIComponent(url.pathname)).replace(/^([\\/])+/, "");
  if (!path || path.endsWith("/") || path.endsWith("\\")) path += "index.html";
  if (path.includes("..")) {
    res.writeHead(400);
    return res.end();
  }
  try {
    const data = await readFile(join(DIST, path));
    const html = await readFile(join(DIST, "index.html"), "utf8");
    const csp = /http-equiv="Content-Security-Policy" content="([^"]+)"/.exec(html)?.[1] ?? "";
    res.writeHead(200, {
      "Content-Type": TYPES[extname(path)] ?? "application/octet-stream",
      // what production should send (README, "Deploy")
      "Content-Security-Policy": `${csp}; frame-ancestors 'none'`,
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
      "Cross-Origin-Opener-Policy": "same-origin",
      "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=()",
      "Cache-Control": "no-store",
    });
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end("not found");
  }
});

api.listen(API_PORT, "127.0.0.1", () => console.log(`[api] test API on http://127.0.0.1:${API_PORT}`));
site.listen(SITE_PORT, "127.0.0.1", () => console.log(`[site] ${SITE_ORIGIN} (dist-test)`));
console.log(`[test] webhook 1: http://127.0.0.1:${API_PORT}/webhooks/${WEBHOOK.id}/${WEBHOOK.token}`);
console.log(`[test] webhook 2: http://127.0.0.1:${API_PORT}/webhooks/${SECOND.id}/${SECOND.token}`);
