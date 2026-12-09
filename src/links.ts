// Webhook links and message links. A webhook link is a secret: these
// functions only read it, and accept it only for the configured API.

export interface WebhookRef {
  id: string;
  token: string;
}

/** Zrzur ids are ULIDs: 26 characters of Crockford base 32 */
const ULID = /^[0-9A-HJKMNP-TV-Z]{26}$/;
/** Webhook tokens are URL-safe random text */
const TOKEN = /^[A-Za-z0-9_-]{16,128}$/;

export function isUlid(text: string): boolean {
  return ULID.test(text);
}

/** The origin of an http(s) address, or undefined */
export function originOf(address: string): string | undefined {
  try {
    const url = new URL(address);
    if (url.protocol !== "https:" && url.protocol !== "http:") return undefined;
    return url.origin;
  } catch {
    return undefined;
  }
}

export type WebhookLinkError = "empty" | "not-a-link" | "other-host" | "not-a-webhook";

/**
 * Read `<api>/webhooks/<id>/<token>` from what was pasted. Only a link to
 * `apiBase` (same origin, same path prefix) is accepted, so a token is
 * never sent anywhere else.
 */
export function parseWebhookLink(
  pasted: string,
  apiBase: string,
): { ok: true; ref: WebhookRef } | { ok: false; error: WebhookLinkError } {
  const text = pasted.trim();
  if (!text) return { ok: false, error: "empty" };
  let url: URL;
  let api: URL;
  try {
    url = new URL(text);
    api = new URL(apiBase);
  } catch {
    return { ok: false, error: "not-a-link" };
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return { ok: false, error: "not-a-link" };
  if (url.origin !== api.origin || url.username || url.password) return { ok: false, error: "other-host" };
  const prefix = api.pathname.replace(/\/+$/, "");
  if (!url.pathname.startsWith(`${prefix}/webhooks/`)) return { ok: false, error: "not-a-webhook" };
  const rest = url.pathname.slice(prefix.length + "/webhooks/".length).split("/");
  // a trailing slash is fine; anything more (or a tool suffix such as /github) is not
  if (rest.length === 3 && rest[2] === "") rest.pop();
  if (rest.length !== 2) return { ok: false, error: "not-a-webhook" };
  const [id, token] = rest as [string, string];
  if (!isUlid(id) || !TOKEN.test(token)) return { ok: false, error: "not-a-webhook" };
  return { ok: true, ref: { id, token } };
}

/** The API address of a webhook; built here only, from a checked ref */
export function webhookEndpoint(apiBase: string, ref: WebhookRef): string {
  return `${apiBase.replace(/\/+$/, "")}/webhooks/${encodeURIComponent(ref.id)}/${encodeURIComponent(ref.token)}`;
}

/**
 * A message id from a message link (`.../channel/<channel>/<message>`,
 * with or without a server part) or a bare id
 */
export function parseMessageLink(pasted: string): string | undefined {
  const text = pasted.trim();
  if (isUlid(text)) return text;
  let url: URL;
  try {
    url = new URL(text);
  } catch {
    return undefined;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return undefined;
  const parts = url.pathname.split("/").filter(Boolean);
  const channel = parts.lastIndexOf("channel");
  if (channel < 0 || parts.length !== channel + 3) return undefined;
  const id = parts[channel + 2]!;
  return isUlid(id) ? id : undefined;
}

/** An address a reader may follow: http(s) without spaces */
export function isWebAddress(text: string): boolean {
  const value = text.trim();
  if (value !== text || !value) return false;
  if (/[\s\u0000-\u001F\u007F]/.test(value)) return false;
  const lower = value.toLowerCase();
  const rest = lower.startsWith("https://")
    ? value.slice(8)
    : lower.startsWith("http://")
      ? value.slice(7)
      : undefined;
  if (rest === undefined || !rest || rest.startsWith("/")) return false;
  return originOf(value) !== undefined;
}

/** `attachment://<name>`: a file sent with the same message */
export function attachmentName(text: string): string | undefined {
  return text.startsWith("attachment://") ? text.slice("attachment://".length) : undefined;
}

/**
 * `file:<id>`: a file already on the server, attached to the message being
 * edited. Kept so an edit does not drop the message's own pictures.
 */
export function storedFileId(text: string): string | undefined {
  const m = /^file:([0-9A-Za-z_-]{1,64})$/.exec(text);
  return m ? m[1] : undefined;
}

export function storedFile(id: string): string {
  return `file:${id}`;
}

/**
 * A channel's or thread's id from its link (`…/channel/<id>`, with or without
 * a message after it), or a bare id
 */
export function parseChannelLink(pasted: string): string | undefined {
  const text = pasted.trim();
  if (isUlid(text)) return text;
  let url: URL;
  try {
    url = new URL(text);
  } catch {
    return undefined;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return undefined;
  const parts = url.pathname.split("/").filter(Boolean);
  const channel = parts.lastIndexOf("channel");
  if (channel < 0 || parts.length < channel + 2 || parts.length > channel + 3) return undefined;
  const id = parts[channel + 1]!;
  return isUlid(id) ? id : undefined;
}
