// Try the built site against the real Zrzur API from this machine, before
// hooks.zrzur.com is in the backend's CORS list. Serves a build made with
// VITE_API_URL=http://127.0.0.1:<port> and forwards /webhooks/* to the API
// and /autumn/* to the file server, server to server (no Origin, no cookies),
// so the browser only ever talks to one local origin.
//
//   VITE_API_URL=http://127.0.0.1:14841 npx vite build --outDir dist-live
//   node scripts/live-proxy.mjs dist-live 14841 https://api.zrzur.com https://cdn.zrzur.com
//
// Paste webhook links as http://127.0.0.1:14841/webhooks/<id>/<token>.
// Tokens are never logged.

import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";

const [dir = "dist-live", port = "14841", api = "https://api.zrzur.com", files = "https://cdn.zrzur.com"] = process.argv.slice(2);

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".json": "application/json",
  ".woff2": "font/woff2",
};
const PASS = ["content-type", "content-length", "x-webhook-token", "accept"];
const hide = (path) => path.replace(/(\/webhooks\/[0-9A-Z]{26}\/)(?!attachments(?:$|[/?]))[^/?]+/, "$1<token>");

async function forward(req, res, target) {
  const headers = {};
  for (const h of PASS) if (req.headers[h]) headers[h] = req.headers[h];
  const hasBody = !["GET", "HEAD"].includes(req.method);
  const upstream = await fetch(target, {
    method: req.method,
    headers,
    body: hasBody ? req : undefined,
    duplex: hasBody ? "half" : undefined,
    redirect: "manual",
  });
  const out = {};
  for (const h of ["content-type", "retry-after", "x-ratelimit-reset-after", "x-ratelimit-remaining", "location"]) {
    const v = upstream.headers.get(h);
    if (v) out[h] = v;
  }
  res.writeHead(upstream.status, out);
  res.end(Buffer.from(await upstream.arrayBuffer()));
  console.log(`[live] ${req.method} ${hide(new URL(target).pathname)} → ${upstream.status}`);
}

createServer(async (req, res) => {
  try {
    const url = new URL(req.url ?? "/", "http://local");
    if (url.pathname.startsWith("/webhooks/")) return await forward(req, res, `${api}${url.pathname}${url.search}`);
    if (url.pathname.startsWith("/autumn/")) return await forward(req, res, `${files}${url.pathname.slice(7)}${url.search}`);
    let path = normalize(decodeURIComponent(url.pathname)).replace(/^([/\\])+/, "");
    if (path.includes("..")) throw new Error("bad path");
    let body;
    try {
      body = await readFile(join(dir, path || "index.html"));
    } catch {
      path = "index.html";
      body = await readFile(join(dir, path));
    }
    res.writeHead(200, { "content-type": TYPES[extname(path || "index.html")] ?? "application/octet-stream", "cache-control": "no-store" });
    res.end(body);
  } catch (e) {
    res.writeHead(502, { "content-type": "text/plain" });
    res.end("proxy error");
    console.log(`[live] error: ${e.message}`);
  }
}).listen(Number(port), "127.0.0.1", () => console.log(`[live] http://127.0.0.1:${port} → ${api} and ${files}`));
