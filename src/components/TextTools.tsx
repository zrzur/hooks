import { For, Show, createSignal, onCleanup, onMount, type JSX } from "solid-js";

import { t, type Key } from "../i18n/index.ts";
import { isUlid } from "../links.ts";
import { Icon, type IconName } from "./Icons.tsx";
import { formatTime } from "./Markdown.tsx";

/** What a tool does to the selected text: the new text, and what to select after */
type Edit = (selected: string) => { text: string; select?: [number, number] };

const wrap =
  (mark: string): Edit =>
  (selected) => ({ text: `${mark}${selected}${mark}`, select: [mark.length, mark.length + selected.length] });

const TIME_FORMATS = ["f", "F", "d", "D", "t", "T", "R"] as const;
const TIME_NAMES: Record<(typeof TIME_FORMATS)[number], Key> = {
  f: "timefmt.f",
  F: "timefmt.F",
  d: "timefmt.d",
  D: "timefmt.D",
  t: "timefmt.t",
  T: "timefmt.T",
  R: "timefmt.R",
};

/** `YYYY-MM-DDTHH:mm` in local time, for a datetime-local field */
function localInput(date: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}T${p(date.getHours())}:${p(date.getMinutes())}`;
}

/**
 * The composer's formatting bar (the app's text editor tools): wraps the
 * selection in Markdown, and inserts mentions and times as Zrzur writes them.
 */
export function TextTools(props: { target: () => HTMLTextAreaElement | undefined; value: () => string; onChange: (v: string) => void }) {
  const [open, setOpen] = createSignal<"mention" | "time">();
  let root: HTMLDivElement | undefined;

  onMount(() => {
    const outside = (e: PointerEvent) => {
      if (open() && root && !root.contains(e.target as Node)) setOpen(undefined);
    };
    document.addEventListener("pointerdown", outside);
    onCleanup(() => document.removeEventListener("pointerdown", outside));
  });

  const edit = (make: Edit) => {
    const el = props.target();
    if (!el) return;
    const value = props.value();
    const start = el.selectionStart ?? value.length;
    const end = el.selectionEnd ?? value.length;
    const result = make(value.slice(start, end));
    props.onChange(value.slice(0, start) + result.text + value.slice(end));
    const [a, b] = result.select ?? [result.text.length, result.text.length];
    queueMicrotask(() => {
      el.focus();
      el.setSelectionRange(start + a, start + b);
    });
  };

  /** Put `prefix` at the start of every selected line */
  const lines = (prefix: string) => {
    const el = props.target();
    if (!el) return;
    const value = props.value();
    const from = value.lastIndexOf("\n", (el.selectionStart ?? 0) - 1) + 1;
    const to = el.selectionEnd ?? value.length;
    const changed = value
      .slice(from, to)
      .split("\n")
      .map((line) => prefix + line)
      .join("\n");
    props.onChange(value.slice(0, from) + changed + value.slice(to));
    queueMicrotask(() => {
      el.focus();
      el.setSelectionRange(from + changed.length, from + changed.length);
    });
  };

  const insert = (text: string) => {
    edit(() => ({ text }));
    setOpen(undefined);
  };

  const tools: Array<[IconName, Key, () => void]> = [
    ["bold", "tools.bold", () => edit(wrap("**"))],
    ["italic", "tools.italic", () => edit(wrap("*"))],
    ["underline", "tools.underline", () => edit(wrap("__"))],
    ["strike", "tools.strike", () => edit(wrap("~~"))],
    ["eye-off", "tools.spoiler", () => edit(wrap("||"))],
    ["code", "tools.code", () => edit(wrap("`"))],
  ];
  const blockTools: Array<[IconName, Key, () => void]> = [
    ["heading", "tools.heading", () => lines("## ")],
    ["quote", "tools.quote", () => lines("> ")],
    ["list", "tools.list", () => lines("- ")],
    [
      "link",
      "tools.link",
      () =>
        edit((selected) => {
          const label = selected || t("tools.linkText");
          return { text: `[${label}](https://)`, select: [label.length + 3, label.length + 11] };
        }),
    ],
  ];

  const button = ([icon, label, run]: [IconName, Key, () => void]): JSX.Element => (
    <button
      type="button"
      class="tool"
      title={t(label)}
      aria-label={t(label)}
      // keep the text's selection while clicking
      onMouseDown={(e) => e.preventDefault()}
      onClick={run}
    >
      <Icon name={icon} size={18} />
    </button>
  );

  // mention
  const [kind, setKind] = createSignal<"@" | "%" | "#">("@");
  const [id, setId] = createSignal("");
  const idOk = () => isUlid(id().trim().toUpperCase());
  // time
  const [when, setWhen] = createSignal(localInput(new Date(Date.now() + 3600_000)));
  const seconds = () => {
    const ms = new Date(when()).getTime();
    return Number.isNaN(ms) ? undefined : Math.floor(ms / 1000);
  };

  return (
    <div class="tools" ref={root} role="toolbar" aria-label={t("tools.label")} onKeyDown={(e) => e.key === "Escape" && setOpen(undefined)}>
      <For each={tools}>{button}</For>
      <span class="tools-sep" aria-hidden="true" />
      <For each={blockTools}>{button}</For>
      <span class="tools-sep" aria-hidden="true" />
      <button
        type="button"
        class="tool"
        classList={{ on: open() === "mention" }}
        title={t("tools.mention")}
        aria-label={t("tools.mention")}
        aria-expanded={open() === "mention"}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => setOpen(open() === "mention" ? undefined : "mention")}
      >
        <Icon name="at" size={18} />
      </button>
      <button
        type="button"
        class="tool"
        classList={{ on: open() === "time" }}
        title={t("tools.time")}
        aria-label={t("tools.time")}
        aria-expanded={open() === "time"}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => setOpen(open() === "time" ? undefined : "time")}
      >
        <Icon name="clock" size={18} />
      </button>

      <Show when={open() === "mention"}>
        <div class="menu tools-pop" role="dialog" aria-label={t("tools.mention")}>
          <div class="tools-pop-row">
            <button type="button" class="menu-item" onClick={() => insert("@everyone")}>
              <Icon name="users" size={18} />
              <span class="menu-item-text">@everyone</span>
            </button>
            <button type="button" class="menu-item" onClick={() => insert("@online")}>
              <Icon name="bell" size={18} />
              <span class="menu-item-text">@online</span>
            </button>
          </div>
          <div class="menu-divider" />
          <form
            class="tools-form"
            onSubmit={(e) => {
              e.preventDefault();
              if (!idOk()) return;
              insert(`<${kind()}${id().trim().toUpperCase()}>`);
              setId("");
            }}
          >
            <div class="segmented" role="radiogroup" aria-label={t("tools.mention")}>
              <For each={[["@", "mention.user"], ["%", "mention.role"], ["#", "mention.channel"]] as const}>
                {([k, label]) => (
                  <button type="button" role="radio" aria-checked={kind() === k} onClick={() => setKind(k)}>
                    {t(label)}
                  </button>
                )}
              </For>
            </div>
            <div class="tools-form-row">
              <input
                value={id()}
                placeholder={t("mention.id")}
                aria-label={t("mention.id")}
                dir="ltr"
                spellcheck={false}
                autocomplete="off"
                onInput={(e) => setId(e.currentTarget.value)}
              />
              <button type="submit" class="btn primary small" disabled={!idOk()}>
                {t("tools.insert")}
              </button>
            </div>
            <p class="field-help">{t("mention.help")}</p>
          </form>
        </div>
      </Show>

      <Show when={open() === "time"}>
        <div class="menu tools-pop" role="dialog" aria-label={t("tools.time")}>
          <label class="tools-form">
            <span class="field-help">{t("tools.timePick")}</span>
            <input type="datetime-local" value={when()} onInput={(e) => setWhen(e.currentTarget.value)} />
          </label>
          <div class="menu-divider" />
          <For each={TIME_FORMATS}>
            {(f) => (
              <button type="button" class="menu-item" disabled={seconds() === undefined} onClick={() => insert(`<t:${seconds()}:${f}>`)}>
                <span class="menu-item-text">{seconds() === undefined ? "—" : formatTime(seconds()!, f)}</span>
                <span class="menu-item-hint">{t(TIME_NAMES[f])}</span>
              </button>
            )}
          </For>
        </div>
      </Show>
    </div>
  );
}
