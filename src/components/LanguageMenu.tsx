import { For, Show, createSignal, onCleanup, onMount } from "solid-js";

import { LANGUAGES, lang, setLang, t, type Lang } from "../i18n/index.ts";
import { Icon } from "./Icons.tsx";

/**
 * The language picker as the app draws a select (FloatingSelect.tsx): a
 * field-like trigger, and a floating card of items under it. Arrow keys,
 * Home and End move, Escape and Tab close, a click outside closes.
 */
export function LanguageMenu() {
  const [open, setOpen] = createSignal(false);
  let root: HTMLDivElement | undefined;
  let trigger: HTMLButtonElement | undefined;
  let menu: HTMLDivElement | undefined;

  const items = () => [...(menu?.querySelectorAll<HTMLButtonElement>("[role=menuitemradio]") ?? [])];
  const focusItem = (i: number) => {
    const list = items();
    if (!list.length) return;
    list[(i + list.length) % list.length]!.focus();
  };
  const show = (at: "chosen" | "first" | "last" = "chosen") => {
    setOpen(true);
    queueMicrotask(() => {
      const list = items();
      if (at === "last") return focusItem(list.length - 1);
      if (at === "first") return focusItem(0);
      focusItem(Math.max(0, LANGUAGES.findIndex((l) => l.code === lang())));
    });
  };
  const close = (refocus = true) => {
    if (!open()) return;
    setOpen(false);
    if (refocus) trigger?.focus();
  };
  const choose = (code: Lang) => {
    setLang(code);
    close();
  };

  onMount(() => {
    const outside = (e: PointerEvent) => {
      if (open() && root && !root.contains(e.target as Node)) close(false);
    };
    document.addEventListener("pointerdown", outside);
    onCleanup(() => document.removeEventListener("pointerdown", outside));
  });

  const onMenuKey = (e: KeyboardEvent) => {
    const list = items();
    const at = list.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === "ArrowDown") focusItem(at + 1);
    else if (e.key === "ArrowUp") focusItem(at < 0 ? list.length - 1 : at - 1);
    else if (e.key === "Home") focusItem(0);
    else if (e.key === "End") focusItem(list.length - 1);
    else if (e.key === "Escape") close();
    else if (e.key === "Tab") return close(false);
    else return;
    e.preventDefault();
  };

  const current = () => LANGUAGES.find((l) => l.code === lang())?.name ?? lang();

  return (
    <div class="lang-menu" ref={root}>
      <button
        ref={trigger}
        type="button"
        class="lang-trigger"
        classList={{ open: open() }}
        aria-haspopup="menu"
        aria-expanded={open()}
        aria-label={`${t("app.language")}: ${current()}`}
        onClick={() => (open() ? close(false) : show())}
        onKeyDown={(e) => {
          if (open()) return;
          if (e.key === "ArrowDown") {
            e.preventDefault();
            show("first");
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            show("last");
          }
        }}
      >
        <Icon name="globe" size={18} />
        <span class="lang-trigger-value">{current()}</span>
        <Icon name="chevron" size={16} class="lang-trigger-caret" />
      </button>
      <Show when={open()}>
        <div class="menu lang-list" role="menu" aria-label={t("app.language")} ref={menu} onKeyDown={onMenuKey}>
          <For each={LANGUAGES}>
            {(l) => (
              <button
                type="button"
                role="menuitemradio"
                class="menu-item"
                aria-checked={l.code === lang()}
                lang={l.code}
                onClick={() => choose(l.code)}
              >
                <span class="menu-item-text">{l.name}</span>
                <Show when={l.code === lang()}>
                  <Icon name="check" size={16} class="menu-item-check" />
                </Show>
              </button>
            )}
          </For>
        </div>
      </Show>
    </div>
  );
}
