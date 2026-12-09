import { For, Match, Show, Switch, createMemo, createSignal, type JSX } from "solid-js";

import { defaultAvatar } from "../avatars.ts";
import { t } from "../i18n/index.ts";
import { fileAddress } from "../api.ts";
import { filesInBlocks } from "../blocks.ts";
import { attachmentName, isWebAddress, parseChannelLink, parseMessageLink, storedFileId } from "../links.ts";
import { embedIsEmpty, type DraftMessage, type DraftBlock, type DraftButton, type DraftEmbed, type DraftField, type DraftMedia } from "../model.ts";
import { reactionWire, replyIds } from "../payload.ts";
import { draft, files, showPictures, targets } from "../state.ts";
import { Icon, ZrzurMark } from "./Icons.tsx";
import { Markdown, SafeLink, calendarTime, directionOf } from "./Markdown.tsx";

// The message as Zrzur draws it in a channel: the row (Container.tsx), the
// embeds (TextEmbed.tsx), the blocks and buttons (MessageComponents.tsx,
// MediaBlocks.tsx), files (Attachment.tsx) and reactions (Reactions.tsx).

/** A picture address as the preview may load it: a web address, or a file added here */
function pictureSource(value: string): string | undefined {
  const stored = storedFileId(value);
  if (stored) return fileAddress(stored, "attachments");
  const name = attachmentName(value);
  if (name !== undefined) return files.find((f) => f.name === name)?.preview;
  return isWebAddress(value) ? value : undefined;
}

/** A picture, or a quiet frame while pictures from someone else wait for a click */
function Picture(props: { src: string; class: string; alt?: string; title?: string }): JSX.Element {
  const source = () => pictureSource(props.src);
  const local = () => attachmentName(props.src) !== undefined;
  const [failed, setFailed] = createSignal(false);
  return (
    <Show
      when={source() && !failed()}
      fallback={
        <span class={`${props.class} picture-missing`} role="img" aria-label={props.alt || t("preview.pictureMissing")}>
          <Icon name="image" />
        </span>
      }
    >
      <Show
        when={showPictures() || local()}
        fallback={
          <span class={`${props.class} picture-held`} role="img" aria-label={t("preview.pictureHidden")}>
            <Icon name="eye-off" />
          </span>
        }
      >
        <img
          class={props.class}
          src={source()}
          alt={props.alt ?? ""}
          title={props.title}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          draggable={false}
          onError={() => setFailed(true)}
        />
      </Show>
    </Show>
  );
}

// --- embeds -------------------------------------------------------------------

/** Up to three side-by-side fields share a row; a field on its own line gets its own */
function fieldRows(fields: DraftField[]): DraftField[][] {
  const rows: DraftField[][] = [];
  for (const field of fields) {
    if (!field.name.trim() || !field.value.trim()) continue;
    const last = rows[rows.length - 1];
    if (field.inline && last && last[0]!.inline && last.length < 3) last.push(field);
    else rows.push([field]);
  }
  return rows;
}

/** Long descriptions fold, as in the app (over 600 characters) */
function Description(props: { text: string }) {
  const [open, setOpen] = createSignal(false);
  const long = () => props.text.length > 600;
  return (
    <>
      <div class="embed-description" classList={{ folded: long() && !open() }}>
        <Markdown text={props.text} />
      </div>
      <Show when={long()}>
        <button type="button" class="embed-more" onClick={() => setOpen(!open())}>
          {open() ? t("preview.showLess") : t("preview.showMore")}
        </button>
      </Show>
    </>
  );
}

