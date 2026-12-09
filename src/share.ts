// A design as a link: the exported file, compressed, after `#d=`. The part
// after `#` never leaves the browser (it is not sent to any server), so a
// shared design is stored nowhere. Opening one works like importing a file:
// its pictures wait, and it cannot ping @everyone or roles.

import { exportFile, importFile, type ImportResult } from "./files.ts";
import type { Draft } from "./model.ts";

const PREFIX = "#d=";
/** Longer links break in chats and some browsers */
export const MAX_LINK = 16_000;

function toBase64Url(bytes: Uint8Array): string {
  let text = "";
  for (const b of bytes) text += String.fromCharCode(b);
  return btoa(text).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(text: string): Uint8Array {
  const plain = atob(text.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(plain, (c) => c.charCodeAt(0));
}

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream, max: number): Promise<Uint8Array> {
  const reader = new Blob([bytes as Uint8Array<ArrayBuffer>]).stream().pipeThrough(stream).getReader();
  const parts: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    // a link must not unpack into something huge
    if (size > max) {
      await reader.cancel();
      throw new Error("too big");
    }
    parts.push(value);
  }
  const out = new Uint8Array(size);
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

/** The link for a design, or undefined when it would be too long */
export async function shareLink(draft: Draft, base: string): Promise<string | undefined> {
  const raw = new TextEncoder().encode(exportFile(draft));
  const packed = await pipe(raw, new CompressionStream("deflate-raw"), Infinity);
  const link = `${base}${PREFIX}${toBase64Url(packed)}`;
  return link.length > MAX_LINK ? undefined : link;
}

/** A design from the address's `#d=…`, if it has one */
export async function designFromHash(hash: string): Promise<ImportResult | undefined> {
  if (!hash.startsWith(PREFIX)) return undefined;
  const data = hash.slice(PREFIX.length);
  if (!data || data.length > MAX_LINK || !/^[A-Za-z0-9_-]+$/.test(data)) return { ok: false, error: "not-a-design" };
  try {
    const bytes = await pipe(fromBase64Url(data), new DecompressionStream("deflate-raw"), 512 * 1024);
    return importFile(new TextDecoder().decode(bytes), "link");
  } catch {
    return { ok: false, error: "not-a-design" };
  }
}
