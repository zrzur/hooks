import { Show, createMemo, createRoot, createUniqueId, type JSX } from "solid-js";

import { t, type Key } from "../i18n/index.ts";
import { charCount } from "../model.ts";
import { draft, files } from "../state.ts";
import { checkMessage, type Issue, type IssueKey } from "../validate.ts";
import { Icon } from "./Icons.tsx";

/** Everything to fix in the open design, kept up to date */
export const issues = createRoot(() =>
  createMemo(() => checkMessage(draft.message, files.map((f) => f.name))),
);

const ISSUE_TEXT: Record<IssueKey, Key> = {
  nothing: "issue.nothing",
  "too-long": "issue.tooLong",
  "bad-address": "issue.badAddress",
  "bad-picture": "issue.badPicture",
  "missing-file": "issue.missingFile",
  "bad-colour": "issue.badColour",
  "too-many-embeds": "issue.tooManyEmbeds",
  "too-many-fields": "issue.tooManyFields",
  "embed-total": "issue.embedTotal",
  "empty-embed": "issue.emptyEmbed",
  "field-needs-both": "issue.fieldNeedsBoth",
  "button-needs-label": "issue.buttonNeedsLabel",
  "button-needs-address": "issue.buttonNeedsAddress",
  "too-many-files": "issue.tooManyFiles",
  "secret-link": "issue.secretLink",
};

export function issueText(issue: Issue): string {
  return t(ISSUE_TEXT[issue.key], { max: issue.max ?? 0 });
}

/** The first problem at exactly this place */
export function issueAt(path: string): string | undefined {
  // "nothing" is shown on the send bar, not on the empty text box
  const found = issues().find((i) => i.path === path && i.key !== "nothing");
  return found ? issueText(found) : undefined;
}

interface TextProps {
  label: string;
  value: string;
  onInput: (value: string) => void;
  path?: string;
  max?: number;
  placeholder?: string;
  help?: string;
  type?: "text" | "url";
  dir?: "ltr" | "auto";
  multiline?: boolean;
  rows?: number;
  hideLabel?: boolean;
}

export function TextField(props: TextProps) {
  const id = createUniqueId();
  const error = createMemo(() => (props.path ? issueAt(props.path) : undefined));
  const count = createMemo(() => charCount(props.value));
  const showCount = () => props.max !== undefined && count() > props.max * 0.8;
  const describedBy = () => [props.help && `${id}-help`, error() && `${id}-error`].filter(Boolean).join(" ") || undefined;
  const common = (): JSX.InputHTMLAttributes<HTMLInputElement> & JSX.TextareaHTMLAttributes<HTMLTextAreaElement> => ({
    id,
    value: props.value,
    placeholder: props.placeholder,
    dir: props.dir ?? "auto",
    spellcheck: props.type !== "url",
    autocomplete: "off",
    "aria-invalid": error() ? "true" : undefined,
    "aria-describedby": describedBy(),
  });
  return (
    <div class="field" classList={{ invalid: !!error() }}>
      <div class="field-top">
        <label for={id} classList={{ "sr-only": !!props.hideLabel }}>
          {props.label}
        </label>
        <Show when={showCount()}>
          <span class="field-count" classList={{ over: count() > props.max! }}>
            {t("common.characters", { n: count(), max: props.max! })}
          </span>
        </Show>
      </div>
      <Show
        when={props.multiline}
        fallback={
          <input
            {...common()}
            type={props.type === "url" ? "url" : "text"}
            inputMode={props.type === "url" ? "url" : undefined}
            onInput={(e) => props.onInput(e.currentTarget.value)}
          />
        }
      >
        <textarea {...common()} rows={props.rows ?? 4} onInput={(e) => props.onInput(e.currentTarget.value)} />
      </Show>
      <Show when={props.help}>
        <p class="field-help" id={`${id}-help`}>
          {props.help}
        </p>
      </Show>
      <Show when={error()}>
        <p class="field-error" id={`${id}-error`} role="alert">
          <Icon name="alert" />
          {error()}
        </p>
      </Show>
    </div>
  );
}

export function Toggle(props: { label: string; checked: boolean; onChange: (on: boolean) => void; help?: string }) {
  const id = createUniqueId();
  return (
    <div class="toggle-row">
      <label class="toggle" for={id}>
        <span class="toggle-text">
          <span>{props.label}</span>
          <Show when={props.help}>
            <span class="toggle-help">{props.help}</span>
          </Show>
        </span>
        <input id={id} type="checkbox" role="switch" checked={props.checked} onChange={(e) => props.onChange(e.currentTarget.checked)} />
        <span class="toggle-track" aria-hidden="true">
          <span class="toggle-thumb" />
        </span>
      </label>
    </div>
  );
}

/** A box with a heading: the one card style of the page */
export function Section(props: { title: string; icon: string; children: JSX.Element; aside?: JSX.Element; id?: string }) {
  const id = createUniqueId();
  return (
    <section class="box" aria-labelledby={id} id={props.id}>
      <header class="box-head">
        <h2 id={id}>
          <Icon name={props.icon} />
          {props.title}
        </h2>
        {props.aside}
      </header>
      <div class="box-body">{props.children}</div>
    </section>
  );
}

export function IconButton(props: {
  icon: string;
  label: string;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      class="icon-button"
      classList={{ danger: !!props.danger }}
      title={props.label}
      aria-label={props.label}
      disabled={props.disabled}
      onClick={() => props.onClick()}
    >
      <Icon name={props.icon} />
    </button>
  );
}
