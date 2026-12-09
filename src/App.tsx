import { For, Show, createEffect, createSignal, onCleanup, onMount, createMemo } from "solid-js";
import { unwrap } from "solid-js/store";

import { deleteMessage, editMessage, sendMessage, uploadFile } from "./api.ts";
import { defaultAvatar } from "./avatars.ts";
import { blocksUseNewFiles } from "./blocks.ts";
import { designFromHash, shareLink } from "./share.ts";
import { TEMPLATES, hasExampleLinks, type Template, TEMPLATE_CATEGORIES, type TemplateCategory } from "./templates.ts";
import { Editor, errorText } from "./components/Editor.tsx";
import { LanguageMenu } from "./components/LanguageMenu.tsx";
import { issueText, issues } from "./components/Fields.tsx";
import { Icon, ZrzurMark } from "./components/Icons.tsx";
import { Preview } from "./components/Preview.tsx";
import { Toasts, toast } from "./components/Toasts.tsx";
import { exportFile, importFile, MAX_FILE_BYTES } from "./files.ts";
import { LANGUAGES, dir, lang, locale, setLang, t, type Lang } from "./i18n/index.ts";
import { LIMITS, newDraft, type Draft } from "./model.ts";
import { editBody, sendBody, threadOf } from "./payload.ts";
import {
  clearFiles,
  deleteDraft,
  draft,
  drafts,
  duplicateDraft,
  editing,
  files,
  isDirty,
  openDraft,
  restoreTargets,
  saveCurrent,
  setDraft,
  setEditing,
  releasePictures,
  mayLeave,
  showPictures,
  targets,
} from "./state.ts";

const SOURCE_URL = "https://github.com/zrzur/hooks";

function Header(props: { onDrafts: () => void; onTemplates: () => void }) {
  return (
    <header class="topbar">
      <a class="brand" href="https://zrzur.com" rel="noopener noreferrer">
        <ZrzurMark class="brand-mark" />
        <span class="brand-name">{t("app.name")}</span>
        <span class="brand-divider" aria-hidden="true" />
        <span class="brand-tag">{t("app.tagline")}</span>
      </a>
      <nav class="topbar-actions" aria-label={t("app.name")}>
        <button type="button" class="top-button" onClick={() => props.onTemplates()}>
          <Icon name="templates" size={18} />
          <span class="hide-narrow">{t("templates.title")}</span>
        </button>
        <button type="button" class="top-button" onClick={() => props.onDrafts()}>
          <Icon name="folder" size={18} />
          <span class="hide-narrow">{t("drafts.title")}</span>
        </button>
        <span class="topbar-divider" aria-hidden="true" />
        <LanguageMenu />
      </nav>
    </header>
  );
}

