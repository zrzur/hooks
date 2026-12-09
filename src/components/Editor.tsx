import { For, Index, Show, createSignal } from "solid-js";

import { ApiError, API_BASE, getMessage } from "../api.ts";
import { t, type Key } from "../i18n/index.ts";
import { parseMessageLink } from "../links.ts";
import { LIMITS, NOTIFY, emptyButton, emptyEmbed, emptyField, newDraft, newId, type DraftEmbed, type Notify } from "../model.ts";
import { PERMISSION_TEXT, missing, type PermissionName } from "../permissions.ts";
import { embedsKey, messageToDraft } from "../payload.ts";
import {
  MAX_TARGETS,
  addFile,
  addTarget,
  checkTarget,
  clearFiles,
  mayLeave,
  openDraft,
  editing,
  files,
  remember,
  removeFile,
  removeTarget,
  setEditing,
  setRemember,
  targets,
  updateMessage,
  draft,
  type AddError,
} from "../state.ts";
import { Blocks, ColourPicker, Reactions } from "./BlocksEditor.tsx";
import { IconButton, Section, TextField, Toggle, issueAt } from "./Fields.tsx";
import { Icon } from "./Icons.tsx";
import { toast } from "./Toasts.tsx";

export function errorText(error: unknown, context: { thread?: boolean } = {}): string {
  if (!(error instanceof ApiError)) return t("error.Network");
  // a post into a thread the server cannot find says only "NotFound"
  if (context.thread && error.kind === "NotFound") return t("error.NotFoundThread");
  const known: Record<string, Key> = {
    Network: "error.Network",
    Timeout: "error.Timeout",
    NotFound: "error.NotFound",
    InvalidCredentials: "error.InvalidCredentials",
    NotAuthenticated: "error.NotAuthenticated",
    MissingPermission: "error.MissingPermission",
    TooManyAttachments: "error.TooManyAttachments",
    FileTooLarge: "error.FileTooLarge",
    TooManyEmbeds: "error.TooManyEmbeds",
    FailedValidation: "error.FailedValidation",
    CannotEditMessage: "error.CannotEditMessage",
    MasqueradeNameTaken: "error.MasqueradeNameTaken",
    InvalidUsername: "error.InvalidUsername",
    OfficialAccount: "error.InvalidUsername",
    ForumThreadRequired: "error.ForumThreadRequired",
    UnknownChannel: "error.UnknownChannel",
    UnknownMessage: "error.UnknownMessage",
    BlockedLink: "error.BlockedLink",
    AutoModBlocked: "error.AutoModBlocked",
    FileTypeNotAllowed: "error.FileTypeNotAllowed",
    FileTooSmall: "error.FileTooSmall",
    TooManyReplies: "error.TooManyReplies",
    EmptyMessage: "error.EmptyMessage",
    PayloadTooLarge: "error.PayloadTooLarge",
    InvalidOperation: "error.InvalidOperation",
    InvalidProperty: "error.InvalidProperty",
    Http413: "error.PayloadTooLarge",
  };
  if (error.kind === "RateLimited" || error.status === 429) {
    // retryAfter is in milliseconds
    return t("error.RateLimited", { seconds: Math.max(1, Math.ceil((error.retryAfter ?? 5000) / 1000)) });
  }
  const key = known[error.kind];
  // the server names a missing permission; say it in the reader's language
  const permission =
    error.kind === "MissingPermission" && error.detail && Object.hasOwn(PERMISSION_TEXT, error.detail)
      ? PERMISSION_TEXT[error.detail as PermissionName]
      : undefined;
  if (key) return t(key, { detail: permission ? t(permission) : (error.detail ?? "") });
  return t("error.other", { kind: error.kind });
}

const apiHost = () => {
  try {
    return new URL(API_BASE).host;
  } catch {
    return API_BASE;
  }
};

const ADD_ERRORS: Record<AddError, Key> = {
  empty: "targets.err.empty",
  "not-a-link": "targets.err.notALink",
  "other-host": "targets.err.otherHost",
  "not-a-webhook": "targets.err.notAWebhook",
  duplicate: "targets.err.duplicate",
  max: "targets.max",
};

