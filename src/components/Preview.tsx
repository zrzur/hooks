import { For, Show, createMemo, type JSX } from "solid-js";

import { locale, t } from "../i18n/index.ts";
import { attachmentName, isWebAddress } from "../links.ts";
import { embedIsEmpty, type DraftEmbed, type DraftField } from "../model.ts";
import { draft, files, showPictures, targets } from "../state.ts";
import { Icon, ZrzurMark } from "./Icons.tsx";
import { Markdown, SafeLink, directionOf } from "./Markdown.tsx";

/** A picture address as the preview may load it: a web address, or a file added here */
function pictureSource(value: string): string | undefined {
  const name = attachmentName(value);
  if (name !== undefined) return files.find((f) => f.name === name)?.preview;
  return isWebAddress(value) ? value : undefined;
}

/** A picture, or a quiet frame while pictures are held back */
function Picture(props: { src: string; class: string; alt?: string }): JSX.Element {
  const source = () => pictureSource(props.src);
  const local = () => attachmentName(props.src) !== undefined;
  return (
    <Show when={source()}>
      <Show
        when={showPictures() || local()}
        fallback={
          <span class={`${props.class} picture-held`} role="img" aria-label={t("preview.pictureHidden")}>
            <Icon name="image" />
          </span>
        }
      >
        <img
          class={props.class}
          src={source()}
          alt={props.alt ?? ""}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          draggable={false}
          onError={(e) => (e.currentTarget.style.visibility = "hidden")}
        />
      </Show>
    </Show>
  );
}

/** Up to three side-by-side fields share a row (as in the app's TextEmbed) */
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
    return Number.isNaN(d.getTime())
      ? undefined
      : new Intl.DateTimeFormat(locale(), { dateStyle: "medium", timeStyle: "short" }).format(d);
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
          <div class="embed-description">
            <Markdown text={e().description} />
          </div>
        </Show>
        <Show when={rows().length}>
          <div class="embed-fields">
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
          </div>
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
              {time()}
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

export function Preview() {
  const m = () => draft.message;
  const first = () => targets.find((x) => x.status === "ok")?.info;
  const name = () => m().username.trim() || first()?.name || t("preview.webhook");
  const avatar = () => m().avatarUrl.trim() || first()?.avatarUrl || "";
  const embeds = createMemo(() => m().embeds.filter((e) => !embedIsEmpty(e)));
  const now = () => new Intl.DateTimeFormat(locale(), { timeStyle: "short" }).format(new Date());
  const empty = () =>
    !m().content.trim() && embeds().length === 0 && m().rows.length === 0 && files.length === 0;

  return (
    <section class="preview" aria-label={t("preview.title")}>
      <Show when={m().threadName.trim()}>
        <div class="preview-thread">
          <Icon name="thread" />
          {t("preview.thread", { name: m().threadName.trim() })}
        </div>
      </Show>
      <Show
        when={!empty()}
        fallback={
          <div class="preview-empty">
            <ZrzurMark class="preview-empty-mark" />
            <p>{t("preview.empty")}</p>
          </div>
        }
      >
        <article class="message">
          <div class="message-avatar">
            <Show when={avatar()} fallback={<ZrzurMark class="message-avatar-mark" />}>
              <Picture src={avatar()} class="message-avatar-img" />
            </Show>
          </div>
          <div class="message-main">
            <div class="message-head">
              <span class="message-name" dir="auto">
                {name()}
              </span>
              <span class="message-tag" title={t("preview.webhook")}>
                <Icon name="webhook" />
              </span>
              <Show when={m().silent}>
                <span class="message-tag" title={t("preview.silent")}>
                  <Icon name="bell-off" />
                </span>
              </Show>
              <time class="message-time">{t("preview.today", { time: now() })}</time>
            </div>
            <Show when={m().content.trim()}>
              <div class="message-content">
                <Markdown text={m().content} />
              </div>
            </Show>
            <Show when={files.length}>
              <div class="message-files">
                <For each={files.filter((f) => !isUsedInEmbed(f.name))}>
                  {(f) => (
                    <Show
                      when={f.preview}
                      fallback={
                        <div class="file-chip">
                          <Icon name="file" />
                          <span dir="auto">{f.name}</span>
                        </div>
                      }
                    >
                      <img class="message-image" src={f.preview} alt={f.name} />
                    </Show>
                  )}
                </For>
              </div>
            </Show>
            <For each={embeds()}>{(e) => <EmbedCard embed={e} />}</For>
            <For each={m().rows}>
              {(row) => (
                <div class="button-row">
                  <For each={row.buttons}>
                    {(b) => (
                      <SafeLink href={isWebAddress(b.url) ? b.url : undefined} class="link-button">
                        <Show when={b.emoji.trim()}>
                          <span class="link-button-emoji">{b.emoji.trim()}</span>
                        </Show>
                        <span dir="auto">{b.label.trim()}</span>
                        <Icon name="external" />
                      </SafeLink>
                    )}
                  </For>
                </div>
              )}
            </For>
          </div>
        </article>
      </Show>
      <p class="preview-note">{t("preview.note")}</p>
    </section>
  );
}

function isUsedInEmbed(name: string): boolean {
  return draft.message.embeds.some(
    (e) => attachmentName(e.image) === name || attachmentName(e.thumbnail) === name,
  );
}
