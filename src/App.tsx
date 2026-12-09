import { For, Show, createEffect, createSignal, onCleanup, onMount } from "solid-js";
import { unwrap } from "solid-js/store";

import { deleteMessage, editMessage, sendMessage, uploadFile } from "./api.ts";
import { blocksUseNewFiles } from "./blocks.ts";
import { TEMPLATES, hasExampleLinks, type Template } from "./templates.ts";
import { Editor, errorText } from "./components/Editor.tsx";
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
        <span class="brand-text">
          <span class="brand-name">{t("app.name")}</span>
          <span class="brand-tag">{t("app.tagline")}</span>
        </span>
      </a>
      <div class="topbar-actions">
        <button type="button" class="btn ghost" onClick={() => props.onTemplates()}>
          <Icon name="templates" />
          <span class="hide-narrow">{t("templates.title")}</span>
        </button>
        <button type="button" class="btn ghost" onClick={() => props.onDrafts()}>
          <Icon name="folder" />
          <span class="hide-narrow">{t("drafts.title")}</span>
        </button>
        <label class="lang-select">
          <Icon name="globe" />
          <span class="sr-only">{t("app.language")}</span>
          <select value={lang()} onChange={(e) => setLang(e.currentTarget.value as Lang)}>
            <For each={LANGUAGES}>{(l) => <option value={l.code}>{l.name}</option>}</For>
          </select>
        </label>
      </div>
    </header>
  );
}


/** Ready-made designs, in the open language */
function TemplatesDialog(props: { open: boolean; onClose: () => void }) {
  let dialog: HTMLDialogElement | undefined;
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
      <div class="dialog-body">
        <p class="box-help">{t("templates.help")}</p>
        <ul class="template-grid">
          <For each={TEMPLATES}>
            {(template) => (
              <li>
                <button type="button" class="template-card" onClick={() => use(template)}>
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
          toast(t("send.failed", { name: nameOf(target.key), reason: errorText(error) }), "error");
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

  return (
    <div class="sendbar">
      <span class="sendbar-status" classList={{ bad: issues().length > 0 }}>
        <Icon name={issues().length ? "alert" : "check"} />
        <span>{status()}</span>
      </span>
      <Show when={draft.message.notify === "everyone" && /@(everyone|online)/.test(draft.message.content) && !editing()}>
        <span class="sendbar-ping">
          <Icon name="bell" />
          {t("send.pingsEveryone")}
        </span>
      </Show>
      <Show when={hasExampleLinks(draft.message)}>
        <span class="sendbar-ping">
          <Icon name="link" />
          {t("templates.exampleLinks")}
        </span>
      </Show>
      <Show when={isDirty()}>
        <span class="sendbar-unsaved">{t("drafts.unsaved")}</span>
      </Show>
      <div class="sendbar-actions">
        <Show when={editing()}>
          <button type="button" class="btn danger" disabled={busy()} onClick={() => void remove()}>
            <Icon name="trash" />
            {t("send.delete")}
          </button>
        </Show>
        <button type="button" class="btn primary big" disabled={busy()} aria-busy={busy()} onClick={() => void send()}>
          <Icon name={editing() ? "save" : "send"} />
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
      </main>
      <SendBar />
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
      <DraftsDialog open={draftsOpen()} onClose={() => setDraftsOpen(false)} />
      <TemplatesDialog open={templatesOpen()} onClose={() => setTemplatesOpen(false)} />
      <Toasts />
    </>
  );
}
