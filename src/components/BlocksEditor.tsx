import { For, Index, Show, createSignal, type JSX } from "solid-js";

import { t, type Key } from "../i18n/index.ts";
import {
  LIMITS,
  blockTextCount,
  componentCount,
  emptyBlock,
  emptyButton,
  emptyMedia,
  newId,
  type BlockKind,
  type DraftBlock,
  type DraftButton,
  type DraftMedia,
  type DraftMessage,
} from "../model.ts";
import { reactionWire } from "../payload.ts";
import { attachmentName, storedFileId } from "../links.ts";
import { draft, editing, files, updateMessage } from "../state.ts";
import { isReaction } from "../validate.ts";
import { IconButton, Section, TextField, Toggle, issueAt } from "./Fields.tsx";
import { Icon, type IconName } from "./Icons.tsx";

// The app's own message designer (Message Studio) in this site: blocks in
// cards with tools, an "Add" bar of chips, colour wells with the app's eight
// swatches, and meters for the server's limits.

/** The swatches Message Studio offers for a card's strip */
export const SWATCHES = ["#E0195F", "#55DCC8", "#5865F2", "#F5A623", "#2ECC71", "#D92D2D", "#9B59B6", "#ECEFF4"];

/** A colour well, the app's swatches, and an optional "none" */
export function ColourPicker(props: {
  label: string;
  value: string;
  onChange: (colour: string) => void;
  path?: string;
  allowNone?: boolean;
}) {
  const valid = () => /^#[0-9A-Fa-f]{6}$/.test(props.value);
  const id = `colour-${newId()}`;
  return (
    <div class="colour-picker" role="group" aria-label={props.label}>
      <label class="colour-well" for={id} style={{ "--well": valid() ? props.value : "transparent" }}>
        <input id={id} type="color" value={valid() ? props.value.toLowerCase() : "#e0195f"} onInput={(e) => props.onChange(e.currentTarget.value.toUpperCase())} />
        <span class="sr-only">{props.label}</span>
      </label>
      <div class="swatches">
        <For each={SWATCHES}>
          {(c) => (
            <button
              type="button"
              class="swatch"
              style={{ background: c }}
              aria-label={c}
              aria-pressed={props.value.toUpperCase() === c}
              onClick={() => props.onChange(c)}
            />
          )}
        </For>
      </div>
      <input
        class="colour-text"
        aria-label={props.label}
        value={props.value}
        dir="ltr"
        maxLength={7}
        placeholder={props.allowNone ? t("embeds.noColour") : "#E0195F"}
        aria-invalid={props.path && issueAt(props.path) ? "true" : undefined}
        onInput={(e) => props.onChange(e.currentTarget.value.trim())}
      />
      <Show when={props.allowNone && props.value}>
        <button type="button" class="zbtn text xs" onClick={() => props.onChange("")}>
          {t("embeds.noColour")}
        </button>
      </Show>
      <Show when={props.path && issueAt(props.path)}>
        <p class="field-error" role="alert">
          <Icon name="alert" size={14} />
          {issueAt(props.path!)}
        </p>
      </Show>
    </div>
  );
}

/** One link button's fields */
function ButtonFields(props: { button: DraftButton; path: string; set: (change: (b: DraftButton) => void) => void; onRemove?: () => void }) {
  return (
    <div class="sub-card">
      <div class="button-fields">
        <TextField
          label={t("buttons.label")}
          value={props.button.label}
          max={LIMITS.buttonLabel}
          path={`${props.path}.label`}
          onInput={(v) => props.set((b) => (b.label = v))}
        />
        <TextField
          label={t("buttons.emoji")}
          value={props.button.emoji}
          max={LIMITS.emoji}
          path={`${props.path}.emoji`}
          class="emoji-field"
          onInput={(v) => props.set((b) => (b.emoji = v))}
        />
        <Show when={props.onRemove}>
          <IconButton icon="trash" danger label={t("buttons.remove")} onClick={() => props.onRemove!()} />
        </Show>
      </div>
      <TextField
        label={t("buttons.url")}
        value={props.button.url}
        type="url"
        dir="ltr"
        placeholder="https://"
        path={`${props.path}.url`}
        onInput={(v) => props.set((b) => (b.url = v))}
      />
    </div>
  );
}

