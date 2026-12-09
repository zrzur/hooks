import { Show, createMemo, createRoot, createUniqueId, type JSX } from "solid-js";

import { t, type Key } from "../i18n/index.ts";
import { charCount } from "../model.ts";
import { draft, editing, files } from "../state.ts";
import { editKeepsOldPictures } from "../payload.ts";
import { checkMessage, type Issue, type IssueKey } from "../validate.ts";
import { Icon, type IconName } from "./Icons.tsx";
import { TextTools } from "./TextTools.tsx";

/** Everything to fix in the open design, kept up to date */
export const issues = createRoot(() =>
  createMemo(() => {
    const edit = editing();
    const found = checkMessage(draft.message, files.map((f) => f.name), !!edit);
    if (edit && editKeepsOldPictures(draft.message, edit.embedsAsLoaded)) {
      found.push({ key: "edit-old-pictures", path: "embeds" });
    }
    if (edit?.hadText && !draft.message.content.trim()) {
      found.push({ key: "edit-clears-text", path: "content" });
    }
    return found;
  }),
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
  "too-many-rows": "issue.tooManyRows",
  "too-many-components": "issue.tooManyComponents",
  "block-text-total": "issue.blockTextTotal",
  "empty-block": "issue.emptyBlock",
  "needs-picture": "issue.needsPicture",
  "too-many-reactions": "issue.tooManyReactions",
  "bad-reaction": "issue.badReaction",
  "bad-reply": "issue.badReply",
  "needs-file": "issue.needsFile",
  "old-file": "issue.oldFile",
  "new-file-in-edit": "issue.newFileInEdit",
  "bad-thread": "issue.badThread",
  "thread-both": "issue.threadBoth",
  "bad-tag": "issue.badTag",
  "too-many-tags": "issue.tooManyTags",
  "tags-need-thread": "issue.tagsNeedThread",
  "edit-old-pictures": "issue.editOldPictures",
  "too-many-replies": "issue.tooManyReplies",
  "edit-clears-text": "issue.editClearsText",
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
  /** A textarea that grows with its text (Message Studio) */
  autosize?: boolean;
  class?: string;
  /** The formatting bar above a multiline field */
  tools?: boolean;
}

export function TextField(props: TextProps) {
  const id = createUniqueId();
  let area: HTMLTextAreaElement | undefined;
  const error = createMemo(() => (props.path ? issueAt(props.path) : undefined));
  const count = createMemo(() => charCount(props.value));
  // the app shows the counter whenever there is a limit; amber from 90 %
  const showCount = () => props.max !== undefined && (count() > 0 || props.max <= 256);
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
    <div class={`field${props.class ? ` ${props.class}` : ""}`} classList={{ invalid: !!error() }}>
      <div class="field-top">
        <label for={id} classList={{ "sr-only": !!props.hideLabel }}>
          {props.label}
        </label>
        <Show when={showCount()}>
          <span class="field-count" classList={{ near: count() >= props.max! * 0.9, over: count() > props.max! }}>
            {`${count()} / ${props.max!}`}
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
        <Show when={props.tools}>
          <TextTools
            target={() => area}
            value={() => props.value}
            onChange={(v) => {
              props.onInput(v);
              if (props.autosize && area) queueMicrotask(() => grow(area!));
            }}
          />
        </Show>
        <textarea
          {...common()}
          rows={props.rows ?? 4}
          ref={(el) => {
            area = el;
            if (props.autosize) queueMicrotask(() => grow(el));
          }}
          onInput={(e) => {
            props.onInput(e.currentTarget.value);
            if (props.autosize) grow(e.currentTarget);
          }}
        />
      </Show>
      <Show when={props.help}>
        <p class="field-help" id={`${id}-help`}>
          {props.help}
        </p>
      </Show>
      <Show when={error()}>
        <p class="field-error" id={`${id}-error`} role="alert">
          <Icon name="alert" size={14} />
          {error()}
        </p>
      </Show>
    </div>
  );
}

/** Grow a textarea to its text, up to a limit (then it scrolls) */
function grow(el: HTMLTextAreaElement) {
  el.style.height = "auto";
  el.style.height = `${Math.min(el.scrollHeight + 2, 480)}px`;
}

export function Toggle(props: { label: string; checked: boolean; onChange: (on: boolean) => void; help?: string; disabled?: boolean }) {
  const id = createUniqueId();
  return (
    <div class="toggle-row" classList={{ disabled: !!props.disabled }}>
      <label class="toggle" for={id}>
        <span class="toggle-text">
          <span>{props.label}</span>
          <Show when={props.help}>
            <span class="toggle-help">{props.help}</span>
          </Show>
        </span>
        <input id={id} type="checkbox" role="switch" disabled={props.disabled} checked={props.checked} onChange={(e) => props.onChange(e.currentTarget.checked)} />
        <span class="toggle-track" aria-hidden="true">
          <span class="toggle-thumb" />
        </span>
      </label>
    </div>
  );
}

/** A settings section as the app draws one: a quiet title above a card */
export function Section(props: { title: string; icon: IconName; children: JSX.Element; aside?: JSX.Element; id?: string }) {
  const id = createUniqueId();
  return (
    <section class="section" aria-labelledby={id} id={props.id}>
      <header class="section-head">
        <h2 id={id}>
          <Icon name={props.icon} size={16} />
          {props.title}
        </h2>
        {props.aside}
      </header>
      <div class="panel">{props.children}</div>
    </section>
  );
}

export function IconButton(props: {
  icon: IconName;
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
      <Icon name={props.icon} size={18} />
    </button>
  );
}