/** Ready-made designs, in the open language */
function TemplatesDialog(props: { open: boolean; onClose: () => void }) {
  let dialog: HTMLDialogElement | undefined;
  let previewBox: HTMLDivElement | undefined;
  const [category, setCategory] = createSignal<TemplateCategory | "all">("all");
  const [chosen, setChosen] = createSignal(TEMPLATES[0]!.id);
  const shown = createMemo(() => TEMPLATES.filter((x) => category() === "all" || x.category === category()));
  const current = createMemo(() => TEMPLATES.find((x) => x.id === chosen()) ?? TEMPLATES[0]!);
  // built again when the language changes, so times and words stay current
  const sample = createMemo(() => current().build(lang()));
  const pick = (template: Template) => {
    setChosen(template.id);
    previewBox?.scrollTo({ top: 0 });
    // on a phone the preview sits under the list
    if (matchMedia("(max-width: 760px)").matches) previewBox?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  createEffect(() => {
    if (!dialog) return;
    if (props.open && !dialog.open) dialog.showModal();
    if (!props.open && dialog.open) dialog.close();
  });
  const use = (template: Template) => {
    if (!mayLeave()) return;
    setEditing(undefined);
    clearFiles();
    // a new, unsaved design: saving it is the person's choice
    openDraft({ ...newDraft(template.name[lang()]), message: template.build(lang()) }, false);
    toast(t("templates.opened", { name: template.name[lang()] }), "ok");
    props.onClose();
  };
  return (
    <dialog
      ref={dialog}
      class="dialog dialog-wide"
      aria-labelledby="templates-title"
      onClose={() => props.onClose()}
      onClick={(e) => e.target === dialog && props.onClose()}
    >
      <div class="dialog-head">
        <h2 id="templates-title">{t("templates.title")}</h2>
        <button type="button" class="icon-button" aria-label={t("common.close")} onClick={() => props.onClose()}>
          <Icon name="x" />
        </button>
      </div>
      <div class="dialog-body template-gallery">
        <div class="template-side">
          <p class="box-help">{t("templates.help")}</p>
          <div class="template-tabs" role="group" aria-label={t("templates.categories")}>
            <For each={["all", ...TEMPLATE_CATEGORIES] as const}>
              {(c) => (
                <button
                  type="button"
                  class="template-tab"
                  aria-pressed={category() === c}
                  onClick={() => setCategory(c)}
                >
                  {t(`templates.category.${c}`)}
                  <span class="template-tab-count">
                    {c === "all" ? TEMPLATES.length : TEMPLATES.filter((x) => x.category === c).length}
                  </span>
                </button>
              )}
            </For>
          </div>
          <ul class="template-list">
            <For each={shown()}>
              {(template) => (
                <li>
                  <button
                    type="button"
                    class="template-card"
                    aria-pressed={template.id === chosen()}
                    onClick={() => pick(template)}
                    onDblClick={() => use(template)}
                  >
                    <span class="template-icon">
                      <Icon name={template.icon} />
                    </span>
                    <span class="template-text">
                      <span class="template-name">{template.name[lang()]}</span>
                      <span class="template-about">{template.about[lang()]}</span>
                    </span>
                  </button>
                </li>
              )}
            </For>
          </ul>
        </div>
        <div class="template-show" ref={previewBox}>
          <div class="template-show-head">
            <div class="template-show-title">
              <span class="template-name">{current().name[lang()]}</span>
              <span class="template-about">{current().about[lang()]}</span>
            </div>
            <button type="button" class="btn primary" onClick={() => use(current())}>
              <Icon name="check" size={16} />
              {t("templates.use")}
            </button>
          </div>
          <Preview message={sample()} compact />
        </div>
      </div>
    </dialog>
  );
}

function DraftsDialog(props: { open: boolean; onClose: () => void }) {
  let dialog: HTMLDialogElement | undefined;
  let fileInput: HTMLInputElement | undefined;
  createEffect(() => {
    if (!dialog) return;
    if (props.open && !dialog.open) dialog.showModal();
    if (!props.open && dialog.open) dialog.close();
  });
  const time = (ms: number) =>
    new Intl.DateTimeFormat(locale(), { dateStyle: "medium", timeStyle: "short" }).format(new Date(ms));

  const save = () => {
    const ok = saveCurrent();
    toast(ok ? t("drafts.saved") : t("drafts.notSaved"), ok ? "ok" : "error");
  };
  const exportNow = () => {
    const blob = new Blob([exportFile(unwrap(draft))], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    const base = (draft.name.trim() || "zrzur-message").replace(/[\\/:*?"<>|\u0000-\u001F]+/g, "-").slice(0, 60);
    a.download = `${base}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const shareNow = async () => {
    if (issues().some((i) => i.key === "secret-link")) return toast(t("issue.secretLink"), "error");
    const link = await shareLink(unwrap(draft), `${location.origin}${location.pathname}`);
    if (!link) return toast(t("share.tooLong"), "error");
    try {
      await navigator.clipboard.writeText(link);
      toast(t("share.copied"), "ok");
    } catch {
      // no clipboard (a plain http page, or refused): show it to copy by hand
      prompt(t("share.copyHere"), link);
    }
  };
  const importNow = async (file: File | undefined) => {
    if (fileInput) fileInput.value = "";
    if (!file) return;
    if (file.size > MAX_FILE_BYTES) return toast(t("import.tooBig"), "error");
    if (!mayLeave()) return;
    const result = importFile(await file.text(), file.name);
    if (!result.ok) {
      const key = result.error === "too-big" ? "import.tooBig" : result.error === "not-json" ? "import.notJson" : "import.notDesign";
      return toast(t(key), "error");
    }
    setEditing(undefined);
    clearFiles();
    openDraft(result.draft, false);
    toast(t("import.done", { name: result.draft.name || t("drafts.untitled") }), "ok");
    props.onClose();
  };
  const open = (d: Draft) => {
    if (d.id === draft.id || !mayLeave()) return;
    setEditing(undefined);
    clearFiles();
    openDraft(d);
    props.onClose();
  };

  return (
    <dialog
      ref={dialog}
      class="dialog"
      aria-labelledby="drafts-title"
      onClose={() => props.onClose()}
      onClick={(e) => e.target === dialog && props.onClose()}
    >
      <div class="dialog-head">
        <h2 id="drafts-title">{t("drafts.title")}</h2>
        <button type="button" class="icon-button" aria-label={t("common.close")} onClick={() => props.onClose()}>
          <Icon name="x" />
        </button>
      </div>
      <div class="dialog-body">
        <label class="field">
          <span class="field-top">
            <span>{t("drafts.name")}</span>
          </span>
          <input
            value={draft.name}
            maxLength={LIMITS.draftName}
            placeholder={t("drafts.untitled")}
            dir="auto"
            onInput={(e) => setDraft("name", e.currentTarget.value)}
          />
        </label>
        <div class="dialog-actions">
          <button type="button" class="btn primary" onClick={save}>
            <Icon name="save" />
            {t("drafts.save")}
          </button>
          <button
            type="button"
            class="btn"
            onClick={() => {
              if (!mayLeave()) return;
              setEditing(undefined);
              clearFiles();
              openDraft(newDraft());
              props.onClose();
            }}
          >
            <Icon name="plus" />
            {t("drafts.new")}
          </button>
          <button type="button" class="btn" onClick={() => duplicateDraft()}>
            <Icon name="copy" />
            {t("drafts.duplicate")}
          </button>
          <button type="button" class="btn" onClick={exportNow}>
            <Icon name="download" />
            {t("drafts.export")}
          </button>
          <button type="button" class="btn" onClick={() => void shareNow()}>
            <Icon name="link" />
            {t("share.copy")}
          </button>
          <input
            ref={fileInput}
            id="import-input"
            type="file"
            accept="application/json,.json"
            class="sr-only"
            onChange={(e) => void importNow(e.currentTarget.files?.[0])}
          />
          <label for="import-input" class="btn">
            <Icon name="upload" />
            {t("drafts.import")}
          </label>
        </div>
        <Show when={drafts().length} fallback={<p class="box-help">{t("drafts.empty")}</p>}>
          <ul class="draft-list">
            <For each={drafts()}>
              {(d) => (
                <li class="draft-item" classList={{ current: d.id === draft.id }}>
                  <button type="button" class="draft-open" onClick={() => open(d)}>
                    <span class="draft-name" dir="auto">
                      {d.name || t("drafts.untitled")}
                    </span>
                    <span class="draft-time">{t("drafts.edited", { time: time(d.updatedAt) })}</span>
                  </button>
                  <button
                    type="button"
                    class="icon-button danger"
                    aria-label={`${t("drafts.delete")}: ${d.name || t("drafts.untitled")}`}
                    onClick={() => {
                      if (confirm(t("drafts.deleteSure", { name: d.name || t("drafts.untitled") }))) deleteDraft(d.id);
                    }}
                  >
                    <Icon name="trash" />
                  </button>
                </li>
              )}
            </For>
          </ul>
        </Show>
      </div>
    </dialog>
  );
}

function SendBar() {
  const [busy, setBusy] = createSignal(false);
  const ready = () => targets.filter((x) => x.status !== "error");
  const label = () => {
    if (busy()) return t("send.sending");
    if (editing()) return t("send.save");
    return ready().length > 1 ? t("send.sendTo", { n: ready().length }) : t("send.send");
  };
  const status = () => {
    const n = issues().length;
    if (n === 0) return t("send.ready");
    // the one problem that has no field of its own to point at
    const secret = issues().find((i) => i.key === "secret-link");
    if (secret) return issueText(secret);
    return n === 1 ? t("send.oneIssue") : t("send.issues", { n });
  };
  const nameOf = (key: string) => {
    const target = targets.find((x) => x.key === key);
    return target?.info?.name || t("preview.webhook");
  };

  const send = async () => {
    if (busy()) return;
    if (issues().length) {
      toast(issueText(issues()[0]!), "error");
      return;
    }
    if (!ready().length) {
      toast(t("send.noTarget"), "error");
      document.getElementById("webhook-link")?.focus();
      return;
    }
    setBusy(true);
    try {
      const edit = editing();
      if (edit) {
        const target = targets.find((x) => x.key === edit.targetKey);
        if (!target) {
          setEditing(undefined);
          return;
        }
        try {
          await editMessage(target.ref, edit.messageId, editBody(unwrap(draft.message), edit.embedsAsLoaded));
          toast(t("send.sentEdit"), "ok");
        } catch (error) {
          toast(t("send.failed", { name: nameOf(target.key), reason: errorText(error) }), "error");
        }
        return;
      }
      const message = unwrap(draft.message);
      const names = files.map((f) => f.name);
      const list = files.map((f) => ({ name: f.name, file: f.file }));
      const thread = threadOf(message);
      // blocks refer to files by id, so those go to the file server first,
      // for each webhook on its own (a file belongs to who uploaded it)
      const uploadFirst = list.length > 0 && blocksUseNewFiles(message.blocks);
      // one webhook after the other: a slow or refused one does not hold the rest
      for (const target of ready()) {
        try {
          if (uploadFirst) {
            const uploaded = new Map<string, string>();
            for (const f of list) uploaded.set(f.name, await uploadFile(target.ref, f));
            await sendMessage(target.ref, sendBody(message, [], uploaded), [], thread);
          } else {
            await sendMessage(target.ref, sendBody(message, names), list, thread);
          }
          toast(t("send.sent", { name: nameOf(target.key) }), "ok");
        } catch (error) {
          toast(t("send.failed", { name: nameOf(target.key), reason: errorText(error, { thread: !!thread }) }), "error");
        }
      }
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    const edit = editing();
    if (!edit || busy() || !confirm(t("send.deleteSure"))) return;
    const target = targets.find((x) => x.key === edit.targetKey);
    if (!target) return;
    setBusy(true);
    try {
      await deleteMessage(target.ref, edit.messageId);
      setEditing(undefined);
      toast(t("send.deleted"), "ok");
    } catch (error) {
      toast(errorText(error), "error");
    } finally {
      setBusy(false);
    }
  };

  /** Bring the first field with a problem into view */
  const showFirstIssue = () => {
    const field = document.querySelector<HTMLElement>('.pane-editor [aria-invalid="true"], .pane-editor .field-error');
    if (!field) return toast(issueText(issues()[0]!), "error");
    field.scrollIntoView({ block: "center", behavior: "smooth" });
    if (field.matches("input, textarea")) field.focus({ preventScroll: true });
  };
  /** Nothing written yet: not a mistake, just a start */
  const onlyEmpty = () => issues().length > 0 && issues().every((i) => i.key === "nothing");
  const shown = () => ready().filter((x) => x.status === "ok").slice(0, 3);
  const pingsEveryone = () =>
    draft.message.notify === "everyone" && /@(everyone|online)/.test(draft.message.content) && !editing();

  return (
    <div class="sendbar" classList={{ bad: issues().length > 0 && !onlyEmpty() }} role="region" aria-label={t("send.send")}>
      <div class="sendbar-text">
        <Show
          when={!onlyEmpty()}
          fallback={
            <span class="sendbar-status muted">
              <Icon name="note" size={18} />
              <span>{t("send.empty")}</span>
            </span>
          }
        >
        <Show
          when={issues().length === 0}
          fallback={
            <button type="button" class="sendbar-issues" onClick={showFirstIssue}>
              <Icon name="alert" size={18} />
              <span>{status()}</span>
            </button>
          }
        >
          <Show
            when={ready().length}
            fallback={
              <span class="sendbar-status muted">
                <Icon name="webhook" size={18} />
                <span>{t("send.noTarget")}</span>
              </span>
            }
          >
            <span class="sendbar-avatars" aria-hidden="true">
              <For each={shown()}>
                {(x) => (
                  <span class="sendbar-avatar">
                    <img src={x.info?.avatarUrl || defaultAvatar(x.ref.id)} alt="" referrerPolicy="no-referrer" />
                  </span>
                )}
              </For>
            </span>
            <span class="sendbar-status">
              <span>{editing() ? t("send.editingShort") : status()}</span>
            </span>
          </Show>
        </Show>
        </Show>
        <span class="sendbar-chips">
          <Show when={pingsEveryone()}>
            <span class="chip warn">
              <Icon name="bell" size={14} />
              {t("send.pingsEveryone")}
            </span>
          </Show>
          <Show when={hasExampleLinks(draft.message)}>
            <span class="chip warn">
              <Icon name="link" size={14} />
              {t("templates.exampleLinks")}
            </span>
          </Show>
          <Show when={isDirty()}>
            <span class="chip">{t("drafts.unsaved")}</span>
          </Show>
        </span>
      </div>
      <div class="sendbar-actions">
        <Show when={editing()}>
          <button type="button" class="btn text" disabled={busy()} onClick={() => setEditing(undefined)}>
            {t("edit.stop")}
          </button>
          <button type="button" class="btn danger" disabled={busy()} onClick={() => void remove()}>
            <Icon name="trash" />
            <span class="hide-narrow">{t("send.delete")}</span>
          </button>
        </Show>
        <button
          type="button"
          class="btn primary send-button"
          disabled={busy()}
          aria-busy={busy()}
          onClick={() => void send()}
        >
          <Show when={busy()} fallback={<Icon name={editing() ? "save" : "send"} />}>
            <span class="spinner" aria-hidden="true" />
          </Show>
          {label()}
        </button>
      </div>
    </div>
  );
}

export function App() {
  const [draftsOpen, setDraftsOpen] = createSignal(false);
  const [templatesOpen, setTemplatesOpen] = createSignal(false);
  const [tab, setTab] = createSignal<"editor" | "preview">("editor");

  createEffect(() => {
    document.documentElement.lang = lang();
    document.documentElement.dir = dir();
    document.title = `${t("app.name")} · Zrzur`;
  });

  onMount(() => {
    restoreTargets();
    // a shared design in the address (#d=…): open it like an imported file
    void designFromHash(location.hash).then((result) => {
      if (!result) return;
      history.replaceState(null, "", `${location.pathname}${location.search}`);
      if (!result.ok) return toast(t("share.broken"), "error");
      clearFiles();
      openDraft(result.draft, false);
      toast(t("share.opened"), "ok");
    });
    const warn = (e: BeforeUnloadEvent) => {
      if (isDirty()) e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    onCleanup(() => window.removeEventListener("beforeunload", warn));
  });

  return (
    <>
      <a class="skip" href="#main">
        {t("app.skip")}
      </a>
      <Header onDrafts={() => setDraftsOpen(true)} onTemplates={() => setTemplatesOpen(true)} />
      <div class="tabs" role="tablist">
        <button type="button" role="tab" aria-selected={tab() === "editor"} onClick={() => setTab("editor")}>
          {t("tabs.editor")}
        </button>
        <button type="button" role="tab" aria-selected={tab() === "preview"} onClick={() => setTab("preview")}>
          {t("tabs.preview")}
        </button>
      </div>
      <main id="main" class="layout" data-tab={tab()}>
        <div class="pane pane-editor">
          <Editor />
          <footer class="footer">
            <p>{t("footer.privacy")}</p>
            <p>
              <a href={SOURCE_URL} rel="noopener noreferrer">
                {t("footer.source")}
              </a>
              {" · "}
              {t("footer.license")}
              {" · "}
              <a href="https://zrzur.com" rel="noopener noreferrer">
                {t("footer.zrzur")}
              </a>
            </p>
          </footer>
        </div>
        <div class="pane pane-preview">
          <div class="preview-sticky">
            <div class="preview-head">
              <h2>{t("preview.title")}</h2>
            </div>
            <Show when={!showPictures()}>
              <div class="notice">
                <Icon name="eye" />
                <span>{t("import.picturesHidden")}</span>
                <button type="button" class="btn ghost small" onClick={releasePictures}>
                  {t("import.showPictures")}
                </button>
              </div>
            </Show>
            <Preview />
          </div>
        </div>
        <SendBar />
      </main>
      <DraftsDialog open={draftsOpen()} onClose={() => setDraftsOpen(false)} />
      <TemplatesDialog open={templatesOpen()} onClose={() => setTemplatesOpen(false)} />
      <Toasts />
    </>
  );
}
