import { For, Match, Show, Switch, createMemo, createSignal, type JSX } from "solid-js";

import { fileAddress } from "../api.ts";
import { defaultAvatar } from "../avatars.ts";
import { locale, t } from "../i18n/index.ts";
import { directionOf, parseBlocks, parseInline, type Block, type Inline } from "../markdown.ts";
import { Icon } from "./Icons.tsx";

// Formatted text drawn as the Zrzur app draws it (markdown/elements.ts and
// its plugins). Text is always set as text, never as HTML.

/** An emoji, a flag, or a keycap: one picture as people see it */
const EMOJI = /(\p{RI}\p{RI}|[#*0-9]️?⃣|\p{Extended_Pictographic}(?:️|\p{EMod}|‍\p{Extended_Pictographic}️?\p{EMod}?)*)/u;
const EMOJI_ALL = new RegExp(EMOJI.source, "gu");
const CUSTOM_EMOJI = /^[0-9A-HJKMNP-TV-Z]{26}$/;

/** How many emoji a text is made of, or 0 when it holds anything else */
function onlyEmoji(text: string): number {
  const rest = text
    .replace(/:[0-9A-HJKMNP-TV-Z]{26}:/g, "\u0001")
    .replace(EMOJI_ALL, "\u0001")
    .replace(/\s+/g, "");
  if (!rest || /[^\u0001]/.test(rest)) return 0;
  return rest.length;
}

export function Markdown(props: { text: string; inline?: boolean }) {
  const blocks = createMemo(() => (props.inline ? undefined : parseBlocks(props.text)));
  const inline = createMemo(() => (props.inline ? parseInline(props.text) : undefined));
  // a message of emoji alone shows them large (markdown/emoji/util.ts)
  const jumbo = createMemo(() => (props.inline ? 0 : onlyEmoji(props.text)));
  return (
    <Show when={!props.inline} fallback={<Inlines nodes={inline()!} />}>
      <Show
        when={jumbo() === 0}
        fallback={
          <p class="md-p md-jumbo" classList={{ one: jumbo() === 1 }}>
            <Inlines nodes={parseInline(props.text.trim())} />
          </p>
        }
      >
        <For each={blocks()}>{(b) => <BlockNode block={b} depth={0} />}</For>
      </Show>
    </Show>
  );
}

function BlockNode(props: { block: Block; depth: number }): JSX.Element {
  const b = props.block;
  switch (b.t) {
    case "p":
      return (
        <p class="md-p" dir="auto">
          <Inlines nodes={b.c} />
        </p>
      );
    case "h": {
      const inner = <Inlines nodes={b.c} />;
      return b.level === 1 ? (
        <h1 class="md-h md-h1" dir="auto">{inner}</h1>
      ) : b.level === 2 ? (
        <h2 class="md-h md-h2" dir="auto">{inner}</h2>
      ) : (
        <h3 class="md-h md-h3" dir="auto">{inner}</h3>
      );
    }
    case "sub":
      return (
        <p class="md-sub" dir="auto">
          <Inlines nodes={b.c} />
        </p>
      );
    case "quote":
      // levels alternate between two colours, as in the app
      return (
        <blockquote class="md-quote" classList={{ even: props.depth % 2 === 1 }} dir="auto">
          <For each={b.c}>{(x) => <BlockNode block={x} depth={props.depth + 1} />}</For>
        </blockquote>
      );
    case "code":
      return (
        <pre class="md-pre" dir="ltr" classList={{ fix: b.lang === "fix" }}>
          <code>{b.v}</code>
        </pre>
      );
    case "list": {
      const items = (
        <For each={b.items}>
          {(item, i) => (
            <li dir="auto" data-n={b.ordered ? `${b.start + i()}. ` : undefined}>
              <Inlines nodes={item} />
            </li>
          )}
        </For>
      );
      return b.ordered ? (
        <ol class="md-list md-ol" start={b.start}>
          {items}
        </ol>
      ) : (
        <ul class="md-list">{items}</ul>
      );
    }
  }
}

export function Inlines(props: { nodes: Inline[] }) {
  return <For each={props.nodes}>{(n) => <InlineNode node={n} />}</For>;
}

/** Text with each emoji in its own box, at the app's emoji size */
function TextWithEmoji(props: { text: string }) {
  const parts = createMemo(() => props.text.split(EMOJI_ALL).filter(Boolean));
  return (
    <For each={parts()}>
      {(part) => (onlyEmoji(part) === 1 && !/\s/.test(part) ? <span class="md-uemoji">{part}</span> : <>{part}</>)}
    </For>
  );
}

function InlineNode(props: { node: Inline }): JSX.Element {
  const n = props.node;
  switch (n.t) {
    case "text":
      return <TextWithEmoji text={n.v} />;
    case "br":
      return <br />;
    case "b":
      return (
        <strong>
          <Inlines nodes={n.c} />
        </strong>
      );
    case "i":
      return (
        <em>
          <Inlines nodes={n.c} />
        </em>
      );
    case "u":
      return (
        <u>
          <Inlines nodes={n.c} />
        </u>
      );
    case "s":
      return (
        <s>
          <Inlines nodes={n.c} />
        </s>
      );
    case "spoiler":
      return <Spoiler nodes={n.c} />;
    case "code":
      return (
        <code class="md-code" dir="ltr">
          {n.v}
        </code>
      );
    case "link":
      return <SafeLink href={n.href}>{<Inlines nodes={n.c} />}</SafeLink>;
    case "mention":
      return <Mention kind={n.kind} id={n.id} />;
    case "time":
      return (
        <time class="md-time" title={formatTime(n.seconds, "F")}>
          {formatTime(n.seconds, n.format)}
        </time>
      );
    case "emoji":
      return <CustomEmoji name={n.name} />;
  }
}

/** A mention pill (plugins/mentions.tsx); names are not known here, so they read "user", "role", "channel" */
function Mention(props: { kind: "user" | "channel" | "role" | "everyone" | "online"; id: string }) {
  return (
    <span class="md-mention" classList={{ channel: props.kind === "channel" }}>
      <Switch>
        <Match when={props.kind === "everyone" || props.kind === "online"}>
          <Icon name="at" size={16} />
          <span>{props.kind === "everyone" ? "everyone" : "online"}</span>
        </Match>
        <Match when={props.kind === "user"}>
          <img class="md-mention-avatar" src={defaultAvatar(props.id)} alt="" />
          <span>{t("preview.user")}</span>
        </Match>
        <Match when={props.kind === "role"}>
          <span class="md-mention-dot" />
          <span>{t("preview.role")}</span>
        </Match>
        <Match when={props.kind === "channel"}>
          <Icon name="hash" size={16} />
          <span>{t("preview.channel")}</span>
        </Match>
      </Switch>
    </span>
  );
}

/** `:ID:` is a Zrzur custom emoji from the file server; other names stay as typed */
function CustomEmoji(props: { name: string }) {
  const [failed, setFailed] = createSignal(false);
  const src = () => (CUSTOM_EMOJI.test(props.name) ? fileAddress(props.name, "emojis") : undefined);
  return (
    <Show when={src() && !failed()} fallback={<>:{props.name}:</>}>
      <img
        class="md-cemoji"
        src={src()}
        alt={`:${props.name}:`}
        draggable={false}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
      />
    </Show>
  );
}

function Spoiler(props: { nodes: Inline[] }) {
  const [open, setOpen] = createSignal(false);
  return (
    <span
      class="md-spoiler"
      classList={{ open: open() }}
      role={open() ? undefined : "button"}
      tabIndex={open() ? undefined : 0}
      aria-label={open() ? undefined : t("preview.spoiler")}
      onClick={() => setOpen(true)}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && setOpen(true)}
    >
      <span aria-hidden={!open()}>
        <Inlines nodes={props.nodes} />
      </span>
    </span>
  );
}

/** A link a reader may follow: http(s) only, opens apart from this page */
export function SafeLink(props: { href?: string; children: JSX.Element; class?: string; title?: string }) {
  const safe = () => {
    const href = props.href;
    if (!href) return undefined;
    try {
      const url = new URL(href);
      return url.protocol === "https:" || url.protocol === "http:" ? url.href : undefined;
    } catch {
      return undefined;
    }
  };
  return (
    <>
      {safe() ? (
        <a
          class={props.class ?? "md-link"}
          href={safe()}
          title={props.title}
          target="_blank"
          rel="noopener noreferrer nofollow"
          referrerPolicy="no-referrer"
        >
          {props.children}
        </a>
      ) : (
        <span class={props.class}>{props.children}</span>
      )}
    </>
  );
}

/** The app reads English as British English (dayjs "en-gb"): 24 h, day first */
function timeLocale(): string {
  const loc = locale();
  return loc === "en" ? "en-GB" : loc;
}

/** `<t:…>` as Zrzur shows it (plugins/timestampFormat.ts), in the reader's language */
export function formatTime(seconds: number, format: string): string {
  const date = new Date(seconds * 1000);
  if (Number.isNaN(date.getTime())) return String(seconds);
  const loc = timeLocale();
  const time: Intl.DateTimeFormatOptions = { hour: "2-digit", minute: "2-digit", hourCycle: "h23" };
  const day: Intl.DateTimeFormatOptions = { day: "2-digit", month: "2-digit", year: "numeric" };
  const long: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", year: "numeric" };
  const opts: Record<string, Intl.DateTimeFormatOptions> = {
    t: time,
    T: { ...time, second: "2-digit" },
    d: day,
    D: long,
    f: { ...long, ...time },
    F: { weekday: "long", ...long, ...time },
    s: { ...day, ...time },
    S: { ...day, ...time, second: "2-digit" },
  };
  if (format === "R") {
    const diff = Math.round((date.getTime() - Date.now()) / 1000);
    const rtf = new Intl.RelativeTimeFormat(loc, { numeric: "auto" });
    const abs = Math.abs(diff);
    if (abs < 45) return rtf.format(diff, "second");
    if (abs < 2700) return rtf.format(Math.round(diff / 60), "minute");
    if (abs < 79200) return rtf.format(Math.round(diff / 3600), "hour");
    if (abs < 86400 * 26) return rtf.format(Math.round(diff / 86400), "day");
    if (abs < 86400 * 320) return rtf.format(Math.round(diff / (86400 * 30)), "month");
    return rtf.format(Math.round(diff / (86400 * 365)), "year");
  }
  return new Intl.DateTimeFormat(loc, opts[format] ?? opts.f).format(date);
}

/** "Today at 21:40", "Yesterday at …" (dayjs calendar, as the message header and embed footers show) */
export function calendarTime(date: Date): string {
  const loc = timeLocale();
  const clock = new Intl.DateTimeFormat(loc, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(date);
  const startOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((startOf(date) - startOf(new Date())) / 86400000);
  if (days === 0) return t("time.today", { time: clock });
  if (days === -1) return t("time.yesterday", { time: clock });
  if (days === 1) return t("time.tomorrow", { time: clock });
  if (days > 1 && days < 7) {
    return t("time.weekday", { day: new Intl.DateTimeFormat(loc, { weekday: "long" }).format(date), time: clock });
  }
  if (days < -1 && days > -7) {
    return t("time.lastWeekday", { day: new Intl.DateTimeFormat(loc, { weekday: "long" }).format(date), time: clock });
  }
  return new Intl.DateTimeFormat(loc, { day: "2-digit", month: "2-digit", year: "numeric" }).format(date);
}

export { directionOf };
