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

/**
 * A picture in a gallery or beside a section, or the file of a file block:
 * a web address, `attachment://<name>` for a file added here, or
 * `file:<id>` for a file already on the message being edited
 */
export interface DraftMedia {
  id: string;
  url: string;
  /** Alternative text for screen readers */
  description: string;
  spoiler: boolean;
}

/**
 * A block of the message's components, as the app's own designer builds them
 * (Message Studio): text, a section with a picture or a button beside it, a
 * gallery, a line, a row of link buttons, or a card around other blocks.
 * One shape for every kind keeps the editor and the saved form simple; only
 * the fields of its kind are sent.
 */
export type BlockKind = "text" | "section" | "gallery" | "separator" | "buttons" | "file" | "card";

export interface DraftBlock {
  id: string;
  kind: BlockKind;
  /** text: its Markdown */
  text: string;
  /** section: one to three paragraphs */
  paragraphs: string[];
  /** section: what sits beside it */
  accessory: "none" | "picture" | "button";
  /** section: the picture beside it; file: the file shown in place */
  picture: DraftMedia;
  button: DraftButton;
  /** gallery: one to ten pictures */
  items: DraftMedia[];
  /** separator: a visible line, and large space */
  divider: boolean;
  large: boolean;
  /** buttons: up to five link buttons */
  buttons: DraftButton[];
  /** card: colour strip `#RRGGBB` or empty, hidden until revealed, the blocks inside */
  accent: string;
  spoiler: boolean;
  children: DraftBlock[];
}

export interface DraftMessage {
  content: string;
  username: string;
  avatarUrl: string;
  /** Name colour `#RRGGBB`, or empty */
  nameColour: string;
  embeds: DraftEmbed[];
  /** Components: cards, text, pictures, lines and link buttons */
  blocks: DraftBlock[];
  /** Reactions already under the message: emoji, or custom emoji ids */
  reactions: string[];
  /** Only these reactions may be added */
  restrictReactions: boolean;
  /** Reply to this message (link or id), or empty */
  replyTo: string;
  /** The reply pings the author of that message */
  replyMention: boolean;
  /** Sent without a notification */
  silent: boolean;
  /** No link previews */
  suppressEmbeds: boolean;
  /** Post into this existing thread of the webhook's channel (link or id), or empty */
  threadLink: string;
  /** In a forum channel: start a thread with this name */
  threadName: string;
  /** Tags of that new forum thread: ids, separated by spaces or commas */
  forumTags: string;
  /** Who the mentions in the text may notify (`allowed_mentions`) */
  notify: Notify;
}

/**
 * none: nobody; users: people mentioned by name; roles: also roles;
 * everyone: also @everyone and @online. Roles and @everyone also need the
 * webhook's own permission.
 */
export type Notify = "none" | "users" | "roles" | "everyone";
export const NOTIFY: readonly Notify[] = ["none", "users", "roles", "everyone"];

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
  /** every block, component and accessory of the message */
  components: 40,
  /** text of all text blocks and sections together */
  blockText: 4000,
  sectionTexts: 3,
  galleryItems: 10,
  mediaDescription: 1024,
  reactions: 20,
  buttonLabel: 80,
  buttonUrl: 512,
  emoji: 32,
  threadName: 100,
  forumTags: 5,
  replies: 5,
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

export function emptyMedia(): DraftMedia {
  return { id: newId(), url: "", description: "", spoiler: false };
}

export function emptyBlock(kind: BlockKind): DraftBlock {
  return {
    id: newId(),
    kind,
    text: "",
    paragraphs: [""],
    accessory: "none",
    picture: emptyMedia(),
    button: emptyButton(),
    items: kind === "gallery" ? [emptyMedia()] : [],
    divider: true,
    large: false,
    buttons: kind === "buttons" ? [emptyButton()] : [],
    accent: kind === "card" ? "#E0195F" : "",
    spoiler: false,
    children: kind === "card" ? [emptyBlock("text")] : [],
  };
}

/** Everything the server counts toward its limit of 40 */
export function componentCount(blocks: readonly DraftBlock[]): number {
  let n = 0;
  for (const b of blocks) {
    n += 1;
    if (b.kind === "buttons") n += b.buttons.length;
    if (b.kind === "section" && b.accessory !== "none") n += 1;
    if (b.kind === "card") n += componentCount(b.children);
  }
  return n;
}

/** Characters of text blocks and sections (the server allows 4000 together) */
export function blockTextCount(blocks: readonly DraftBlock[]): number {
  let n = 0;
  for (const b of blocks) {
    if (b.kind === "text") n += charCount(b.text);
    if (b.kind === "section") for (const p of b.paragraphs) n += charCount(p);
    if (b.kind === "card") n += blockTextCount(b.children);
  }
  return n;
}

export function emptyMessage(): DraftMessage {
  return {
    content: "",
    username: "",
    avatarUrl: "",
    nameColour: "",
    embeds: [],
    blocks: [],
    reactions: [],
    restrictReactions: false,
    replyTo: "",
    replyMention: false,
    silent: false,
    suppressEmbeds: false,
    threadLink: "",
    threadName: "",
    forumTags: "",
    notify: "users",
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
