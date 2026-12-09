// Checks a message against the server's rules before it is sent, so a
// person sees what to fix next to the field. The server checks again.

import { attachmentName, isWebAddress } from "./links.ts";
import { LIMITS, charCount, embedIsEmpty, embedText, type DraftMessage } from "./model.ts";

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
  | "secret-link";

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

  message.rows.forEach((row, i) => {
    row.buttons.forEach((button, j) => {
      const at = `rows.${i}.buttons.${j}`;
      if (!button.label.trim() && !button.emoji.trim()) issues.push({ key: "button-needs-label", path: `${at}.label` });
      long(`${at}.label`, button.label, LIMITS.buttonLabel);
      long(`${at}.emoji`, button.emoji, LIMITS.emoji);
      if (!button.url) issues.push({ key: "button-needs-address", path: `${at}.url` });
      else address(`${at}.url`, button.url, LIMITS.buttonUrl);
    });
  });

  if (fileNames.length > LIMITS.files) issues.push({ key: "too-many-files", path: "files", max: LIMITS.files });

  const hasEmbed = message.embeds.some((e) => !embedIsEmpty(e));
  const hasButton = message.rows.some((r) => r.buttons.length > 0);
  if (!message.content.trim() && !hasEmbed && !hasButton && fileNames.length === 0) {
    issues.push({ key: "nothing", path: "content" });
  }
  // a webhook link is a password: it must never end up in the message itself
  if (WEBHOOK_LINK.test(JSON.stringify(message))) issues.push({ key: "secret-link", path: "" });
  return issues;
}

const WEBHOOK_LINK = /\/webhooks\/[0-9A-HJKMNP-TV-Z]{26}\/[A-Za-z0-9_-]{16,}/i;
