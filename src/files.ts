// Saving designs: in the browser and as JSON files. Everything read back is
// untrusted (a file may come from a stranger): it is rebuilt field by field,
// cut to the server's limits, and anything unknown is dropped.

import {
  LIMITS,
  emptyEmbed,
  emptyMessage,
  newId,
  type Draft,
  type DraftEmbed,
  type DraftMessage,
} from "./model.ts";

/** Largest file we read (a full message is far smaller) */
export const MAX_FILE_BYTES = 512 * 1024;
const FORMAT = "zrzur-hooks";

type Obj = Record<string, unknown>;

const obj = (v: unknown): Obj | undefined =>
  v !== null && typeof v === "object" && !Array.isArray(v) ? (v as Obj) : undefined;
const arr = (v: unknown, max: number): unknown[] => (Array.isArray(v) ? v.slice(0, max) : []);
const str = (v: unknown, max: number): string => {
  if (typeof v !== "string") return "";
  // cut by characters, not UTF-16 units, so no half emoji is left
  let out = "";
  let n = 0;
  for (const c of v) {
    if (n >= max) break;
    out += c;
    n += 1;
  }
  return out;
};
const bool = (v: unknown): boolean => v === true;
const colourOf = (v: unknown): string => {
  if (typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= 0xffffff) {
    return `#${v.toString(16).padStart(6, "0").toUpperCase()}`;
  }
  const s = typeof v === "string" ? v.trim() : "";
  return /^#[0-9A-Fa-f]{6}$/.test(s) ? s.toUpperCase() : "";
};
const timeOf = (v: unknown): string => {
  if (typeof v !== "string" || v.length > 64) return "";
  const t = new Date(v);
  return Number.isNaN(t.getTime()) ? "" : t.toISOString();
};
/** `{ url }` (webhook form) or a plain string (our form) */
const mediaOf = (v: unknown): string => {
  const o = obj(v);
  return str(o ? o.url : v, LIMITS.imageUrl);
};

function embedFrom(raw: unknown): DraftEmbed | undefined {
  const e = obj(raw);
  if (!e) return undefined;
  const embed = emptyEmbed();
  embed.colour = colourOf(e.colour ?? e.color);
  embed.title = str(e.title, LIMITS.title);
  embed.url = str(e.url, LIMITS.url);
  embed.description = str(e.description, LIMITS.description);
  const author = obj(e.author);
  embed.authorName = str(author ? author.name : e.authorName, LIMITS.authorName);
  embed.authorUrl = str(author ? author.url : e.authorUrl, LIMITS.url);
  embed.authorIcon = str(author ? author.icon_url : e.authorIcon, LIMITS.url);
  embed.fields = arr(e.fields, LIMITS.fields).flatMap((raw) => {
    const f = obj(raw);
    return f
      ? [{ id: newId(), name: str(f.name, LIMITS.fieldName), value: str(f.value, LIMITS.fieldValue), inline: bool(f.inline) }]
      : [];
  });
  embed.image = mediaOf(e.image ?? e.image_url);
  embed.thumbnail = mediaOf(e.thumbnail ?? e.thumbnail_url);
  const footer = obj(e.footer);
  embed.footerText = str(footer ? footer.text : e.footerText, LIMITS.footerText);
  embed.footerIcon = str(footer ? footer.icon_url : e.footerIcon, LIMITS.url);
  embed.timestamp = timeOf(e.timestamp);
  return embed;
}

/**
 * A message from untrusted data: our own form (`username`, `avatarUrl`,
 * `rows`, ...) or the webhook body form (`avatar_url`, `components`,
 * `color`, `image.url`, ...) that other webhook tools export
 */