function Targets() {
  const [link, setLink] = createSignal("");
  const [error, setError] = createSignal<string>();
  const add = () => {
    const problem = addTarget(link());
    if (problem) {
      setError(t(ADD_ERRORS[problem], { host: apiHost(), max: MAX_TARGETS }));
      // a refused link is not kept on screen: it may be a secret pasted by mistake
      if (problem === "other-host") setLink("");
      return;
    }
    setError(undefined);
    setLink("");
  };
  return (
    <Section title={t("targets.title")} icon="webhook" id="targets">
      <p class="box-help">{t("targets.help")}</p>
      <form
        class="inline-form"
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
      >
        <label class="sr-only" for="webhook-link">
          {t("targets.title")}
        </label>
        <input
          id="webhook-link"
          type="text"
          class="secret-input"
          value={link()}
          placeholder={t("targets.placeholder")}
          autocomplete="off"
          spellcheck={false}
          dir="ltr"
          aria-invalid={error() ? "true" : undefined}
          aria-describedby={error() ? "webhook-link-error" : undefined}
          onInput={(e) => setLink(e.currentTarget.value)}
          onPaste={(e) => {
            const text = e.clipboardData?.getData("text");
            if (text) {
              e.preventDefault();
              setLink(text.trim());
              queueMicrotask(add);
            }
          }}
        />
        <button type="submit" class="btn primary">
          <Icon name="plus" />
          {t("targets.add")}
        </button>
      </form>
      <Show when={error()}>
        <p class="field-error" id="webhook-link-error" role="alert">
          <Icon name="alert" />
          {error()}
        </p>
      </Show>
      <Show when={targets.length}>
        <ul class="target-list">
          <For each={targets}>
            {(target) => (
              <li class="target" classList={{ bad: target.status === "error" }}>
                <span class="target-avatar">
                  <Show when={target.info?.avatarUrl} fallback={<Icon name="webhook" />}>
                    <img src={target.info!.avatarUrl} alt="" referrerPolicy="no-referrer" />
                  </Show>
                </span>
                <span class="target-text">
                  <span class="target-name" dir="auto">
                    {target.status === "checking"
                      ? t("targets.checking")
                      : target.info?.name || `…${target.ref.id.slice(-6)}`}
                  </span>
                  <span class="target-sub">
                    {target.status === "error"
                      ? errorText(new ApiError(target.error ?? "Network", 0))
                      : target.info?.channelId
                        ? t("targets.channel", { id: target.info.channelId })
                        : ""}
                  </span>
                  <Show when={lacking(target.info?.permissions).length}>
                    <span class="target-warn" role="note">
                      <Icon name="alert" size={16} />
                      <span>
                        {t(lacking(target.info?.permissions).some((n) => n.refused) ? "perm.refused" : "perm.silent", {
                          list: lacking(target.info?.permissions)
                            .map((n) => t(PERMISSION_TEXT[n.name]))
                            .join(t("perm.separator")),
                        })}
                      </span>
                    </span>
                  </Show>
                </span>
                <Show when={target.status === "error"}>
                  <IconButton icon="refresh" label={t("targets.checking")} onClick={() => void checkTarget(target.key)} />
                </Show>
                <IconButton icon="x" label={t("targets.remove")} onClick={() => removeTarget(target.key)} />
              </li>
            )}
          </For>
        </ul>
      </Show>
      <Toggle
        label={t("targets.remember")}
        help={t("targets.rememberHelp")}
        checked={remember()}
        onChange={setRemember}
      />
    </Section>
  );
}

function EditSent() {
  const [link, setLink] = createSignal("");
  const [busy, setBusy] = createSignal(false);
  const load = async () => {
    const id = parseMessageLink(link());
    if (!id) return toast(t("edit.badLink"), "error");
    const ok = targets.filter((x) => x.status !== "error");
    if (ok.length !== 1) return toast(t("edit.needOne"), "error");
    const target = ok[0]!;
    setBusy(true);
    try {
      const sent = await getMessage(target.ref, id);
      if (!mayLeave()) return;
      // a new open design, so a saved one is never overwritten; whoever holds
      // the token wrote it, so its pictures wait for a click too
      clearFiles();
      const message = messageToDraft(sent);
      openDraft({ ...newDraft(), message, picturesHeld: true });
      setEditing({ targetKey: target.key, messageId: id, embedsAsLoaded: embedsKey(message), hadText: !!message.content.trim() });
      toast(t("edit.loaded"), "ok");
      setLink("");
    } catch (error) {
      toast(errorText(error), "error");
    } finally {
      setBusy(false);
    }
  };
  return (
    <Section title={t("edit.title")} icon="edit">
      <Show
        when={!editing()}
        fallback={
          <div class="notice">
            <Icon name="edit" />
            <span>{t("edit.editing")}</span>
            <button type="button" class="btn ghost" onClick={() => setEditing(undefined)}>
              {t("edit.stop")}
            </button>
          </div>
        }
      >
        <p class="box-help">{t("edit.help")}</p>
        <form
          class="inline-form"
          onSubmit={(e) => {
            e.preventDefault();
            void load();
          }}
        >
          <label class="sr-only" for="message-link">
            {t("edit.placeholder")}
          </label>
          <input
            id="message-link"
            value={link()}
            placeholder={t("edit.placeholder")}
            dir="ltr"
            autocomplete="off"
            spellcheck={false}
            onInput={(e) => setLink(e.currentTarget.value)}
          />
          <button type="submit" class="btn" disabled={busy() || !link().trim()}>
            <Icon name="download" />
            {busy() ? t("edit.loading") : t("edit.load")}
          </button>
        </form>
      </Show>
    </Section>
  );
}

