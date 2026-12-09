// Message components (cards, text, sections, galleries, lines, link buttons)
// in the form the Zrzur API takes and returns (crates/core/models/src/v0/
// components.rs), and back from untrusted data: our files, a sent message,
// or a design made for Discord (numeric component types) by another tool.
// Only static blocks are kept: anything a bot would have to answer is dropped.

import { attachmentName, storedFile, storedFileId } from "./links.ts";
import {
  LIMITS,
  emptyBlock,
  emptyButton,
  emptyMedia,
  newId,
  type DraftBlock,
  type DraftButton,
  type DraftMedia,
} from "./model.ts";

type Json = Record<string, unknown>;

// --- to the API ------------------------------------------------------------

function buttonWire(b: DraftButton): Json {
  const out: Json = { type: "Button", style: "Link", url: b.url.trim() };
  if (b.label.trim()) out.label = b.label.trim();
  if (b.emoji.trim()) out.emoji = b.emoji.trim();
  return out;
}

/**
 * Ids of the files of this request by name, once they are uploaded: blocks
 * refer to files by id. Without it a file added here cannot be placed.
 */
export type UploadedFiles = ReadonlyMap<string, string>;

/** The file a picture or file block refers to: `{ attachment }` or `{ url }` */
function source(value: string, uploaded?: UploadedFiles): Json {
  const text = value.trim();
  const stored = storedFileId(text);
  if (stored) return { attachment: stored };
  const name = attachmentName(text);
  if (name !== undefined) {
    const id = uploaded?.get(name);
    return id ? { attachment: id } : { url: text };
  }
  return { url: text };
}

function mediaWire(m: DraftMedia, uploaded?: UploadedFiles): Json {
  const out: Json = source(m.url, uploaded);
  if (m.description.trim()) out.description = m.description.trim();
  if (m.spoiler) out.spoiler = true;
  return out;
}

/** Does a block (or a card's blocks) place a file added here? */
export function blocksUseNewFiles(blocks: readonly DraftBlock[]): boolean {
  return blocks.some(
    (b) =>
      ((b.kind === "file" || (b.kind === "section" && b.accessory === "picture")) && attachmentName(b.picture.url.trim()) !== undefined) ||
      (b.kind === "gallery" && b.items.some((m) => attachmentName(m.url.trim()) !== undefined)) ||
      (b.kind === "card" && blocksUseNewFiles(b.children)),
  );
}

/** Names of the files added here that blocks show in place */
export function filesInBlocks(blocks: readonly DraftBlock[], out = new Set<string>()): Set<string> {
  const add = (value: string) => {
    const name = attachmentName(value.trim());
    if (name !== undefined) out.add(name);
  };
  for (const b of blocks) {
    if (b.kind === "file" || (b.kind === "section" && b.accessory === "picture")) add(b.picture.url);
    if (b.kind === "gallery") b.items.forEach((m) => add(m.url));
    if (b.kind === "card") filesInBlocks(b.children, out);
  }
  return out;
}

