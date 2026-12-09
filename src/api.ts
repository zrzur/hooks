// Calls to the Zrzur API, straight from the browser. Every address is built
// from a checked webhook ref and the configured API base, nothing else.

import { webhookEndpoint, type WebhookRef } from "./links.ts";

export const API_BASE: string = (import.meta.env?.VITE_API_URL as string | undefined) || "https://api.zrzur.com";
export const APP_URL: string = (import.meta.env?.VITE_APP_URL as string | undefined) || "https://app.zrzur.com";

export interface WebhookInfo {
  id: string;
  name: string;
  /** Picture address on the file server, if the webhook has one */
  avatarUrl?: string;
  channelId: string;
}

/** What went wrong, for the person: a known kind, or the server's own word */
export class ApiError extends Error {
  constructor(
    readonly kind: string,
    readonly status: number,
    readonly detail?: string,
    readonly retryAfter?: number,
  ) {
    super(kind);
  }
}

const TIMEOUT_MS = 30_000;

async function call(method: string, address: string, body?: BodyInit, json = false): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  let response: Response;
  try {
    response = await fetch(address, {
      method,
      body,
      headers: json ? { "Content-Type": "application/json" } : undefined,
      // no cookies, no referrer: the link itself is the only credential
      credentials: "omit",
      referrerPolicy: "no-referrer",
      cache: "no-store",
      redirect: "error",
      signal: controller.signal,
    });
  } catch (error) {
    throw new ApiError(controller.signal.aborted ? "Timeout" : "Network", 0);
  } finally {
    clearTimeout(timer);
  }
  if (response.status === 204) return undefined;
  let data: unknown;
  const text = await response.text();
  try {
    data = text ? JSON.parse(text) : undefined;
  } catch {
    data = undefined;
  }
  if (!response.ok) {
    const record = data && typeof data === "object" ? (data as Record<string, unknown>) : {};
    const kind = typeof record.type === "string" ? record.type.slice(0, 64) : `Http${response.status}`;
    const detail = typeof record.error === "string" ? record.error.slice(0, 300) : undefined;
    const retry =
      typeof record.retry_after === "number" ? record.retry_after : Number(response.headers.get("retry-after")) || undefined;
    throw new ApiError(kind, response.status, detail, retry);
  }
  return data;
}

function info(data: unknown): WebhookInfo {
  const r = (data ?? {}) as Record<string, unknown>;
  return {
    id: String(r.id ?? ""),
    name: typeof r.name === "string" ? r.name.slice(0, 80) : "",
    // the picture: a file id, or a file object with `_id` and `tag`
    avatarUrl: avatarOf(r.avatar),
    channelId: typeof r.channel_id === "string" ? r.channel_id : "",
  };
}

function avatarOf(avatar: unknown): string | undefined {
  if (typeof avatar === "string") return avatarAddress(avatar, "avatars");
  if (avatar && typeof avatar === "object") {
    const file = avatar as Record<string, unknown>;
    if (typeof file._id === "string") return avatarAddress(file._id, typeof file.tag === "string" ? file.tag : "avatars");
  }
  return undefined;
}

/** The file server's address for a file id (`cdn` next to `api`) */
export function fileAddress(id: string, tag: string): string | undefined {
  return avatarAddress(id, tag);
}

function avatarAddress(id: string, tag: string): string | undefined {
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(id)) return undefined;
  const bucket = /^[a-z_]{1,32}$/.test(tag) ? tag : "avatars";
  try {
    const api = new URL(API_BASE);
    const cdn = api.hostname.startsWith("api.") ? `${api.protocol}//cdn.${api.hostname.slice(4)}` : `${api.origin}/autumn`;
    return `${cdn}/${bucket}/${id}`;
  } catch {
    return undefined;
  }
}

export async function getWebhook(ref: WebhookRef): Promise<WebhookInfo> {
  return info(await call("GET", webhookEndpoint(API_BASE, ref)));
}

export interface SendFile {
  name: string;
  file: Blob;
}

/** Send a new message; answers the message the server made */
export async function sendMessage(
  ref: WebhookRef,
  body: Record<string, unknown>,
  files: readonly SendFile[] = [],
  threadId?: string,
): Promise<unknown> {
  const query = new URLSearchParams({ wait: "true" });
  if (threadId) query.set("thread_id", threadId);
  const address = `${webhookEndpoint(API_BASE, ref)}?${query}`;
  if (!files.length) return call("POST", address, JSON.stringify(body), true);
  const form = new FormData();
  form.append("payload_json", JSON.stringify(body));
  files.forEach((f, i) => form.append(`files[${i}]`, f.file, f.name));
  return call("POST", address, form);
}

export async function getMessage(ref: WebhookRef, messageId: string): Promise<unknown> {
  return call("GET", `${webhookEndpoint(API_BASE, ref)}/messages/${encodeURIComponent(messageId)}`);
}

export async function editMessage(ref: WebhookRef, messageId: string, body: Record<string, unknown>): Promise<unknown> {
  return call(
    "PATCH",
    `${webhookEndpoint(API_BASE, ref)}/messages/${encodeURIComponent(messageId)}`,
    JSON.stringify(body),
    true,
  );
}

export async function deleteMessage(ref: WebhookRef, messageId: string): Promise<void> {
  await call("DELETE", `${webhookEndpoint(API_BASE, ref)}/messages/${encodeURIComponent(messageId)}`);
}