function Profile() {
  return (
    <Section title={t("profile.title")} icon="eye">
      <div class="grid-2">
        <TextField
          label={t("profile.username")}
          value={draft.message.username}
          placeholder={t("profile.usernamePlaceholder")}
          max={LIMITS.username}
          path="username"
          onInput={(v) => updateMessage((m) => (m.username = v))}
        />
        <TextField
          label={t("profile.avatar")}
          value={draft.message.avatarUrl}
          placeholder={t("profile.avatarPlaceholder")}
          type="url"
          dir="ltr"
          path="avatarUrl"
          onInput={(v) => updateMessage((m) => (m.avatarUrl = v))}
        />
      </div>
      <ColourPicker
        label={t("profile.nameColour")}
        value={draft.message.nameColour}
        path="nameColour"
        allowNone
        onChange={(c) => updateMessage((m) => (m.nameColour = c))}
      />
      <p class="field-help">{t("profile.nameColourHelp")}</p>
      <Show when={editing()}>
        <p class="field-help">{t("edit.editing")}</p>
      </Show>
    </Section>
  );
}

function Content() {
  return (
    <Section title={t("content.title")} icon="thread">
      <TextField
        label={t("content.title")}
        hideLabel
        multiline
        tools
        rows={6}
        value={draft.message.content}
        placeholder={t("content.placeholder")}
        max={LIMITS.content}
        path="content"
        onInput={(v) => updateMessage((m) => (m.content = v))}
      />
    </Section>
  );
}

