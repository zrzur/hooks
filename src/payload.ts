// The message as the Zrzur API takes it (`DataWebhookExecute`,
// `DataWebhookEditMessage`), and back from a sent message for editing.

import { blocksFrom, blocksWire } from "./blocks.ts";
import { attachmentName, parseMessageLink } from "./links.ts";
import {
  emptyEmbed,
  emptyMessage,
  embedIsEmpty,
  newId,
  type DraftEmbed,
  type DraftMessage,
} from "./model.ts";

type Json = Record<string, unknown>;

/** Leave out what is empty: the server reads a missing field as "none" */
function put(target: Json, key: string, value: string) {
  const text = value.trim();
  if (text) target[key] = text;
}

function media(value: string): Json | undefined {
  const text = value.trim();
  if (!text) return undefined;
  return { url: text };
}

export function embedBody(embed: DraftEmbed): Json {
  const out: Json = {};
  put(out, "title", embed.title);
  // the description keeps its own spaces and new lines
  if (embed.description.trim()) out.description = embed.description;
  put(out, "url", embed.url);
  if (/^#[0-9A-Fa-f]{6}$/.test(embed.colour)) out.color = Number.parseInt(embed.colour.slice(1), 16);
  if (embed.authorName.trim()) {
    const author: Json = { name: embed.authorName.trim() };
    put(author, "url", embed.authorUrl);
    put(author, "icon_url", embed.authorIcon);
    out.author = author;
  }
  const fields = embed.fields
    .filter((f) => f.name.trim() && f.value.trim())
    .map((f) => ({ name: f.name.trim(), value: f.value, inline: f.inline }));
  if (fields.length) out.fields = fields;
  const image = media(embed.image);
  if (image) out.image = image;
  const thumbnail = media(embed.thumbnail);
  if (thumbnail) out.thumbnail = thumbnail;
  if (embed.footerText.trim()) {
    const footer: Json = { text: embed.footerText.trim() };
    put(footer, "icon_url", embed.footerIcon);
    out.footer = footer;
  }
  if (embed.timestamp) {
    const time = new Date(embed.timestamp);
    if (!Number.isNaN(time.getTime())) out.timestamp = time.toISOString();
  }
  return out;
}

export function componentsBody(message: DraftMessage): Json[] {
  return blocksWire(message.blocks);
}

/** Body of `POST /webhooks/{id}/{token}` */
export function sendBody(message: DraftMessage, fileNames: readonly string[] = []): Json {
  const body: Json = {};
  if (message.content.trim()) body.content = message.content;
  put(body, "username", message.username);
  put(body, "avatar_url", message.avatarUrl);
  // the name colour travels as a masquerade; name and picture above win over it
  if (/^#[0-9A-Fa-f]{6}$/.test(message.nameColour)) body.masquerade = { colour: message.nameColour.toUpperCase() };
  const embeds = message.embeds.filter((e) => !embedIsEmpty(e)).map(embedBody);
  if (embeds.length) body.embeds = embeds;
  const components = componentsBody(message);
  if (components.length) body.components = components;
  let flags = 0;
  if (message.suppressEmbeds) flags |= 1 << 2;
  if (message.silent) flags |= 1 << 12;
  if (flags) body.flags = flags;
  put(body, "thread_name", message.threadName);
  const reactions = message.reactions.map(reactionWire).filter(Boolean);
  if (reactions.length) {
    body.interactions = { reactions, restrict_reactions: message.restrictReactions };
  }
  const reply = parseMessageLink(message.replyTo);
  if (reply) body.replies = [{ id: reply, mention: message.replyMention, fail_if_not_exists: true }];
  // @everyone and role mentions notify only when asked for
  body.allowed_mentions = { parse: message.pingEveryone ? ["everyone", "roles", "users"] : ["users"] };
  if (fileNames.length) body.attachments = fileNames.map((filename, id) => ({ id, filename }));
  return body;
}

/** Body of `PATCH /webhooks/{id}/{token}/messages/{message}` */
export function editBody(message: DraftMessage): Json {
  return {
    content: message.content,
    embeds: message.embeds.filter((e) => !embedIsEmpty(e)).map(embedBody),
    components: componentsBody(message),
  };
}

/** File names that embeds point at with `attachment://` */
export function referencedFiles(message: DraftMessage): string[] {
  const names = new Set<string>();
  for (const embed of message.embeds) {
    for (const value of [embed.image, embed.thumbnail]) {
      const name = attachmentName(value);
      if (name) names.add(name);
    }
  }
  return [...names];
}

// --- back from the API ---------------------------------------------------

const text = (value: unknown, max = 10_000): string =>
  typeof value === "string" ? value.slice(0, max) : "";

const record = (value: unknown): Json | undefined =>
  value && typeof value === "object" && !Array.isArray(value) ? (value as Json) : undefined;

/** A sent message (`GET .../messages/{id}`) as a draft. Unknown parts are left out. */
export function messageToDraft(sent: unknown): DraftMessage {
  const m = record(sent) ?? {};
  const message = emptyMessage();
  message.content = text(m.content, 2000);
  const masquerade = record(m.masquerade);
  if (masquerade) {
    message.username = text(masquerade.name, 80);
    message.avatarUrl = text(masquerade.avatar, 256);
  }
  const embeds = Array.isArray(m.embeds) ? m.embeds : [];
  for (const raw of embeds.slice(0, 10)) {
    const e = record(raw);
    if (!e || e.type !== "Text") continue;
    const embed = emptyEmbed();
    embed.colour = /^#[0-9A-Fa-f]{6}$/.test(text(e.colour)) ? text(e.colour).toUpperCase() : "";
    embed.title = text(e.title, 256);
    embed.url = text(e.url, 256);
    embed.description = text(e.description, 4096);
    const author = record(e.author);
    if (author) {
      embed.authorName = text(author.name, 256);
      embed.authorUrl = text(author.url, 256);
      embed.authorIcon = text(author.icon_url, 256);
    }
    const fields = Array.isArray(e.fields) ? e.fields : [];
    embed.fields = fields.slice(0, 25).flatMap((raw) => {
      const f = record(raw);
      return f ? [{ id: newId(), name: text(f.name, 256), value: text(f.value, 1024), inline: f.inline === true }] : [];
    });
    // an uploaded picture cannot be sent again by address; it is left out
    embed.image = text(e.image_url, 2048);
    embed.thumbnail = text(e.thumbnail_url, 2048);
    const footer = record(e.footer);
    if (footer) {
      embed.footerText = text(footer.text, 2048);
      embed.footerIcon = text(footer.icon_url, 256);
    }
    const time = text(e.timestamp, 64);
    embed.timestamp = time && !Number.isNaN(new Date(time).getTime()) ? new Date(time).toISOString() : "";
    message.embeds.push(embed);
  }
  message.blocks = blocksFrom(m.components);
  const interactions = record(m.interactions);
  if (interactions && Array.isArray(interactions.reactions)) {
    message.reactions = interactions.reactions.slice(0, 20).map((r) => text(r, 32)).filter(Boolean);
    message.restrictReactions = interactions.restrict_reactions === true;
  }
  if (masquerade && typeof masquerade.colour === "string" && /^#[0-9A-Fa-f]{6}$/.test(masquerade.colour)) {
    message.nameColour = masquerade.colour.toUpperCase();
  }
  return message;
}

/** A custom emoji's id goes bare; `:id:` is how people paste it */
export function reactionWire(value: string): string {
  const v = value.trim();
  const custom = /^:?([0-9A-HJKMNP-TV-Z]{26}):?$/i.exec(v);
  return custom ? custom[1]!.toUpperCase() : v;
}
