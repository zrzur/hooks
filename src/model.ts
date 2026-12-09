// The message being designed. Plain data only: it is saved in the browser
// and in files, so it never holds a webhook link or a file's bytes.

export interface DraftField {
  id: string;
  name: string;
  value: string;
  inline: boolean;
}

export interface DraftEmbed {
  id: string;
  /** `#RRGGBB`, or empty for no colour */
  colour: string;
  authorName: string;
  authorUrl: string;
  authorIcon: string;
  title: string;
  url: string;
  description: string;
  fields: DraftField[];
  /** Large picture: a web address or `attachment://<file name>` */
  image: string;
  /** Small picture at the top end: a web address or `attachment://<file name>` */
  thumbnail: string;
  footerText: string;
  footerIcon: string;
  /** ISO 8601 time, or empty */
  timestamp: string;
}

export interface DraftButton {
  id: string;
  label: string;
  url: string;
  emoji: string;
}

export interface DraftRow {
  id: string;
  buttons: DraftButton[];
}

export interface DraftMessage {
  content: string;
  username: string;
  avatarUrl: string;
  embeds: DraftEmbed[];
  rows: DraftRow[];
  /** Sent without a notification */
  silent: boolean;
  /** No link previews */
  suppressEmbeds: boolean;
  /** In a forum channel: start a thread with this name */
  threadName: string;
  /** Let @everyone, @online and role mentions notify (needs the webhook's permission) */
  pingEveryone: boolean;
}

export interface Draft {
  id: string;
  name: string;
  message: DraftMessage;
  /** Milliseconds since 1970 */
  updatedAt: number;
  /** From someone else (a file, a sent message): its pictures wait for a click */
  picturesHeld?: boolean;
}

/** What the Zrzur server accepts (crates/core/models: messages.rs, components.rs) */
export const LIMITS = {
  content: 2000,
  username: 80,
  avatarUrl: 256,
  embeds: 10,
  title: 256,
  url: 256,
  description: 4096,
  fields: 25,
  fieldName: 256,
  fieldValue: 1024,
  authorName: 256,
  footerText: 2048,
  imageUrl: 2048,
  /** title, description, author, fields and footer of all embeds together */
  embedTotal: 6000,
  rows: 5,
  buttonsPerRow: 5,
  buttonLabel: 80,
  buttonUrl: 512,
  emoji: 32,
  threadName: 100,
  files: 5,
  /** bytes per file (the server's default) */
  fileBytes: 20_000_000,
  draftName: 80,
} as const;

let counter = 0;
/** A short id for list keys; not secret, not stored on any server */
export function newId(): string {
  counter += 1;
  return `${Date.now().toString(36)}${counter.toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

export function emptyField(): DraftField {
  return { id: newId(), name: "", value: "", inline: false };
}

export function emptyEmbed(): DraftEmbed {
  return {
    id: newId(),
    colour: "#E0195F",
    authorName: "",
    authorUrl: "",
    authorIcon: "",
    title: "",
    url: "",
    description: "",
    fields: [],
    image: "",
    thumbnail: "",
    footerText: "",
    footerIcon: "",
    timestamp: "",
  };
}

export function emptyButton(): DraftButton {
  return { id: newId(), label: "", url: "", emoji: "" };
}

export function emptyRow(): DraftRow {
  return { id: newId(), buttons: [emptyButton()] };
}

export function emptyMessage(): DraftMessage {
  return {
    content: "",
    username: "",
    avatarUrl: "",
    embeds: [],
    rows: [],
    silent: false,
    suppressEmbeds: false,
    threadName: "",
    pingEveryone: false,
  };
}

export function newDraft(name = ""): Draft {
  return { id: newId(), name, message: emptyMessage(), updatedAt: Date.now() };
}

/** Characters as people count them (an Arabic letter or an emoji is one) */
export function charCount(text: string): number {
  let n = 0;
  for (const _ of text) n += 1;
  return n;
}

/** Text of an embed that counts toward `embedTotal` */
export function embedText(embed: DraftEmbed): number {
  let n =
    charCount(embed.title) +
    charCount(embed.description) +
    charCount(embed.authorName) +
    charCount(embed.footerText);
  for (const field of embed.fields) n += charCount(field.name) + charCount(field.value);
  return n;
}

/** An embed with nothing a reader would see */
export function embedIsEmpty(embed: DraftEmbed): boolean {
  return (
    !embed.title.trim() &&
    !embed.description.trim() &&
    !embed.authorName.trim() &&
    !embed.footerText.trim() &&
    !embed.image.trim() &&
    !embed.thumbnail.trim() &&
    !embed.timestamp &&
    embed.fields.every((f) => !f.name.trim() && !f.value.trim())
  );
}