export function blocksWire(blocks: readonly DraftBlock[], uploaded?: UploadedFiles): Json[] {
  return blocks.flatMap((b): Json[] => {
    switch (b.kind) {
      case "text":
        return b.text.trim() ? [{ type: "Text", content: b.text }] : [];
      case "section": {
        const text = b.paragraphs.filter((p) => p.trim());
        if (!text.length) return [];
        const out: Json = { type: "Section", text };
        if (b.accessory === "picture" && b.picture.url.trim()) out.thumbnail = mediaWire(b.picture, uploaded);
        if (b.accessory === "button") out.button = buttonWire(b.button);
        return [out];
      }
      case "gallery": {
        const items = b.items.filter((m) => m.url.trim()).map((m) => mediaWire(m, uploaded));
        return items.length ? [{ type: "Gallery", items }] : [];
      }
      case "separator":
        return [{ type: "Separator", divider: b.divider, spacing: b.large ? "Large" : "Small" }];
      case "buttons":
        return b.buttons.length ? [{ type: "ActionRow", components: b.buttons.map(buttonWire) }] : [];
      case "file": {
        const file = source(b.picture.url, uploaded);
        if (typeof file.attachment !== "string") return [];
        return [{ type: "File", attachment: file.attachment, ...(b.picture.spoiler ? { spoiler: true } : {}) }];
      }
      case "card": {
        const components = blocksWire(b.children, uploaded);
        if (!components.length) return [];
        const out: Json = { type: "Container", components };
        if (/^#[0-9A-Fa-f]{6}$/.test(b.accent)) out.accent = b.accent.toUpperCase();
        if (b.spoiler) out.spoiler = true;
        return [out];
      }
    }
  });
}

// --- from untrusted data ------------------------------------------------------

const obj = (v: unknown): Json | undefined =>
  v !== null && typeof v === "object" && !Array.isArray(v) ? (v as Json) : undefined;
const arr = (v: unknown, max: number): unknown[] => (Array.isArray(v) ? v.slice(0, max) : []);
const str = (v: unknown, max: number): string => {
  if (typeof v !== "string") return "";
  let out = "";
  let n = 0;
  for (const c of v) {
    if (n >= max) break;
    out += c;
    n += 1;
  }
  return out;
};
const colour = (v: unknown): string => {
  if (typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= 0xffffff) {
    return `#${v.toString(16).padStart(6, "0").toUpperCase()}`;
  }
  return typeof v === "string" && /^#[0-9A-Fa-f]{6}$/.test(v.trim()) ? v.trim().toUpperCase() : "";
};

/** A link button from any form, or undefined for anything that calls a bot */
export function buttonFrom(raw: unknown): DraftButton | undefined {
  const b = obj(raw);
  if (!b) return undefined;
  // ours (no type), Zrzur's ("Button"/"Link") or Discord's (2 / style 5)
  const link =
    b.type === undefined ||
    (b.type === "Button" && b.style === "Link") ||
    (b.type === 2 && b.style === 5);
  if (!link) return undefined;
  const emoji = obj(b.emoji);
  return {
    id: newId(),
    label: str(b.label, LIMITS.buttonLabel),
    url: str(b.url, LIMITS.buttonUrl),
    emoji: str(typeof b.emoji === "string" ? b.emoji : emoji ? emoji.name : "", LIMITS.emoji),
  };
}

function mediaFrom(raw: unknown): DraftMedia | undefined {
  const m = obj(raw);
  if (!m) return typeof raw === "string" ? { ...emptyMedia(), url: str(raw, LIMITS.buttonUrl) } : undefined;
  // ours / Zrzur's { url } or { attachment }, or Discord's { media: { url } }
  const url =
    typeof m.attachment === "string" && /^[0-9A-Za-z_-]{1,64}$/.test(m.attachment)
      ? storedFile(m.attachment)
      : typeof m.url === "string"
        ? m.url
        : obj(m.media)?.url;
  if (typeof url !== "string" || !url) return undefined;
  return {
    id: newId(),
    url: str(url, LIMITS.buttonUrl),
    description: str(m.description, LIMITS.mediaDescription),
    spoiler: m.spoiler === true,
  };
}

/** Our own form of one block (an exported design) */
function ownBlockFrom(b: Json, nested: boolean): DraftBlock | undefined {
  const kind = b.kind;
  if (
    kind !== "text" && kind !== "section" && kind !== "gallery" && kind !== "separator" &&
    kind !== "buttons" && kind !== "file" && kind !== "card"
  ) {
    return undefined;
  }
  if (kind === "card" && nested) return undefined;
  const block = emptyBlock(kind);
  block.text = str(b.text, LIMITS.blockText);
  const paragraphs = arr(b.paragraphs, LIMITS.sectionTexts).map((p) => str(p, LIMITS.blockText));
  block.paragraphs = paragraphs.length ? paragraphs : [""];
  block.accessory = b.accessory === "picture" || b.accessory === "button" ? b.accessory : "none";
  block.picture = mediaFrom(b.picture) ?? emptyMedia();
  block.button = buttonFrom(b.button) ?? emptyButton();
  block.items = arr(b.items, LIMITS.galleryItems).flatMap((m) => mediaFrom(m) ?? []);
  block.divider = b.divider !== false;
  block.large = b.large === true;
  block.buttons = arr(b.buttons, LIMITS.buttonsPerRow).flatMap((x) => buttonFrom(x) ?? []);
  block.accent = colour(b.accent);
  block.spoiler = b.spoiler === true;
  block.children = kind === "card" ? blocksFrom(b.children, true) : [];
  return block;
}

/** Zrzur's wire form or Discord's numeric form of one block */
function wireBlockFrom(b: Json, nested: boolean): DraftBlock | undefined {
  const type = b.type;
  if (type === "ActionRow" || type === 1) {
    const buttons = arr(b.components, LIMITS.buttonsPerRow).flatMap((x) => buttonFrom(x) ?? []);
    if (!buttons.length) return undefined;
    return { ...emptyBlock("buttons"), buttons };
  }
  if (type === "Text" || type === 10) {
    const text = str(b.content, LIMITS.blockText);
    return text ? { ...emptyBlock("text"), text } : undefined;
  }
  if (type === "Section" || type === 9) {
    // Zrzur: text[] + button/thumbnail; Discord: components (TextDisplay) + accessory
    const texts = Array.isArray(b.text)
      ? arr(b.text, LIMITS.sectionTexts).map((p) => str(p, LIMITS.blockText))
      : arr(b.components, LIMITS.sectionTexts).map((c) => str(obj(c)?.content, LIMITS.blockText));
    const paragraphs = texts.filter(Boolean);
    if (!paragraphs.length) return undefined;
    const block = { ...emptyBlock("section"), paragraphs };
    const accessory = obj(b.accessory);
    const thumb = mediaFrom(b.thumbnail ?? (accessory?.type === 11 ? accessory : undefined));
    const button = buttonFrom(b.button ?? (accessory?.type === 2 ? accessory : undefined));
    if (thumb) {
      block.accessory = "picture";
      block.picture = thumb;
    } else if (button && (b.button !== undefined || accessory)) {
      block.accessory = "button";
      block.button = button;
    }
    return block;
  }
  if (type === "Gallery" || type === 12) {
    const items = arr(b.items, LIMITS.galleryItems).flatMap((m) => mediaFrom(m) ?? []);
    return items.length ? { ...emptyBlock("gallery"), items } : undefined;
  }
  if (type === "File" || type === 13) {
    // Zrzur: { attachment: id }; Discord: { file: { url: "attachment://name" } }
    const picture = mediaFrom(typeof b.attachment === "string" ? { attachment: b.attachment } : b.file);
    return picture ? { ...emptyBlock("file"), picture: { ...picture, spoiler: b.spoiler === true } } : undefined;
  }
  if (type === "Separator" || type === 14) {
    return { ...emptyBlock("separator"), divider: b.divider !== false, large: b.spacing === "Large" || b.spacing === 2 };
  }
  if ((type === "Container" || type === 17) && !nested) {
    const children = blocksFrom(b.components, true);
    if (!children.length) return undefined;
    return {
      ...emptyBlock("card"),
      children,
      accent: colour(b.accent ?? b.accent_color),
      spoiler: b.spoiler === true,
    };
  }
  return undefined;
}

/**
 * Blocks from any of the forms above. Our older files kept link buttons as
 * `rows: [{ buttons }]`; those become rows of buttons.
 */
export function blocksFrom(raw: unknown, nested = false): DraftBlock[] {
  const out: DraftBlock[] = [];
  for (const item of arr(raw, LIMITS.components)) {
    const b = obj(item);
    if (!b) continue;
    let block: DraftBlock | undefined;
    if (typeof b.kind === "string") block = ownBlockFrom(b, nested);
    else if (b.type === undefined && Array.isArray(b.buttons)) {
      const buttons = arr(b.buttons, LIMITS.buttonsPerRow).flatMap((x) => buttonFrom(x) ?? []);
      if (buttons.length) block = { ...emptyBlock("buttons"), buttons };
    } else block = wireBlockFrom(b, nested);
    if (block) out.push(block);
  }
  return out;
}

/** Our own saved form: the draft without list ids */
export function blocksExport(blocks: readonly DraftBlock[]): Json[] {
  const media = ({ id: _id, ...m }: DraftMedia) => m;
  const button = ({ id: _id, ...b }: DraftButton) => b;
  return blocks.map((b) => ({
    kind: b.kind,
    ...(b.kind === "text" ? { text: b.text } : {}),
    ...(b.kind === "section"
      ? { paragraphs: b.paragraphs, accessory: b.accessory, picture: media(b.picture), button: button(b.button) }
      : {}),
    ...(b.kind === "gallery" ? { items: b.items.map(media) } : {}),
    ...(b.kind === "separator" ? { divider: b.divider, large: b.large } : {}),
    ...(b.kind === "buttons" ? { buttons: b.buttons.map(button) } : {}),
    ...(b.kind === "file" ? { picture: media(b.picture) } : {}),
    ...(b.kind === "card" ? { accent: b.accent, spoiler: b.spoiler, children: blocksExport(b.children) } : {}),
  }));
}
