import { For, createSignal } from "solid-js";

import { t } from "../i18n/index.ts";
import { Icon } from "./Icons.tsx";

interface Toast {
  id: number;
  text: string;
  kind: "ok" | "error" | "info";
}

const [toasts, setToasts] = createSignal<Toast[]>([]);
let next = 0;

export function toast(text: string, kind: Toast["kind"] = "info") {
  const id = ++next;
  setToasts((list) => [...list.slice(-3), { id, text, kind }]);
  setTimeout(() => dismiss(id), kind === "error" ? 9000 : 4500);
}

function dismiss(id: number) {
  setToasts((list) => list.filter((x) => x.id !== id));
}

export function Toasts() {
  return (
    <div class="toasts" role="status" aria-live="polite">
      <For each={toasts()}>
        {(x) => (
          <div class={`toast ${x.kind}`}>
            <Icon name={x.kind === "ok" ? "check" : x.kind === "error" ? "alert" : "eye"} />
            <span dir="auto">{x.text}</span>
            <button type="button" class="toast-close" aria-label={t("common.close")} onClick={() => dismiss(x.id)}>
              <Icon name="x" />
            </button>
          </div>
        )}
      </For>
    </div>
  );
}
