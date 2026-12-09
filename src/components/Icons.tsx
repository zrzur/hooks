import type { JSX } from "solid-js";

import { For } from "solid-js";
import { Dynamic } from "solid-js/web";

import { ICONS, type IconName } from "../icons.gen.ts";

export type { IconName };

/**
 * The Zrzur app's own icons (Hugeicons "Stroke Rounded", outline weight 1.5
 * as the app's chrome draws them), from src/icons.gen.ts.
 */
export function Icon(props: { name: IconName; class?: string; label?: string; size?: number }): JSX.Element {
  return (
    <svg
      class={`icon${props.class ? ` ${props.class}` : ""}`}
      viewBox="0 0 24 24"
      width={props.size ?? 20}
      height={props.size ?? 20}
      fill="none"
      stroke-width={(props.size ?? 20) <= 16 ? 1.75 : 1.5}
      role={props.label ? "img" : undefined}
      aria-label={props.label}
      aria-hidden={props.label ? undefined : "true"}
    >
      <For each={ICONS[props.name] as readonly (readonly [string, Record<string, string>])[]}>
        {([tag, attrs]) => <Dynamic component={tag} {...attrs} />}
      </For>
    </svg>
  );
}

/** Zrzur's mark (the laughing controller face), from the brand files */
export function ZrzurMark(props: { class?: string }): JSX.Element {
  return (
    <svg class={props.class} viewBox="14 28 228 228" aria-hidden="true">
      <path
        fill="currentColor"
        fill-rule="evenodd"
        d="M 84 78 L 172 78 C 181 78 187 81 193 88 L 226 124 C 237 136 237 148 226 159 L 210 175 C 199 186 185 186 175 176 L 166 167 C 162 163 157 161 150 161 L 106 161 C 99 161 94 163 90 167 L 81 176 C 71 186 57 186 46 175 L 30 159 C 19 148 19 136 30 124 L 63 88 C 69 81 75 78 84 78 Z M 68 126 C 70 113 78 104 89 104 C 102 103 112 112 115 125 C 117 132 112 135 107 131 C 101 126 96 122 91 122 C 85 122 80 126 75 131 C 70 135 67 132 68 126 Z M 188 126 C 186 113 178 104 167 104 C 154 103 144 112 141 125 C 139 132 144 135 149 131 C 155 126 160 122 165 122 C 171 122 176 126 181 131 C 186 135 189 132 188 126 Z"
      />
    </svg>
  );
}