function EmbedCard(props: { embed: DraftEmbed }) {
  const e = () => props.embed;
  const rows = createMemo(() => fieldRows(e().fields));
  const direction = createMemo(() =>
    directionOf([e().title, ...e().fields.map((f) => f.name), e().footerText, e().description].filter(Boolean).join(" ")),
  );
  const colour = () => (/^#[0-9A-Fa-f]{6}$/.test(e().colour) ? e().colour : undefined);
  const time = () => {
    if (!e().timestamp) return undefined;
    const d = new Date(e().timestamp);
    return Number.isNaN(d.getTime()) ? undefined : d;
  };
  return (
    <div
      class="embed"
      dir={direction()}
      classList={{ rich: rows().length > 0 }}
      style={colour() ? { "border-inline-start": `2px solid ${colour()}` } : undefined}
    >
      <div class="embed-body">
        <Show when={e().authorName.trim()}>
          <div class="embed-author">
            <Show when={e().authorIcon}>
              <Picture src={e().authorIcon} class="embed-icon" />
            </Show>
            <SafeLink href={isWebAddress(e().authorUrl) ? e().authorUrl : undefined} class="embed-author-name">
              {e().authorName}
            </SafeLink>
          </div>
        </Show>
        <Show when={e().title.trim()}>
          <div class="embed-title" classList={{ link: isWebAddress(e().url) }}>
            <SafeLink href={isWebAddress(e().url) ? e().url : undefined} class="embed-title-text">
              <Markdown text={e().title} inline />
            </SafeLink>
          </div>
        </Show>
        <Show when={e().description.trim()}>
          <Description text={e().description} />
        </Show>
        <Show when={rows().length}>
          <For each={rows()}>
            {(row) => (
              <div class="embed-field-row" style={{ "grid-template-columns": `repeat(${row.length}, minmax(0, 1fr))` }}>
                <For each={row}>
                  {(field) => (
                    <div class="embed-field">
                      <div class="embed-field-name">
                        <Markdown text={field.name} inline />
                      </div>
                      <div class="embed-field-value">
                        <Markdown text={field.value} />
                      </div>
                    </div>
                  )}
                </For>
              </div>
            )}
          </For>
        </Show>
        <Show when={e().image}>
          <Picture src={e().image} class="embed-image" />
        </Show>
        <Show when={e().footerText.trim() || time()}>
          <div class="embed-footer">
            <Show when={e().footerText.trim() && e().footerIcon}>
              <Picture src={e().footerIcon} class="embed-icon" />
            </Show>
            <span>
              {e().footerText.trim()}
              <Show when={e().footerText.trim() && time()}>{" · "}</Show>
              <Show when={time()}>{(d) => <time dateTime={d().toISOString()}>{calendarTime(d())}</time>}</Show>
            </span>
          </div>
        </Show>
      </div>
      <Show when={e().thumbnail}>
        <Picture src={e().thumbnail} class="embed-thumbnail" />
      </Show>
    </div>
  );
}

// --- blocks ---------------------------------------------------------------------

function LinkButton(props: { button: DraftButton }) {
  const b = () => props.button;
  const emojiOnly = () => !b().label.trim() && !!b().emoji.trim();
  return (
    <SafeLink href={isWebAddress(b().url) ? b().url : undefined} class={`zbutton${emojiOnly() ? " square" : ""}`} title={b().url}>
      <Show when={b().emoji.trim()}>
        <span class="zbutton-emoji">
          <Markdown text={b().emoji.trim()} inline />
        </span>
      </Show>
      <Show when={b().label.trim()}>
        <span class="zbutton-label" dir="auto">
          {b().label.trim()}
        </span>
      </Show>
      <Show when={!emojiOnly()}>
        <Icon name="external" size={16} />
      </Show>
    </SafeLink>
  );
}

/** Hidden behind a blur until the reader asks (MediaBlocks.tsx Veil) */
function Veil(props: { hidden: boolean; children: JSX.Element }) {
  const [shown, setShown] = createSignal(false);
  const veiled = () => props.hidden && !shown();
  return (
    <div class="veil" classList={{ veiled: veiled() }}>
      <div aria-hidden={veiled() || undefined} inert={veiled() || undefined}>
        {props.children}
      </div>
      <Show when={veiled()}>
        <button type="button" class="veil-button" onClick={() => setShown(true)}>
          {t("preview.spoilerButton")}
        </button>
      </Show>
    </div>
  );
}

function Media(props: { item: DraftMedia; class: string }) {
  return (
    <Veil hidden={props.item.spoiler}>
      <Picture src={props.item.url} class={props.class} alt={props.item.description} title={props.item.description || undefined} />
    </Veil>
  );
}

function BlockView(props: { block: DraftBlock }): JSX.Element {
  return (
    <Switch>
      <Match when={props.block.kind === "buttons"}>
        <div class="zrow">
          <For each={props.block.buttons}>{(b) => <LinkButton button={b} />}</For>
        </div>
      </Match>
      <Match when={props.block.kind === "text" && props.block.text.trim()}>
        <div class="block-text">
          <Markdown text={props.block.text} />
        </div>
      </Match>
      <Match when={props.block.kind === "section" && props.block.paragraphs.some((p) => p.trim())}>
        <div class="section-row">
          <div class="block-text">
            <For each={props.block.paragraphs.filter((p) => p.trim())}>{(p) => <Markdown text={p} />}</For>
          </div>
          <Show when={props.block.accessory === "button"}>
            <LinkButton button={props.block.button} />
          </Show>
          <Show when={props.block.accessory === "picture" && props.block.picture.url.trim()}>
            <div class="thumb-box">
              <Media item={props.block.picture} class="media-image" />
            </div>
          </Show>
        </div>
      </Match>
      <Match when={props.block.kind === "gallery" && props.block.items.some((m) => m.url.trim())}>
        <div class="gallery" data-count={Math.min(props.block.items.filter((m) => m.url.trim()).length, 5)}>
          <For each={props.block.items.filter((m) => m.url.trim())}>{(m) => <Media item={m} class="media-image" />}</For>
        </div>
      </Match>
      <Match when={props.block.kind === "file" && props.block.picture.url.trim()}>
        <Veil hidden={props.block.picture.spoiler}>
          <BlockFile value={props.block.picture.url.trim()} />
        </Veil>
      </Match>
      <Match when={props.block.kind === "separator"}>
        <div
          class="zseparator"
          role={props.block.divider ? "separator" : "none"}
          classList={{ line: props.block.divider, large: props.block.large }}
        />
      </Match>
      <Match when={props.block.kind === "card" && props.block.children.length > 0}>
        <div
          class="zcard"
          classList={{ accent: /^#[0-9A-Fa-f]{6}$/.test(props.block.accent) }}
          style={/^#[0-9A-Fa-f]{6}$/.test(props.block.accent) ? { "--accent": props.block.accent } : undefined}
        >
          <Veil hidden={props.block.spoiler}>
            <div class="zcard-blocks">
              <For each={props.block.children}>{(b) => <BlockView block={b} />}</For>
            </div>
          </Veil>
        </div>
      </Match>
    </Switch>
  );
}

/** A file shown in place by a file block: one added here, or the sent message's own */
function BlockFile(props: { value: string }): JSX.Element {
  const added = () => {
    const name = attachmentName(props.value);
    return name === undefined ? undefined : files.find((f) => f.name === name);
  };
  return (
    <Show when={added() || storedFileId(props.value)}>
      <Show
        when={added()?.preview}
        fallback={
          <FileCard
        name={added()?.name ?? t("blocks.fileKept")}
        size={added()?.file.size}
        text={added()?.file.type.startsWith("text/") ?? false}
          />
        }
      >
        <img class="attachment-image" src={added()!.preview} alt={added()!.name} />
      </Show>
    </Show>
  );
}

function FileCard(props: { name: string; size?: number; text: boolean }): JSX.Element {
  return (
    <div class="file-card">
      <span class="file-card-tile">
        <Icon name={props.text ? "file-text" : "file"} />
      </span>
      <span class="file-card-info">
        <span class="file-card-name" dir="auto">
          {props.name}
        </span>
        <Show when={props.size !== undefined}>
          <span class="file-card-size">{fileSize(props.size!)}</span>
        </Show>
      </span>
      <span class="file-card-download">
        <Icon name="download" />
      </span>
    </div>
  );
}

// --- the message ---------------------------------------------------------------------

function fileSize(bytes: number): string {
  const n = (v: number) => new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(v);
  if (bytes > 1e6) return `${n(bytes / 1e6)} MB`;
  if (bytes > 1e3) return `${n(bytes / 1e3)} KB`;
  return `${bytes} B`;
}

/**
 * The chat preview. Without a message it shows the design being edited, with its
 * files and webhook; with one (a template) it shows only that message.
 */
export function Preview(props: { message?: DraftMessage; compact?: boolean } = {}) {
  const own = () => !props.message;
  const m = () => props.message ?? draft.message;
  const first = () => (own() ? targets.find((x) => x.status === "ok") : undefined);
  const name = () => m().username.trim() || first()?.info?.name || t("preview.webhook");
  const avatar = () => m().avatarUrl.trim() || first()?.info?.avatarUrl || "";
  const fallbackAvatar = () => defaultAvatar(first()?.info?.id ?? first()?.ref.id ?? "zrzur-hooks");
  const nameColour = () => (/^#[0-9A-Fa-f]{6}$/.test(m().nameColour) ? m().nameColour : undefined);
  const embeds = createMemo(() => (m().suppressEmbeds ? [] : m().embeds.filter((e) => !embedIsEmpty(e))));
  // as the app does: files an embed or a block shows are not listed again
  const loose = createMemo(() => {
    if (!own()) return [];
    const placed = filesInBlocks(m().blocks);
    return files.filter((f) => !isUsedInEmbed(f.name) && !placed.has(f.name));
  });
  const reactions = createMemo(() => [...new Set(m().reactions.map(reactionWire).filter(Boolean))]);
  const [now] = createSignal(new Date());
  const empty = () =>
    !m().content.trim() && m().embeds.every(embedIsEmpty) && m().blocks.length === 0 && (!own() || files.length === 0);

  return (
    <section class="chat" classList={{ "chat-compact": !!props.compact }} aria-label={t("preview.title")}>
      <header class="chat-head">
        <Icon name="hash" />
        <span class="chat-head-name">{t("preview.channelName")}</span>
        <Show when={m().silent}>
          <span class="chat-head-tag" title={t("preview.silent")}>
            <Icon name="bell-off" size={16} />
            {t("preview.silent")}
          </span>
        </Show>
      </header>
      <div class="chat-body">
        <Show when={m().threadLink.trim()}>
          <div class="thread-chip">
            <Icon name="thread" />
            <div>
              <div class="thread-chip-name">{t("preview.inThread")}</div>
              <div class="thread-chip-sub" dir="ltr">
                {parseChannelLinkSafe(m().threadLink)}
              </div>
            </div>
          </div>
        </Show>
        <Show when={!m().threadLink.trim() && m().threadName.trim()}>
          <div class="thread-chip">
            <Icon name="thread" />
            <div>
              <div class="thread-chip-name" dir="auto">
                {m().threadName.trim()}
              </div>
              <div class="thread-chip-sub">{t("preview.newThread")}</div>
            </div>
          </div>
        </Show>
        <Show
          when={!empty()}
          fallback={
            <div class="chat-empty">
              <ZrzurMark class="chat-empty-mark" />
              <p class="chat-empty-title">{t("preview.emptyTitle")}</p>
              <p class="chat-empty-text">{t("preview.empty")}</p>
            </div>
          }
        >
          <article class="msg" aria-label={t("preview.title")}>
            <For each={replyIds(m())}>
              {() => (
                <div class="msg-reply">
                  <span class="msg-reply-hook" />
                  <Icon name="undo" size={16} />
                  <span dir="auto">
                    {m().replyMention ? "@" : ""}
                    {t("preview.replyTo")}
                  </span>
                </div>
              )}
            </For>
            <div class="msg-row">
              <div class="msg-info">
                <Show when={avatar()} fallback={<img class="msg-avatar" src={fallbackAvatar()} alt="" />}>
                  <Picture src={avatar()} class="msg-avatar" />
                </Show>
              </div>
              <div class="msg-body">
                <div class="msg-head">
                  <span class="msg-name" dir="auto" style={nameColour() ? { color: nameColour() } : undefined}>
                    {name()}
                  </span>
                  <span class="msg-badge" title={t("preview.webhook")}>
                    <Icon name="webhook" size={16} label={t("preview.webhook")} />
                  </span>
                  <time class="msg-time" dateTime={now().toISOString()}>
                    {calendarTime(now())}
                  </time>
                </div>
                <div class="msg-content">
                  <Show when={m().content.trim()}>
                    <div class="msg-text">
                      <Markdown text={m().content} />
                    </div>
                  </Show>
                  <For each={loose()}>
                    {(f) => (
                      <Show
                        when={f.preview}
                        fallback={<FileCard name={f.name} size={f.file.size} text={f.file.type.startsWith("text/")} />}
                      >
                        <img class="attachment-image" src={f.preview} alt={f.name} />
                      </Show>
                    )}
                  </For>
                  <For each={embeds()}>{(e) => <EmbedCard embed={e} />}</For>
                  <Show when={m().blocks.length}>
                    <div class="zrows">
                      <For each={m().blocks}>{(b) => <BlockView block={b} />}</For>
                    </div>
                  </Show>
                  <Show when={reactions().length}>
                    <div class="reactions">
                      <For each={reactions()}>
                        {(r) => (
                          <span class="reaction">
                            <span class="reaction-emoji">
                              <Markdown text={/^[0-9A-Z]{26}$/.test(r) ? `:${r}:` : r} inline />
                            </span>
                            <span class="reaction-count">0</span>
                          </span>
                        )}
                      </For>
                      <Show when={m().restrictReactions}>
                        <span class="reaction-note" title={t("preview.onlyThese")}>
                          <Icon name="lock" size={16} />
                        </span>
                      </Show>
                    </div>
                  </Show>
                </div>
              </div>
            </div>
          </article>
        </Show>
      </div>
      <Show when={!props.compact}>
        <p class="chat-note">{t("preview.note")}</p>
      </Show>
    </section>
  );
}

function isUsedInEmbed(name: string): boolean {
  return draft.message.embeds.some(
    (e) => attachmentName(e.image) === name || attachmentName(e.thumbnail) === name,
  );
}

function parseChannelLinkSafe(text: string): string {
  const id = parseChannelLink(text);
  return id ? `…${id.slice(-8)}` : "";
}
