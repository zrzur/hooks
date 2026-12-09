// Checks a message against the server's rules before it is sent, so a
// person sees what to fix next to the field. The server checks again.

import { attachmentName, isWebAddress, parseMessageLink } from "./links.ts";
import {
  LIMITS,
  blockTextCount,
  charCount,
  componentCount,
  embedIsEmpty,
  embedText,
  type DraftBlock,
  type DraftButton,
  type DraftMedia,
  type DraftMessage,
} from "./model.ts";

export type IssueKey =
  | "nothing"
  | "too-long"
  | "bad-address"
  | "bad-picture"
  | "missing-file"
  | "bad-colour"
  | "too-many-embeds"
  | "too-many-fields"
  | "embed-total"
  | "empty-embed"
  | "field-needs-both"
  | "button-needs-label"
  | "button-needs-address"
  | "too-many-files"
  | "secret-link"
  | "too-many-rows"
  | "too-many-components"
  | "block-text-total"
  | "empty-block"
  | "needs-picture"
  | "too-many-reactions"
  | "bad-reaction"
  | "bad-reply";

export interface Issue {
  key: IssueKey;
  /** Where: "content", "embeds.0.title", "rows.1.buttons.2.url", ... */
  path: string;
  /** Numbers for the message, such as the limit */
  max?: number;
}

const COLOUR = /^#[0-9A-Fa-f]{6}$/;

