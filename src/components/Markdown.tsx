import { For, Match, Switch, createMemo, createSignal, type JSX } from "solid-js";

import { locale, t } from "../i18n/index.ts";
import { directionOf, parseBlocks, parseInline, type Block, type Inline } from "../markdown.ts";

/** Formatted text as DOM nodes. Text is always set as text, never as HTML. */
export function Markdown(props: { text: string; inline?: boolean }) {
  const blocks = createMemo(() => (props.inline ? undefined : parseBlocks(props.text)));
  const inline = createMemo(() => (props.inline ? parseInline(props.text) : undefined));
  return (
    <>
      {props.inline ? <Inlines nodes={inline()!} /> : <For each={blocks()}>{(b) => <BlockNode block={b} />}</For>}
    </>
  );
}

function BlockNode(props: { block: Block }): JSX.Element {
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
        <h1 class="md-h1" dir="auto">{inner}</h1>
      ) : b.level === 2 ? (
        <h2 class="md-h2" dir="auto">{inner}</h2>
      ) : (
        <h3 class="md-h3" dir="auto">{inner}</h3>
      );
    }
    case "sub":
      return (
        <p class="md-sub" dir="auto">
          <Inlines nodes={b.c} />
        </p>
      );
    case "quote":
      return (
        <blockquote class="md-quote">
          <For each={b.c}>{(x) => <BlockNode block={x} />}</For>
        </blockquote>
      );
    case "code":
      return (
        <pre class="md-pre" dir="ltr">
          <code>{b.v}</code>
        </pre>
      );
    case "list": {
      const items = (
        <For each={b.items}>
          {(item) => (
            <li dir="auto">
              <Inlines nodes={item} />
            </li>
          )}
        </For>
      );
      return b.ordered ? (
        <ol class="md-list" start={b.start}>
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

function InlineNode(props: { node: Inline }): JSX.Element {
  const n = props.node;
  switch (n.t) {
    case "text":
      return <>{n.v}</>;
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
      return (
        <span class="md-mention" title={n.id || undefined}>
          <Switch>
            <Match when={n.kind === "everyone"}>@everyone</Match>
            <Match when={n.kind === "online"}>@online</Match>
            <Match when={n.kind === "channel"}>#{t("preview.channel")}</Match>
            <Match when={n.kind === "role"}>@{t("preview.role")}</Match>
            <Match when={n.kind === "user"}>@{t("preview.user")}</Match>
          </Switch>
        </span>
      );
    case "time":
      return <span class="md-time">{formatTime(n.seconds, n.format)}</span>;
    case "emoji":
      return <span class="md-emoji">:{n.name}:</span>;
  }
}

function Spoiler(props: { nodes: Inline[] }) {
  const [open, setOpen] = createSignal(false);
  return (
    <span
      class="md-spoiler"
      classList={{ open: open() }}
      role="button"
      tabIndex={0}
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
export function SafeLink(props: { href?: string; children: JSX.Element; class?: string }) {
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
        <a class={props.class ?? "md-link"} href={safe()} target="_blank" rel="noopener noreferrer nofollow" referrerPolicy="no-referrer">
          {props.children}
        </a>
      ) : (
        <span class={props.class}>{props.children}</span>
      )}
    </>
  );
}

/** `<t:…>` as Zrzur shows it, in the reader's language */
export function formatTime(seconds: number, format: string): string {
  const date = new Date(seconds * 1000);
  if (Number.isNaN(date.getTime())) return String(seconds);
  const loc = locale();
  const opts: Record<string, Intl.DateTimeFormatOptions> = {
    t: { timeStyle: "short" },
    T: { timeStyle: "medium" },
    d: { dateStyle: "short" },
    D: { dateStyle: "long" },
    f: { dateStyle: "long", timeStyle: "short" },
    F: { dateStyle: "full", timeStyle: "short" },
  };
  if (format === "R") {
    const diff = Math.round((date.getTime() - Date.now()) / 1000);
    const rtf = new Intl.RelativeTimeFormat(loc, { numeric: "auto" });
    const abs = Math.abs(diff);
    if (abs < 60) return rtf.format(diff, "second");
    if (abs < 3600) return rtf.format(Math.round(diff / 60), "minute");
    if (abs < 86400) return rtf.format(Math.round(diff / 3600), "hour");
    if (abs < 86400 * 30) return rtf.format(Math.round(diff / 86400), "day");
    if (abs < 86400 * 365) return rtf.format(Math.round(diff / (86400 * 30)), "month");
    return rtf.format(Math.round(diff / (86400 * 365)), "year");
  }
  return new Intl.DateTimeFormat(loc, opts[format] ?? opts.f).format(date);
}

export { directionOf };