/** One picture's fields (address, words for screen readers, spoiler) */
function MediaFields(props: { media: DraftMedia; path: string; set: (change: (m: DraftMedia) => void) => void; onRemove?: () => void }) {
  return (
    <div class="sub-card">
      <div class="button-fields">
        <TextField
          label={t("blocks.pictureUrl")}
          value={props.media.url}
          type="url"
          dir="ltr"
          placeholder="https://…/picture.png"
          path={`${props.path}.url`}
          onInput={(v) => props.set((m) => (m.url = v))}
        />
        <Show when={props.onRemove}>
          <IconButton icon="trash" danger label={t("blocks.removePicture")} onClick={() => props.onRemove!()} />
        </Show>
      </div>
      <Show when={!editing() && files.some((f) => f.preview)}>
        <FileChoice value={props.media.url} pictures onPick={(v) => props.set((m) => (m.url = v))} />
      </Show>
      <TextField
        label={t("blocks.pictureAlt")}
        value={props.media.description}
        max={LIMITS.mediaDescription}
        path={`${props.path}.description`}
        onInput={(v) => props.set((m) => (m.description = v))}
      />
      <Toggle label={t("blocks.spoiler")} checked={props.media.spoiler} onChange={(on) => props.set((m) => (m.spoiler = on))} />
    </div>
  );
}

const KIND: Record<BlockKind, { icon: IconName; name: Key }> = {
  card: { icon: "card", name: "blocks.card" },
  text: { icon: "text", name: "blocks.text" },
  section: { icon: "image", name: "blocks.section" },
  gallery: { icon: "image", name: "blocks.gallery" },
  separator: { icon: "minus", name: "blocks.separator" },
  buttons: { icon: "link", name: "blocks.buttons" },
  file: { icon: "file", name: "blocks.file" },
};

/**
 * Choose one of the files added under "Files" (sent with the message), or
 * keep the one a sent message already has
 */
function FileChoice(props: { value: string; pictures?: boolean; onPick: (value: string) => void }) {
  const picked = () => attachmentName(props.value.trim());
  const choices = () => files.filter((f) => !props.pictures || f.preview);
  return (
    <div class="file-choice">
      <Show when={storedFileId(props.value.trim())}>
        <span class="file-chip on">
          <Icon name="file" size={16} />
          {t("blocks.fileKept")}
        </span>
      </Show>
      <Show
        when={!editing() && choices().length}
        fallback={
          <Show when={!storedFileId(props.value.trim())}>
            <p class="field-help">{t(editing() ? "blocks.fileNoneInEdit" : "blocks.fileNone")}</p>
          </Show>
        }
      >
        <span class="file-choice-label">{t(props.pictures ? "blocks.fromFiles" : "blocks.pickFile")}</span>
        <For each={choices()}>
          {(f) => (
            <button
              type="button"
              class="file-chip"
              classList={{ on: picked() === f.name }}
              aria-pressed={picked() === f.name}
              onClick={() => props.onPick(`attachment://${f.name}`)}
            >
              <Show when={f.preview} fallback={<Icon name="file" size={16} />}>
                <img src={f.preview} alt="" />
              </Show>
              <span dir="auto">{f.name}</span>
            </button>
          )}
        </For>
      </Show>
    </div>
  );
}

function freshCopy(b: DraftBlock): DraftBlock {
  const copy = structuredClone(b);
  const renew = (x: DraftBlock) => {
    x.id = newId();
    x.picture.id = newId();
    x.button.id = newId();
    x.items.forEach((m) => (m.id = newId()));
    x.buttons.forEach((y) => (y.id = newId()));
    x.children.forEach(renew);
  };
  renew(copy);
  return copy;
}

/**
 * A list of blocks: the top level of the message, or the inside of a card.
 * `get` finds the list in the message, so every change goes through the store.
 */