export function checkMessage(message: DraftMessage, fileNames: readonly string[] = []): Issue[] {
  const issues: Issue[] = [];
  const long = (path: string, text: string, max: number) => {
    if (charCount(text) > max) issues.push({ key: "too-long", path, max });
  };
  const address = (path: string, text: string, max: number) => {
    if (!text) return;
    long(path, text, max);
    if (!isWebAddress(text)) issues.push({ key: "bad-address", path });
  };
  const picture = (path: string, text: string) => {
    if (!text) return;
    const name = attachmentName(text);
    if (name !== undefined) {
      if (!fileNames.includes(name)) issues.push({ key: "missing-file", path });
      return;
    }
    long(path, text, LIMITS.imageUrl);
    if (!isWebAddress(text)) issues.push({ key: "bad-picture", path });
  };

  long("content", message.content, LIMITS.content);
  long("username", message.username, LIMITS.username);
  address("avatarUrl", message.avatarUrl, LIMITS.avatarUrl);
  long("threadName", message.threadName, LIMITS.threadName);

  if (message.embeds.length > LIMITS.embeds) {
    issues.push({ key: "too-many-embeds", path: "embeds", max: LIMITS.embeds });
  }
  let total = 0;
  message.embeds.forEach((embed, i) => {
    const at = `embeds.${i}`;
    total += embedText(embed);
    if (embedIsEmpty(embed)) issues.push({ key: "empty-embed", path: at });
    if (embed.colour && !COLOUR.test(embed.colour)) issues.push({ key: "bad-colour", path: `${at}.colour` });
    long(`${at}.title`, embed.title, LIMITS.title);
    address(`${at}.url`, embed.url, LIMITS.url);
    long(`${at}.description`, embed.description, LIMITS.description);
    long(`${at}.authorName`, embed.authorName, LIMITS.authorName);
    address(`${at}.authorUrl`, embed.authorUrl, LIMITS.url);
    address(`${at}.authorIcon`, embed.authorIcon, LIMITS.url);
    long(`${at}.footerText`, embed.footerText, LIMITS.footerText);
    address(`${at}.footerIcon`, embed.footerIcon, LIMITS.url);
    picture(`${at}.image`, embed.image);
    picture(`${at}.thumbnail`, embed.thumbnail);
    if (embed.fields.length > LIMITS.fields) {
      issues.push({ key: "too-many-fields", path: `${at}.fields`, max: LIMITS.fields });
    }
    embed.fields.forEach((field, j) => {
      const fat = `${at}.fields.${j}`;
      const name = field.name.trim();
      const value = field.value.trim();
      if ((name || value) && !(name && value)) issues.push({ key: "field-needs-both", path: fat });
      long(`${fat}.name`, field.name, LIMITS.fieldName);
      long(`${fat}.value`, field.value, LIMITS.fieldValue);
    });
  });
  if (total > LIMITS.embedTotal) issues.push({ key: "embed-total", path: "embeds", max: LIMITS.embedTotal });

  const button = (at: string, b: DraftButton) => {
    if (!b.label.trim() && !b.emoji.trim()) issues.push({ key: "button-needs-label", path: `${at}.label` });
    long(`${at}.label`, b.label, LIMITS.buttonLabel);
    long(`${at}.emoji`, b.emoji, LIMITS.emoji);
    if (/\s/.test(b.emoji.trim())) issues.push({ key: "bad-reaction", path: `${at}.emoji` });
    if (!b.url) issues.push({ key: "button-needs-address", path: `${at}.url` });
    else address(`${at}.url`, b.url, LIMITS.buttonUrl);
  };
  const media = (at: string, m: DraftMedia) => {
    if (!m.url.trim()) issues.push({ key: "needs-picture", path: `${at}.url` });
    else address(`${at}.url`, m.url, LIMITS.buttonUrl);
    long(`${at}.description`, m.description, LIMITS.mediaDescription);
  };
  const blocks = (list: readonly DraftBlock[], base: string) => {
    const rows = list.filter((b) => b.kind === "buttons").length;
    if (rows > LIMITS.rows) issues.push({ key: "too-many-rows", path: base, max: LIMITS.rows });
    list.forEach((b, i) => {
      const at = `${base}.${i}`;
      switch (b.kind) {
        case "text":
          if (!b.text.trim()) issues.push({ key: "empty-block", path: `${at}.text` });
          break;
        case "section":
          if (b.paragraphs.every((p) => !p.trim())) issues.push({ key: "empty-block", path: `${at}.paragraphs.0` });
          if (b.accessory === "picture") media(`${at}.picture`, b.picture);
          if (b.accessory === "button") button(`${at}.button`, b.button);
          break;
        case "gallery":
          if (b.items.length === 0) issues.push({ key: "needs-picture", path: `${at}.items` });
          b.items.forEach((m, j) => media(`${at}.items.${j}`, m));
          break;
        case "buttons":
          if (b.buttons.length === 0) issues.push({ key: "empty-block", path: `${at}.buttons` });
          if (b.buttons.length > LIMITS.buttonsPerRow) {
            issues.push({ key: "too-many-rows", path: `${at}.buttons`, max: LIMITS.buttonsPerRow });
          }
          b.buttons.forEach((x, j) => button(`${at}.buttons.${j}`, x));
          break;
        case "card":
          if (b.accent && !COLOUR.test(b.accent)) issues.push({ key: "bad-colour", path: `${at}.accent` });
          if (b.children.length === 0) issues.push({ key: "empty-block", path: `${at}.children` });
          blocks(b.children, `${at}.children`);
          break;
        case "separator":
          break;
      }
    });
  };
  blocks(message.blocks, "blocks");
  if (componentCount(message.blocks) > LIMITS.components) {
    issues.push({ key: "too-many-components", path: "blocks", max: LIMITS.components });
  }
  if (blockTextCount(message.blocks) > LIMITS.blockText) {
    issues.push({ key: "block-text-total", path: "blocks", max: LIMITS.blockText });
  }

  if (message.nameColour && !COLOUR.test(message.nameColour)) issues.push({ key: "bad-colour", path: "nameColour" });
  if (message.reactions.length > LIMITS.reactions) {
    issues.push({ key: "too-many-reactions", path: "reactions", max: LIMITS.reactions });
  }
  message.reactions.forEach((r, i) => {
    if (!isReaction(r)) issues.push({ key: "bad-reaction", path: `reactions.${i}` });
  });
  if (message.replyTo.trim() && !parseMessageLink(message.replyTo)) issues.push({ key: "bad-reply", path: "replyTo" });

  if (fileNames.length > LIMITS.files) issues.push({ key: "too-many-files", path: "files", max: LIMITS.files });

  const hasEmbed = message.embeds.some((e) => !embedIsEmpty(e));
  if (!message.content.trim() && !hasEmbed && message.blocks.length === 0 && fileNames.length === 0) {
    issues.push({ key: "nothing", path: "content" });
  }
  // a webhook link is a password: it must never end up in the message itself
  if (WEBHOOK_LINK.test(JSON.stringify(message))) issues.push({ key: "secret-link", path: "" });
  return issues;
}

const WEBHOOK_LINK = /\/webhooks\/[0-9A-HJKMNP-TV-Z]{26}\/[A-Za-z0-9_-]{16,}/i;

/** A reaction the server takes: one emoji, or a custom emoji's id (optionally as :id:) */
export function isReaction(value: string): boolean {
  const v = value.trim();
  if (/^:?[0-9A-HJKMNP-TV-Z]{26}:?$/i.test(v)) return true;
  return v.length > 0 && v.length <= LIMITS.emoji && !/\s/.test(v) && /\p{Extended_Pictographic}|\p{Regional_Indicator}/u.test(v);
}