function localTime(iso: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function EmbedEditor(props: { index: number; embed: DraftEmbed; count: number }) {
  const [open, setOpen] = createSignal(true);
  const at = () => `embeds.${props.index}`;
  const set = (change: (e: DraftEmbed) => void) => updateMessage((m) => change(m.embeds[props.index]!));
  const move = (by: number) =>
    updateMessage((m) => {
      const [item] = m.embeds.splice(props.index, 1);
      m.embeds.splice(props.index + by, 0, item!);
    });
  return (
    <div class="sub-box" style={{ "border-inline-start-color": props.embed.colour || "transparent" }}>
      <div class="sub-head">
        <button type="button" class="sub-toggle" aria-expanded={open()} onClick={() => setOpen(!open())}>
          <Icon name="chevron" class={open() ? "" : "turned"} />
          <span dir="auto">{props.embed.title.trim() || t("embeds.item", { n: props.index + 1 })}</span>
        </button>
        <Show when={issueAt(at())}>
          <span class="badge-error" title={issueAt(at())}>
            <Icon name="alert" />
          </span>
        </Show>
        <IconButton icon="up" label={t("embeds.moveUp")} disabled={props.index === 0} onClick={() => move(-1)} />
        <IconButton
          icon="down"
          label={t("embeds.moveDown")}
          disabled={props.index === props.count - 1}
          onClick={() => move(1)}
        />
        <IconButton
          icon="copy"
          label={t("embeds.duplicate")}
          disabled={props.count >= LIMITS.embeds}
          onClick={() =>
            updateMessage((m) => {
              const copy = structuredClone({ ...m.embeds[props.index]! });
              copy.id = newId();
              copy.fields = copy.fields.map((f) => ({ ...f, id: newId() }));
              m.embeds.splice(props.index + 1, 0, copy);
            })
          }
        />
        <IconButton
          icon="trash"
          danger
          label={t("embeds.remove")}
          onClick={() => updateMessage((m) => void m.embeds.splice(props.index, 1))}
        />
      </div>
      <Show when={open()}>
        <div class="sub-body">
          <Show when={issueAt(at())}>
            <p class="field-error" role="alert">
              <Icon name="alert" />
              {issueAt(at())}
            </p>
          </Show>
          <ColourPicker
            label={t("embeds.colour")}
            value={props.embed.colour}
            path={`${at()}.colour`}
            allowNone
            onChange={(c) => set((x) => (x.colour = c))}
          />

          <fieldset class="group">
            <legend>{t("embeds.author")}</legend>
            <div class="grid-3">
              <TextField
                label={t("embeds.authorName")}
                value={props.embed.authorName}
                max={LIMITS.authorName}
                path={`${at()}.authorName`}
                onInput={(v) => set((x) => (x.authorName = v))}
              />
              <TextField
                label={t("embeds.authorUrl")}
                value={props.embed.authorUrl}
                type="url"
                dir="ltr"
                path={`${at()}.authorUrl`}
                onInput={(v) => set((x) => (x.authorUrl = v))}
              />
              <TextField
                label={t("embeds.authorIcon")}
                value={props.embed.authorIcon}
                type="url"
                dir="ltr"
                path={`${at()}.authorIcon`}
                onInput={(v) => set((x) => (x.authorIcon = v))}
              />
            </div>
          </fieldset>

          <div class="grid-2">
            <TextField
              label={t("embeds.titleField")}
              value={props.embed.title}
              max={LIMITS.title}
              path={`${at()}.title`}
              onInput={(v) => set((x) => (x.title = v))}
            />
            <TextField
              label={t("embeds.url")}
              value={props.embed.url}
              type="url"
              dir="ltr"
              path={`${at()}.url`}
              onInput={(v) => set((x) => (x.url = v))}
            />
          </div>
          <TextField
            label={t("embeds.description")}
            multiline
            tools
            rows={5}
            value={props.embed.description}
            max={LIMITS.description}
            path={`${at()}.description`}
            onInput={(v) => set((x) => (x.description = v))}
          />

          <fieldset class="group">
            <legend>{t("embeds.fields")}</legend>
            <Show when={issueAt(`${at()}.fields`)}>
              <p class="field-error" role="alert">
                {issueAt(`${at()}.fields`)}
              </p>
            </Show>
            <Index each={props.embed.fields}>
              {(field, j) => (
                <div class="field-item">
                  <div class="grid-field">
                    <TextField
                      label={t("embeds.fieldName")}
                      value={field().name}
                      max={LIMITS.fieldName}
                      path={`${at()}.fields.${j}.name`}
                      onInput={(v) => set((x) => (x.fields[j]!.name = v))}
                    />
                    <TextField
                      label={t("embeds.fieldValue")}
                      multiline
                      rows={2}
                      value={field().value}
                      max={LIMITS.fieldValue}
                      path={`${at()}.fields.${j}.value`}
                      onInput={(v) => set((x) => (x.fields[j]!.value = v))}
                    />
                  </div>
                  <Show when={issueAt(`${at()}.fields.${j}`)}>
                    <p class="field-error" role="alert">
                      {issueAt(`${at()}.fields.${j}`)}
                    </p>
                  </Show>
                  <div class="field-item-actions">
                    <Toggle
                      label={t("embeds.inline")}
                      checked={field().inline}
                      onChange={(on) => set((x) => (x.fields[j]!.inline = on))}
                    />
                    <IconButton
                      icon="up"
                      label={t("embeds.moveUp")}
                      disabled={j === 0}
                      onClick={() =>
                        set((x) => {
                          const [f] = x.fields.splice(j, 1);
                          x.fields.splice(j - 1, 0, f!);
                        })
                      }
                    />
                    <IconButton
                      icon="trash"
                      danger
                      label={t("embeds.removeField")}
                      onClick={() => set((x) => void x.fields.splice(j, 1))}
                    />
                  </div>
                </div>
              )}
            </Index>
            <button
              type="button"
              class="btn ghost"
              disabled={props.embed.fields.length >= LIMITS.fields}
              onClick={() => set((x) => void x.fields.push(emptyField()))}
            >
              <Icon name="plus" />
              {t("embeds.addField")}
            </button>
          </fieldset>

          <fieldset class="group">
            <legend>{t("embeds.images")}</legend>
            <div class="grid-2">
              <TextField
                label={t("embeds.image")}
                value={props.embed.image}
                type="url"
                dir="ltr"
                path={`${at()}.image`}
                onInput={(v) => set((x) => (x.image = v))}
              />
              <TextField
                label={t("embeds.thumbnail")}
                value={props.embed.thumbnail}
                type="url"
                dir="ltr"
                path={`${at()}.thumbnail`}
                onInput={(v) => set((x) => (x.thumbnail = v))}
              />
            </div>
            <p class="field-help">{t("embeds.pictureHelp")}</p>
          </fieldset>

          <fieldset class="group">
            <legend>{t("embeds.footer")}</legend>
            <div class="grid-2">
              <TextField
                label={t("embeds.footerText")}
                value={props.embed.footerText}
                max={LIMITS.footerText}
                path={`${at()}.footerText`}
                onInput={(v) => set((x) => (x.footerText = v))}
              />
              <TextField
                label={t("embeds.footerIcon")}
                value={props.embed.footerIcon}
                type="url"
                dir="ltr"
                path={`${at()}.footerIcon`}
                onInput={(v) => set((x) => (x.footerIcon = v))}
              />
            </div>
            <div class="time-row">
              <label for={`time-${props.embed.id}`}>{t("embeds.timestamp")}</label>
              <input
                id={`time-${props.embed.id}`}
                type="datetime-local"
                value={localTime(props.embed.timestamp)}
                onInput={(e) => {
                  const value = e.currentTarget.value;
                  const d = value ? new Date(value) : undefined;
                  set((x) => (x.timestamp = d && !Number.isNaN(d.getTime()) ? d.toISOString() : ""));
                }}
              />
              <button type="button" class="btn ghost small" onClick={() => set((x) => (x.timestamp = new Date().toISOString()))}>
                {t("embeds.now")}
              </button>
              <button type="button" class="btn ghost small" onClick={() => set((x) => (x.timestamp = ""))}>
                {t("embeds.clear")}
              </button>
            </div>
          </fieldset>
        </div>
      </Show>
    </div>
  );
}

function Embeds() {
  const count = () => draft.message.embeds.length;
  return (
    <Section
      title={t("embeds.title")}
      icon="image"
      aside={<span class="box-count">{`${count()} / ${LIMITS.embeds}`}</span>}
    >
      <Show when={issueAt("embeds")}>
        <p class="field-error" role="alert">
          <Icon name="alert" />
          {issueAt("embeds")}
        </p>
      </Show>
      <Index each={draft.message.embeds}>
        {(embed, i) => <EmbedEditor index={i} embed={embed()} count={count()} />}
      </Index>
      <button
        type="button"
        class="btn"
        disabled={count() >= LIMITS.embeds}
        onClick={() => updateMessage((m) => void m.embeds.push(emptyEmbed()))}
      >
        <Icon name="plus" />
        {t("embeds.add")}
      </button>
    </Section>
  );
}

function Files() {
  let input: HTMLInputElement | undefined;
  const mb = LIMITS.fileBytes / 1_000_000;
  const take = (list: FileList | null) => {
    for (const file of Array.from(list ?? [])) {
      if (files.length >= LIMITS.files) {
        toast(t("files.tooMany", { max: LIMITS.files }), "error");
        break;
      }
      if (file.size > LIMITS.fileBytes) {
        toast(t("files.tooBig", { name: file.name, size: mb }), "error");
        continue;
      }
      if (files.some((f) => f.name === file.name)) {
        toast(t("files.sameName", { name: file.name }), "error");
        continue;
      }
      addFile(file);
    }
    if (input) input.value = "";
  };
  const useIn = (name: string, where: "image" | "thumbnail") =>
    updateMessage((m) => {
      if (!m.embeds.length) m.embeds.push(emptyEmbed());
      m.embeds[m.embeds.length - 1]![where] = `attachment://${name}`;
    });
  return (
    <Section
      title={t("files.title")}
      icon="file"
      aside={<span class="box-count">{`${files.length} / ${LIMITS.files}`}</span>}
    >
      <p class="box-help">{t("files.help", { max: LIMITS.files, size: mb })}</p>
      <Show when={editing()}>
        <p class="field-help">{t("edit.editing")}</p>
      </Show>
      <Show when={files.length}>
        <ul class="file-list">
          <For each={files}>
            {(f) => (
              <li class="file-item">
                <Show when={f.preview} fallback={<Icon name="file" />}>
                  <img src={f.preview} alt="" />
                </Show>
                <span class="file-name" dir="auto">
                  {f.name}
                </span>
                <Show when={f.preview}>
                  <button type="button" class="btn ghost small" onClick={() => useIn(f.name, "image")}>
                    {t("files.useAsImage")}
                  </button>
                  <button type="button" class="btn ghost small" onClick={() => useIn(f.name, "thumbnail")}>
                    {t("files.useAsThumbnail")}
                  </button>
                </Show>
                <IconButton icon="x" label={t("files.remove")} onClick={() => removeFile(f.key)} />
              </li>
            )}
          </For>
        </ul>
      </Show>
      <input
        ref={input}
        type="file"
        multiple
        class="sr-only"
        id="file-input"
        disabled={!!editing()}
        onChange={(e) => take(e.currentTarget.files)}
      />
      <label for="file-input" class="btn" classList={{ disabled: !!editing() }}>
        <Icon name="upload" />
        {t("files.add")}
      </label>
    </Section>
  );
}

/** What a webhook lacks for the open design */
const lacking = (bits: bigint | undefined) => missing(bits, draft.message, files.length, !!editing());

const NOTIFY_TEXT: Record<Notify, Key> = {
  none: "notify.none",
  users: "notify.users",
  roles: "notify.roles",
  everyone: "notify.everyone",
};

function Options() {
  return (
    <Section title={t("options.title")} icon="lock">
      <Toggle label={t("options.silent")} checked={draft.message.silent} onChange={(on) => updateMessage((m) => (m.silent = on))} />
      <Toggle
        label={t("options.suppressEmbeds")}
        checked={draft.message.suppressEmbeds}
        onChange={(on) => updateMessage((m) => (m.suppressEmbeds = on))}
      />
      <div class="field">
        <span class="field-top">
          <span id="notify-label">{t("notify.title")}</span>
        </span>
        <div class="segmented wrap" role="radiogroup" aria-labelledby="notify-label">
          <For each={NOTIFY}>
            {(n) => (
              <button
                type="button"
                role="radio"
                aria-checked={draft.message.notify === n}
                onClick={() => updateMessage((m) => (m.notify = n))}
              >
                {t(NOTIFY_TEXT[n])}
              </button>
            )}
          </For>
        </div>
        <p class="field-help">{t("notify.help")}</p>
      </div>
      <TextField
        label={t("thread.link")}
        help={t("thread.linkHelp")}
        value={draft.message.threadLink}
        type="url"
        dir="ltr"
        placeholder="https://zrzur.com/server/…/channel/…"
        path="threadLink"
        onInput={(v) => updateMessage((m) => (m.threadLink = v))}
      />
      <Show when={!draft.message.threadLink.trim()}>
        <TextField
          label={t("options.threadName")}
          help={t("options.threadNameHelp")}
          value={draft.message.threadName}
          max={LIMITS.threadName}
          path="threadName"
          onInput={(v) => updateMessage((m) => (m.threadName = v))}
        />
        <Show when={draft.message.threadName.trim() || draft.message.forumTags.trim()}>
          <TextField
            label={t("thread.tags")}
            help={t("thread.tagsHelp", { max: LIMITS.forumTags })}
            value={draft.message.forumTags}
            dir="ltr"
            path="forumTags"
            onInput={(v) => updateMessage((m) => (m.forumTags = v))}
          />
        </Show>
      </Show>
      <TextField
        label={t("reply.link")}
        help={t("reply.help")}
        value={draft.message.replyTo}
        multiline
        autosize
        rows={1}
        dir="ltr"
        placeholder="https://zrzur.com/server/…/channel/…/…"
        path="replyTo"
        onInput={(v) => updateMessage((m) => (m.replyTo = v))}
      />
      <Show when={draft.message.replyTo.trim()}>
        <Toggle label={t("reply.mention")} checked={draft.message.replyMention} onChange={(on) => updateMessage((m) => (m.replyMention = on))} />
      </Show>
    </Section>
  );
}

export function Editor() {
  return (
    <div class="editor">
      <Targets />
      <EditSent />
      <Profile />
      <Content />
      <Embeds />
      <Blocks />
      <Reactions />
      <Files />
      <Options />
    </div>
  );
}
