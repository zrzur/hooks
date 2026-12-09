// The message formatting Zrzur shows (Markdown with Discord's additions),
// parsed into plain data. The preview builds DOM nodes from this data;
// no text ever becomes HTML.

export type Inline =
  | { t: "text"; v: string }
  | { t: "br" }
  | { t: "b" | "i" | "u" | "s" | "spoiler"; c: Inline[] }
  | { t: "code"; v: string }
  | { t: "link"; href: string; c: Inline[] }
  | { t: "mention"; kind: "user" | "channel" | "role" | "everyone" | "online"; id: string }
  | { t: "time"; seconds: number; format: string }
  | { t: "emoji"; name: string };

export type Block =
  | { t: "p"; c: Inline[] }
  | { t: "h"; level: 1 | 2 | 3; c: Inline[] }
  | { t: "sub"; c: Inline[] }
  | { t: "quote"; c: Block[] }
  | { t: "code"; lang: string; v: string }
  | { t: "list"; ordered: boolean; start: number; items: Inline[][] };

const MAX_DEPTH = 6;

const LINK = /^\[([^\]\n]{1,256})\]\((https?:\/\/[^\s()<>]{1,2048})\)/i;
const AUTOLINK = /^https?:\/\/[^\s<>]*[^\s<>.,:;"'!?)\]]/i;
const MENTION = /^<(@&|@|#|%)([0-9A-HJKMNP-TV-Z]{26})>/;
const TIME = /^<t:(-?\d{1,12})(?::([tTdDfFsSR]))?>/;
const EMOJI = /^:([A-Za-z0-9_+-]{1,64}):/;

/** Markers that wrap text, longest first */
const WRAPS: Array<[string, "b" | "u" | "s" | "spoiler" | "i"]> = [
  ["||", "spoiler"],
  ["**", "b"],
  ["__", "u"],
  ["~~", "s"],
  ["*", "i"],
  ["_", "i"],
];

function pushText(out: Inline[], v: string) {
  if (!v) return;
  const last = out[out.length - 1];
  if (last && last.t === "text") last.v += v;
  else out.push({ t: "text", v });
}

const wordChar = (c: string | undefined) => c !== undefined && /[\p{L}\p{N}]/u.test(c);

export function parseInline(src: string, depth = 0): Inline[] {
  if (src.length > MAX_SOURCE) src = src.slice(0, MAX_SOURCE);
  const out: Inline[] = [];
  let i = 0;
  let plain = "";
  const flush = () => {
    pushText(out, plain);
    plain = "";
  };
  while (i < src.length) {
    const rest = src.slice(i);
    const c = src[i]!;

    if (c === "\\" && i + 1 < src.length && /[\\`*_~|[\]()<>#:-]/.test(src[i + 1]!)) {
      plain += src[i + 1];
      i += 2;
      continue;
    }
    if (c === "\n") {
      flush();
      out.push({ t: "br" });
      i += 1;
      continue;
    }
    if (c === "`") {
      const end = src.indexOf("`", i + 1);
      if (end > i + 1) {
        flush();
        out.push({ t: "code", v: src.slice(i + 1, end) });
        i = end + 1;
        continue;
      }
    }
    if (depth < MAX_DEPTH) {
      let matched = false;
      for (const [mark, kind] of WRAPS) {
        if (!rest.startsWith(mark)) continue;
        // a single * or _ is not the start of ** or __
        if (mark.length === 1 && src[i + 1] === mark) continue;
        // _ inside a word (snake_case) is just a letter
        if (mark === "_" && wordChar(src[i - 1])) continue;
        const from = i + mark.length;
        let end = src.indexOf(mark, from);
        // skip a closing * that is really part of **
        while (end > 0 && mark.length === 1 && src[end + 1] === mark) end = src.indexOf(mark, end + 2);
        if (end <= from || src[from] === " " || src[end - 1] === " ") continue;
        if (mark === "_" && wordChar(src[end + 1])) continue;
        flush();
        out.push({ t: kind, c: parseInline(src.slice(from, end), depth + 1) });
        i = end + mark.length;
        matched = true;
        break;
      }
      if (matched) continue;
    }
    if (c === "[") {
      const m = LINK.exec(rest);
      if (m) {
        flush();
        out.push({ t: "link", href: m[2]!, c: depth < MAX_DEPTH ? parseInline(m[1]!, depth + 1) : [{ t: "text", v: m[1]! }] });
        i += m[0].length;
        continue;
      }
    }
    if ((c === "h" || c === "H") && !wordChar(src[i - 1])) {
      const m = AUTOLINK.exec(rest);
      if (m) {
        flush();
        out.push({ t: "link", href: m[0], c: [{ t: "text", v: m[0] }] });
        i += m[0].length;
        continue;
      }
    }
    if (c === "<") {
      const m = MENTION.exec(rest);
      if (m) {
        flush();
        const kind = m[1] === "@" ? "user" : m[1] === "#" ? "channel" : "role";
        out.push({ t: "mention", kind, id: m[2]! });
        i += m[0].length;
        continue;
      }
      const tm = TIME.exec(rest);
      if (tm) {
        flush();
        out.push({ t: "time", seconds: Number(tm[1]), format: tm[2] ?? "f" });
        i += tm[0].length;
        continue;
      }
    }
    if (c === "@" && !wordChar(src[i - 1])) {
      const m = /^@(everyone|online)(?![\p{L}\p{N}_])/u.exec(rest);
      if (m) {
        flush();
        out.push({ t: "mention", kind: m[1] as "everyone" | "online", id: "" });
        i += m[0].length;
        continue;
      }
    }
    if (c === ":") {
      const m = EMOJI.exec(rest);
      if (m) {
        flush();
        out.push({ t: "emoji", name: m[1]! });
        i += m[0].length;
        continue;
      }
    }
    plain += c;
    i += 1;
  }
  flush();
  return out;
}

const FENCE = /^```([A-Za-z0-9_+-]{0,32})\s*$/;
const HEADING = /^(#{1,3})\s+(.*)$/;
const SUB = /^-#\s+(.*)$/;
const BULLET = /^\s{0,3}[-*+]\s+(.*)$/;
const NUMBER = /^\s{0,3}(\d{1,9})[.)]\s+(.*)$/;

/** Longer than any field Zrzur takes: the rest is not drawn */
const MAX_SOURCE = 8000;

export function parseBlocks(src: string, depth = 0): Block[] {
  if (src.length > MAX_SOURCE) src = src.slice(0, MAX_SOURCE);
  const lines = src.replace(/\r\n?/g, "\n").split("\n");
  const blocks: Block[] = [];
  let para: string[] = [];
  const endPara = () => {
    // empty lines stay as line breaks, as Zrzur keeps them
    while (para.length && !para[para.length - 1]!.trim()) para.pop();
    if (para.length) {
      blocks.push({ t: "p", c: parseInline(para.join("\n")) });
      para = [];
    }
  };
  let i = 0;
  while (i < lines.length) {
    const line = lines[i]!;
    const fence = FENCE.exec(line);
    if (fence) {
      const close = lines.findIndex((l, k) => k > i && l.trim() === "```");
      if (close > i) {
        endPara();
        blocks.push({ t: "code", lang: fence[1] ?? "", v: lines.slice(i + 1, close).join("\n") });
        i = close + 1;
        continue;
      }
    }
    // ">>> " quotes everything after it
    if (/^>>>(\s|$)/.test(line) && depth < MAX_DEPTH) {
      endPara();
      const rest = [line.replace(/^>>>\s?/, ""), ...lines.slice(i + 1)].join("\n");
      blocks.push({ t: "quote", c: parseBlocks(rest, depth + 1) });
      break;
    }
    if (line.startsWith(">") && depth < MAX_DEPTH) {
      endPara();
      const quoted: string[] = [];
      while (i < lines.length && lines[i]!.startsWith(">")) {
        quoted.push(lines[i]!.replace(/^>\s?/, ""));
        i += 1;
      }
      blocks.push({ t: "quote", c: parseBlocks(quoted.join("\n"), depth + 1) });
      continue;
    }
    const heading = HEADING.exec(line);
    if (heading) {
      endPara();
      blocks.push({ t: "h", level: heading[1]!.length as 1 | 2 | 3, c: parseInline(heading[2]!) });
      i += 1;
      continue;
    }
    const sub = SUB.exec(line);
    if (sub) {
      endPara();
      blocks.push({ t: "sub", c: parseInline(sub[1]!) });
      i += 1;
      continue;
    }
    if (BULLET.test(line) || NUMBER.test(line)) {
      endPara();
      const ordered = !BULLET.test(line);
      const start = ordered ? Number(NUMBER.exec(line)![1]) : 1;
      const texts: string[] = [];
      while (i < lines.length) {
        const next = lines[i]!;
        const m = ordered ? NUMBER.exec(next) : BULLET.exec(next);
        if (m) {
          texts.push(ordered ? m[2]! : m[1]!);
          i += 1;
          continue;
        }
        // as in the app (Markdown's lazy continuation): a plain line right
        // under an item belongs to that item, up to an empty line; "-# " has
        // no effect there
        if (!next.trim() || BULLET.test(next) || NUMBER.test(next) || HEADING.test(next) || next.startsWith(">") || FENCE.test(next)) break;
        texts[texts.length - 1] += ` ${next.replace(/^-#\s+/, "").trim()}`;
        i += 1;
      }
      blocks.push({ t: "list", ordered, start, items: texts.map((x) => parseInline(x)) });
      continue;
    }
    if (!line.trim()) {
      if (para.length) para.push("");
      else if (blocks.length) para.push("");
      i += 1;
      continue;
    }
    para.push(line);
    i += 1;
  }
  endPara();
  return blocks;
}

/** Which way a text reads, from its first strong letter */
export function directionOf(text: string): "rtl" | "ltr" | undefined {
  const first = /[A-Za-zÀ-ɏͰ-ϿЀ-ӿ]|[֐-ࣿיִ-﷿ﹰ-﻿]/.exec(text)?.[0];
  if (!first) return undefined;
  return /[֐-ࣿיִ-﷿ﹰ-﻿]/.test(first) ? "rtl" : "ltr";
}