function BlockList(props: { get: (m: DraftMessage) => DraftBlock[]; list: DraftBlock[]; path: string; nested: boolean }) {
  const change = (fn: (list: DraftBlock[]) => void) => updateMessage((m) => fn(props.get(m)));
  const add = (kind: BlockKind) => change((list) => void list.push(emptyBlock(kind)));
  const kinds = (): BlockKind[] =>
    props.nested
      ? ["text", "section", "gallery", "file", "separator", "buttons"]
      : ["card", "text", "section", "gallery", "file", "separator", "buttons"];
  return (
    <div class="block-list">
      <Index each={props.list}>
        {(block, i) => (
          <BlockCard
            block={block()}
            index={i}
            count={props.list.length}
            path={`${props.path}.${i}`}
            set={(fn) => change((list) => fn(list[i]!))}
            move={(by) =>
              change((list) => {
                const [item] = list.splice(i, 1);
                list.splice(i + by, 0, item!);
              })
            }
            copy={() => change((list) => void list.splice(i + 1, 0, freshCopy(list[i]!)))}
            remove={() => change((list) => void list.splice(i, 1))}
            getSelf={(m) => props.get(m)[i]!}
          />
        )}
      </Index>
      <div class="add-bar">
        <span class="add-bar-label">{t("blocks.add")}</span>
        <For each={kinds()}>
          {(kind) => (
            <button type="button" class="add-chip" onClick={() => add(kind)}>
              <Icon name={KIND[kind].icon} size={16} />
              {t(KIND[kind].name)}
            </button>
          )}
        </For>
      </div>
    </div>
  );
}

