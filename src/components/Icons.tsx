import type { JSX } from "solid-js";

/** One stroke icon set, 24 px grid, drawn for this site */
const PATHS: Record<string, string[]> = {
  plus: ["M12 5v14", "M5 12h14"],
  x: ["M6 6l12 12", "M18 6L6 18"],
  trash: ["M4 7h16", "M10 11v6", "M14 11v6", "M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12", "M9 7V4h6v3"],
  up: ["M12 19V5", "M6 11l6-6 6 6"],
  down: ["M12 5v14", "M6 13l6 6 6-6"],
  copy: ["M9 9h10v10H9z", "M5 15V5h10"],
  chevron: ["M6 9l6 6 6-6"],
  send: ["M4 12l16-8-6 16-3-7z", "M11 13l9-9"],
  save: ["M5 4h11l3 3v13H5z", "M8 4v5h7V4", "M8 20v-6h8v6"],
  upload: ["M12 16V4", "M7 9l5-5 5 5", "M5 20h14"],
  download: ["M12 4v12", "M7 11l5 5 5-5", "M5 20h14"],
  globe: ["M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18", "M3 12h18", "M12 3c3 3 3 15 0 18", "M12 3c-3 3-3 15 0 18"],
  check: ["M5 12l5 5 9-10"],
  alert: ["M12 4l9 16H3z", "M12 10v4", "M12 17v.5"],
  image: ["M4 5h16v14H4z", "M4 16l5-5 4 4 3-3 4 4", "M15 9.5a1 1 0 1 0 0-.1"],
  file: ["M6 3h8l4 4v14H6z", "M14 3v4h4"],
  external: ["M14 4h6v6", "M20 4l-9 9", "M18 14v6H4V6h6"],
  thread: ["M5 5h14v10H9l-4 4z"],
  webhook: ["M9 15a4 4 0 1 1 3-6.5", "M15 9a4 4 0 1 1-1 7.5", "M12 8.5L9 15h7", "M15 9l-3 6.5"],
  bell: ["M6 16h12l-1.5-2V10a4.5 4.5 0 0 0-9 0v4L6 16Z", "M10 19a2 2 0 0 0 4 0"],
  "bell-off": ["M6 16h12l-1.5-2V10a4.5 4.5 0 0 0-7.6-3.3", "M10 19a2 2 0 0 0 4 0", "M4 4l16 16"],
  edit: ["M4 20h4L19 9l-4-4L4 16z", "M13 7l4 4"],
  link: ["M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1", "M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"],
  eye: ["M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z", "M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6"],
  folder: ["M3 6h6l2 2h10v11H3z"],
  refresh: ["M20 11a8 8 0 0 0-14-5l-2 2", "M4 4v4h4", "M4 13a8 8 0 0 0 14 5l2-2", "M20 20v-4h-4"],
  lock: ["M6 11h12v9H6z", "M8 11V8a4 4 0 0 1 8 0v3"],
};

export function Icon(props: { name: keyof typeof PATHS | string; class?: string; label?: string }): JSX.Element {
  return (
    <svg
      class={`icon ${props.class ?? ""}`}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.8"
      stroke-linecap="round"
      stroke-linejoin="round"
      role={props.label ? "img" : undefined}
      aria-label={props.label}
      aria-hidden={props.label ? undefined : "true"}
    >
      {(PATHS[props.name] ?? []).map((d) => (
        <path d={d} />
      ))}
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
