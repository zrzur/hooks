// The webhook permissions a design needs, as the server checks them
// (crates/delta/src/routes/webhooks/delivery.rs; bits from
// crates/core/permissions/src/models/channel.rs). The server decides; this
// only says ahead of time what it would refuse or leave silent.

import type { Key } from "./i18n/index.ts";
import { referencedFiles } from "./payload.ts";
import type { DraftMessage } from "./model.ts";

export const PERMISSION = {
  SendMessage: 22n,
  SendEmbeds: 26n,
  UploadFiles: 27n,
  Masquerade: 28n,
  React: 29n,
  MentionEveryone: 37n,
  MentionRoles: 38n,
  SendMessageInThreads: 44n,
  CreateForumPosts: 45n,
} as const;

export type PermissionName = keyof typeof PERMISSION;

/** Names for people, in every language */
export const PERMISSION_TEXT: Record<PermissionName, Key> = {
  SendMessage: "perm.SendMessage",
  SendEmbeds: "perm.SendEmbeds",
  UploadFiles: "perm.UploadFiles",
  Masquerade: "perm.Masquerade",
  React: "perm.React",
  MentionEveryone: "perm.MentionEveryone",
  MentionRoles: "perm.MentionRoles",
  SendMessageInThreads: "perm.SendMessageInThreads",
  CreateForumPosts: "perm.CreateForumPosts",
};

export function has(bits: bigint, name: PermissionName): boolean {
  return (bits & (1n << PERMISSION[name])) !== 0n;
}

export interface Need {
  name: PermissionName;
  /** Without it the server refuses the message; otherwise it only stays silent */
  refused: boolean;
}

/** What sending (or editing) this design asks of the webhook */
export function needs(message: DraftMessage, fileCount: number, editing: boolean): Need[] {
  const out: Need[] = [{ name: "SendMessage", refused: true }];
  if (message.embeds.some((e) => Object.entries(e).some(([k, v]) => k !== "id" && k !== "fields" && typeof v === "string" && v.trim()) || e.fields.length)) {
    out.push({ name: "SendEmbeds", refused: true });
  }
  if (editing) return out;
  if (fileCount > 0 || referencedFiles(message).length > 0) out.push({ name: "UploadFiles", refused: true });
  if (message.username.trim() || message.avatarUrl.trim() || message.nameColour.trim()) {
    out.push({ name: "Masquerade", refused: true });
  }
  if (message.reactions.length) out.push({ name: "React", refused: true });
  if (message.threadLink.trim()) out.push({ name: "SendMessageInThreads", refused: true });
  if (message.threadName.trim()) out.push({ name: "CreateForumPosts", refused: true });
  const text = message.content;
  if ((message.notify === "roles" || message.notify === "everyone") && /<%[0-9A-HJKMNP-TV-Z]{26}>/i.test(text)) {
    out.push({ name: "MentionRoles", refused: false });
  }
  if (message.notify === "everyone" && /@(everyone|online)\b/.test(text)) {
    out.push({ name: "MentionEveryone", refused: false });
  }
  return out;
}

/** What the webhook lacks for this design; nothing when its permissions are unknown */
export function missing(bits: bigint | undefined, message: DraftMessage, fileCount: number, editing: boolean): Need[] {
  if (bits === undefined) return [];
  return needs(message, fileCount, editing).filter((n) => !has(bits, n.name));
}