function BlockCard(props: {
  block: DraftBlock;
  index: number;
  count: number;
  path: string;
  set: (fn: (b: DraftBlock) => void) => void;
  move: (by: number) => void;
  copy: () => void;
  remove: () => void;
  getSelf: (m: DraftMessage) => DraftBlock;
}) {
  const b = () => props.block;
  const issue = () =>
    issueAt(props.path) ?? issueAt(`${props.path}.text`) ?? issueAt(`${props.path}.paragraphs.0`) ??
    issueAt(`${props.path}.buttons`) ?? issueAt(`${props.path}.items`) ?? issueAt(`${props.path}.children`);
  return (
    <div class="block-card" classList={{ "is-card": b().kind === "card" }}>
      <div class="block-head">
        <Icon name={KIND[b().kind].icon} size={16} />
        <span class="block-name">{t(KIND[b().kind].name)}</span>
        <span class="block-tools">
          <IconButton icon="up" label={t("embeds.moveUp")} disabled={props.index === 0} onClick={() => props.move(-1)} />
          <IconButton icon="down" label={t("embeds.moveDown")} disabled={props.index === props.count - 1} onClick={() => props.move(1)} />
          <IconButton icon="copy" label={t("embeds.duplicate")} onClick={props.copy} />
          <IconButton icon="trash" danger label={t("blocks.remove")} onClick={props.remove} />
        </span>
      </div>
      <Show when={issue()}>
        <p class="field-error" role="alert">
          <Icon name="alert" size={14} />
          {issue()}
        </p>
      </Show>
      <div class="block-body">
        <Show when={b().kind === "text"}>
          <TextField
            label={t("blocks.text")}
            hideLabel
            multiline
            tools
            autosize
            rows={3}
            value={b().text}
            placeholder={t("content.placeholder")}
            path={`${props.path}.text`}
            onInput={(v) => props.set((x) => (x.text = v))}
          />
        </Show>

        <Show when={b().kind === "section"}>
          <Index each={b().paragraphs}>
            {(p, j) => (
              <div class="paragraph-row">
                <TextField
                  label={t("blocks.paragraph", { n: j + 1 })}
                  multiline
                  autosize
                  rows={2}
                  value={p()}
                  path={`${props.path}.paragraphs.${j}`}
                  onInput={(v) => props.set((x) => (x.paragraphs[j] = v))}
                />
                <Show when={b().paragraphs.length > 1}>
                  <IconButton icon="x" label={t("blocks.removeParagraph")} onClick={() => props.set((x) => void x.paragraphs.splice(j, 1))} />
                </Show>
              </div>
            )}
          </Index>
          <Show when={b().paragraphs.length < LIMITS.sectionTexts}>
            <button type="button" class="zbtn text sm" onClick={() => props.set((x) => void x.paragraphs.push(""))}>
              <Icon name="plus" size={16} />
              {t("blocks.addParagraph")}
            </button>
          </Show>
          <div class="segmented" role="radiogroup" aria-label={t("blocks.beside")}>
            <For each={["none", "picture", "button"] as const}>
              {(a) => (
                <button
                  type="button"
                  role="radio"
                  aria-checked={b().accessory === a}
                  onClick={() => props.set((x) => (x.accessory = a))}
                >
                  {t(a === "none" ? "blocks.besideNothing" : a === "picture" ? "blocks.besidePicture" : "blocks.besideButton")}
                </button>
              )}
            </For>
          </div>
          <Show when={b().accessory === "picture"}>
            <MediaFields media={b().picture} path={`${props.path}.picture`} set={(fn) => props.set((x) => fn(x.picture))} />
          </Show>
          <Show when={b().accessory === "button"}>
            <ButtonFields button={b().button} path={`${props.path}.button`} set={(fn) => props.set((x) => fn(x.button))} />
          </Show>
        </Show>

        <Show when={b().kind === "file"}>
          <p class="field-help">{t("blocks.fileHelp")}</p>
          <FileChoice value={b().picture.url} onPick={(v) => props.set((x) => (x.picture.url = v))} />
          <Toggle label={t("blocks.spoiler")} checked={b().picture.spoiler} onChange={(on) => props.set((x) => (x.picture.spoiler = on))} />
        </Show>

        <Show when={b().kind === "gallery"}>
          <Index each={b().items}>
            {(m, j) => (
              <MediaFields
                media={m()}
                path={`${props.path}.items.${j}`}
                set={(fn) => props.set((x) => fn(x.items[j]!))}
                onRemove={() => props.set((x) => void x.items.splice(j, 1))}
              />
            )}
          </Index>
          <Show when={b().items.length < LIMITS.galleryItems}>
            <button type="button" class="zbtn text sm" onClick={() => props.set((x) => void x.items.push(emptyMedia()))}>
              <Icon name="plus" size={16} />
              {t("blocks.addPicture")}
            </button>
          </Show>
        </Show>

        <Show when={b().kind === "separator"}>
          <Toggle label={t("blocks.showLine")} checked={b().divider} onChange={(on) => props.set((x) => (x.divider = on))} />
          <div class="segmented" role="radiogroup" aria-label={t("blocks.space")}>
            <button type="button" role="radio" aria-checked={!b().large} onClick={() => props.set((x) => (x.large = false))}>
              {t("blocks.spaceSmall")}
            </button>
            <button type="button" role="radio" aria-checked={b().large} onClick={() => props.set((x) => (x.large = true))}>
              {t("blocks.spaceLarge")}
            </button>
          </div>
        </Show>

        <Show when={b().kind === "buttons"}>
          <Index each={b().buttons}>
            {(x, j) => (
              <ButtonFields
                button={x()}
                path={`${props.path}.buttons.${j}`}
                set={(fn) => props.set((y) => fn(y.buttons[j]!))}
                onRemove={() => props.set((y) => void y.buttons.splice(j, 1))}
              />
            )}
          </Index>
          <Show when={b().buttons.length < LIMITS.buttonsPerRow}>
            <button type="button" class="zbtn text sm" onClick={() => props.set((x) => void x.buttons.push(emptyButton()))}>
              <Icon name="plus" size={16} />
              {t("buttons.add")}
            </button>
          </Show>
        </Show>

        <Show when={b().kind === "card"}>
          <Toggle
            label={t("blocks.strip")}
            checked={!!b().accent}
            onChange={(on) => props.set((x) => (x.accent = on ? "#E0195F" : ""))}
          />
          <Show when={b().accent}>
            <ColourPicker label={t("blocks.strip")} value={b().accent} path={`${props.path}.accent`} onChange={(c) => props.set((x) => (x.accent = c))} />
          </Show>
          <Toggle label={t("blocks.spoilerCard")} checked={b().spoiler} onChange={(on) => props.set((x) => (x.spoiler = on))} />
          <BlockList get={(m) => props.getSelf(m).children} list={b().children} path={`${props.path}.children`} nested />
        </Show>
      </div>
    </div>
  );
}