export function messageFrom(raw: unknown): DraftMessage {
  const m = obj(raw) ?? {};
  const message = emptyMessage();
  message.content = str(m.content, LIMITS.content);
  message.username = str(m.username, LIMITS.username);
  message.avatarUrl = str(m.avatarUrl ?? m.avatar_url, LIMITS.avatarUrl);
  message.embeds = arr(m.embeds, LIMITS.embeds).flatMap((e) => embedFrom(e) ?? []);
  message.threadName = str(m.threadName ?? m.thread_name, LIMITS.threadName);
  message.silent = bool(m.silent) || (typeof m.flags === "number" && (m.flags & (1 << 12)) !== 0);
  message.suppressEmbeds = bool(m.suppressEmbeds) || (typeof m.flags === "number" && (m.flags & (1 << 2)) !== 0);
  message.pingEveryone = bool(m.pingEveryone);
  // (importFile turns this off again: a stranger's file must not ping a server)

  // our rows, or ActionRows of link buttons
  const rows = Array.isArray(m.rows) ? m.rows : Array.isArray(m.components) ? m.components : [];
  for (const raw of rows.slice(0, LIMITS.rows)) {
    const row = obj(raw);
    if (!row) continue;
    const list = Array.isArray(row.buttons) ? row.buttons : row.type === "ActionRow" ? row.components : undefined;
    const buttons = arr(list, LIMITS.buttonsPerRow).flatMap((raw) => {
      const b = obj(raw);
      if (!b) return [];
      // only link buttons: anything that would call a bot is dropped
      if (b.type !== undefined && (b.type !== "Button" || b.style !== "Link")) return [];
      return [
        {
          id: newId(),
          label: str(b.label, LIMITS.buttonLabel),
          url: str(b.url, LIMITS.buttonUrl),
          emoji: str(typeof b.emoji === "string" ? b.emoji : "", LIMITS.emoji),
        },
      ];
    });
    if (buttons.length) message.rows.push({ id: newId(), buttons });
  }
  return message;
}

/** A design as a file: no webhook links, no ids that mean anything */
export function exportFile(draft: Draft): string {
  const { message } = draft;
  const clean = {
    format: FORMAT,
    version: 1,
    name: draft.name,
    message: {
      ...message,
      embeds: message.embeds.map(({ id: _id, fields, ...rest }) => ({
        ...rest,
        fields: fields.map(({ id: _fid, ...f }) => f),
      })),
      rows: message.rows.map((row) => ({ buttons: row.buttons.map(({ id: _bid, ...b }) => b) })),
    },
  };
  return `${JSON.stringify(clean, null, 2)}\n`;
}

export type ImportError = "too-big" | "not-json" | "not-a-design";

/** Read a file: one of ours, or a plain webhook body (`{ "content": ..., "embeds": [...] }`) */
export function importFile(text: string, name: string): { ok: true; draft: Draft } | { ok: false; error: ImportError } {
  if (text.length > MAX_FILE_BYTES) return { ok: false, error: "too-big" };
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, error: "not-json" };
  }
  const o = obj(data);
  if (!o) return { ok: false, error: "not-a-design" };
  const ours = o.format === FORMAT;
  // a body exported by another tool may wrap the message in `messages[0].data`
  const wrapped = obj(arr(o.messages, 1)[0]);
  const source = ours ? o.message : wrapped ? (obj(wrapped.data) ?? wrapped) : o;
  const s = obj(source);
  if (!s || !("content" in s || "embeds" in s || "components" in s || "rows" in s)) {
    return { ok: false, error: "not-a-design" };
  }
  const draft: Draft = {
    id: newId(),
    name: str(ours ? o.name : "", LIMITS.draftName) || str(name.replace(/\.json$/i, ""), LIMITS.draftName),
    message: messageFrom(s),
    updatedAt: Date.now(),
  };
  // a file never decides to ping everyone, and its pictures wait for a click
  draft.message.pingEveryone = false;
  draft.picturesHeld = true;
  return { ok: true, draft };
}

// --- in this browser --------------------------------------------------

const DRAFTS_KEY = "zrzur-hooks.drafts.v1";
const MAX_DRAFTS = 100;

export function loadDrafts(storage: Storage | undefined = globalThis.localStorage): Draft[] {
  if (!storage) return [];
  let data: unknown;
  try {
    data = JSON.parse(storage.getItem(DRAFTS_KEY) ?? "[]");
  } catch {
    return [];
  }
  return arr(data, MAX_DRAFTS).flatMap((raw) => {
    const d = obj(raw);
    if (!d) return [];
    const updatedAt = typeof d.updatedAt === "number" && Number.isFinite(d.updatedAt) ? d.updatedAt : 0;
    const draft: Draft = { id: newId(), name: str(d.name, LIMITS.draftName), message: messageFrom(d.message), updatedAt };
    if (d.picturesHeld === true) draft.picturesHeld = true;
    return [draft];
  });
}

export function saveDrafts(drafts: readonly Draft[], storage: Storage | undefined = globalThis.localStorage): boolean {
  if (!storage) return false;
  try {
    const list = [...drafts].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, MAX_DRAFTS);
    // the same clean form as a file: no links, no secrets
    storage.setItem(DRAFTS_KEY, JSON.stringify(list.map((d) => JSON.parse(exportFile(d)) as Obj).map((f, i) => ({
      name: f.name,
      message: f.message,
      updatedAt: list[i]!.updatedAt,
      picturesHeld: list[i]!.picturesHeld || undefined,
    }))));
    return true;
  } catch {
    // full or blocked storage: the design stays open, only not saved
    return false;
  }
}