function Meter(props: { value: number; max: number; label: Key }): JSX.Element {
  return (
    <span class="meter" classList={{ over: props.value > props.max }}>
      {t(props.label, { n: props.value, max: props.max })}
    </span>
  );
}

/** Cards and blocks: the app's newer message layout, next to embeds */
export function Blocks() {
  return (
    <Section title={t("blocks.title")} icon="card">
      <p class="box-help">{t("blocks.help")}</p>
      <div class="meters">
        <Meter value={componentCount(draft.message.blocks)} max={LIMITS.components} label="blocks.metersParts" />
        <Meter value={draft.message.blocks.filter((b) => b.kind === "buttons").length} max={LIMITS.rows} label="blocks.metersRows" />
        <Meter value={blockTextCount(draft.message.blocks)} max={LIMITS.blockText} label="blocks.metersText" />
      </div>
      <Show when={issueAt("blocks")}>
        <p class="field-error" role="alert">
          <Icon name="alert" size={14} />
          {issueAt("blocks")}
        </p>
      </Show>
      <BlockList get={(m) => m.blocks} list={draft.message.blocks} path="blocks" nested={false} />
    </Section>
  );
}

/** Reactions already under the message, as the app's chips */
export function Reactions() {
  const [value, setValue] = createSignal("");
  const [error, setError] = createSignal(false);
  const add = () => {
    const v = value().trim();
    if (!v) return;
    if (!isReaction(v)) return setError(true);
    setError(false);
    if (draft.message.reactions.map(reactionWire).includes(reactionWire(v))) return setValue("");
    if (draft.message.reactions.length >= LIMITS.reactions) return;
    updateMessage((m) => void m.reactions.push(v));
    setValue("");
  };
  return (
    <Section
      title={t("reactions.title")}
      icon="smiley"
      aside={<span class="box-count">{`${draft.message.reactions.length} / ${LIMITS.reactions}`}</span>}
    >
      <p class="box-help">{t("reactions.help")}</p>
      <Show when={draft.message.reactions.length}>
        <div class="reaction-edit-list">
          <Index each={draft.message.reactions}>
            {(r, i) => (
              <span class="reaction-edit" classList={{ bad: !!issueAt(`reactions.${i}`) }}>
                <span>{r()}</span>
                <button
                  type="button"
                  class="reaction-edit-remove"
                  aria-label={t("reactions.remove", { emoji: r() })}
                  onClick={() => updateMessage((m) => void m.reactions.splice(i, 1))}
                >
                  <Icon name="x" size={14} />
                </button>
              </span>
            )}
          </Index>
        </div>
      </Show>
      <form
        class="inline-form"
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
      >
        <TextField
          label={t("reactions.add")}
          hideLabel
          value={value()}
          placeholder={t("reactions.placeholder")}
          onInput={(v) => {
            setValue(v);
            setError(false);
          }}
        />
        <button type="submit" class="zbtn tonal md" disabled={!value().trim() || draft.message.reactions.length >= LIMITS.reactions}>
          <Icon name="plus" size={16} />
          {t("reactions.add")}
        </button>
      </form>
      <Show when={error()}>
        <p class="field-error" role="alert">
          <Icon name="alert" size={14} />
          {t("issue.badReaction")}
        </p>
      </Show>
      <Toggle
        label={t("reactions.restrict")}
        help={t("reactions.restrictHelp")}
        checked={draft.message.restrictReactions}
        disabled={draft.message.reactions.length === 0}
        onChange={(on) => updateMessage((m) => (m.restrictReactions = on))}
      />
    </Section>
  );
}
