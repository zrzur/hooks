import { createSignal } from "solid-js";
import { createStore, produce, reconcile, unwrap } from "solid-js/store";

import { ApiError, API_BASE, getWebhook, type WebhookInfo } from "./api.ts";
import { loadDrafts, saveDrafts } from "./files.ts";
import { parseWebhookLink, webhookEndpoint, type WebhookLinkError, type WebhookRef } from "./links.ts";
import { t } from "./i18n/index.ts";
import { newDraft, newId, type Draft, type DraftMessage } from "./model.ts";

export const MAX_TARGETS = 10;

export interface Target {
  key: string;
  ref: WebhookRef;
  status: "checking" | "ok" | "error";
  info?: WebhookInfo;
  error?: string;
}

export interface AttachedFile {
  key: string;
  name: string;
  file: File;
  /** Object URL for the preview, revoked when removed */
  preview?: string;
}

// --- the design being edited ---------------------------------------------

const [draft, setDraft] = createStore<Draft>(newDraft());
export { draft, setDraft };

/** The last saved form of the open design, to tell unsaved changes */
const [savedSnapshot, setSavedSnapshot] = createSignal(JSON.stringify(newDraft().message));
export const isDirty = () => JSON.stringify(draft.message) !== savedSnapshot();

export function updateMessage(change: (m: DraftMessage) => void) {
  setDraft("message", produce(change));
}

export function openDraft(next: Draft, saved = true) {
  setDraft(reconcile(structuredClone(next)));
  setSavedSnapshot(saved ? JSON.stringify(next.message) : "");
}

// --- saved designs ---------------------------------------------------------

const [drafts, setDrafts] = createSignal<Draft[]>(loadDrafts());
export { drafts };

/** Save the open design; false if the browser refused */
export function saveCurrent(): boolean {
  const copy: Draft = structuredClone(unwrap(draft));
  copy.updatedAt = Date.now();
  setDraft("updatedAt", copy.updatedAt);
  const list = [copy, ...drafts().filter((d) => d.id !== copy.id)];
  setDrafts(list);
  setSavedSnapshot(JSON.stringify(copy.message));
  return saveDrafts(list);
}

export function deleteDraft(id: string): boolean {
  const list = drafts().filter((d) => d.id !== id);
  setDrafts(list);
  return saveDrafts(list);
}

/** Ask before throwing away unsaved work */
export function mayLeave(): boolean {
  return !isDirty() || confirm(t("drafts.discardSure"));
}

export function duplicateDraft(): void {
  // the copy is a new design: it must not save over the sent message
  setEditing(undefined);
  const copy: Draft = structuredClone(unwrap(draft));
  copy.id = newId();
  copy.name = copy.name ? `${copy.name} (2)` : "";
  openDraft(copy, false);
}

// --- webhooks ----------------------------------------------------------------

const REMEMBER_KEY = "zrzur-hooks.webhooks.v1";

const [targets, setTargets] = createStore<Target[]>([]);
export { targets };

const [remember, setRememberSignal] = createSignal(readRemembered().length > 0);
export { remember };

function readRemembered(): string[] {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(REMEMBER_KEY) ?? "[]");
    return Array.isArray(data) ? data.filter((v): v is string => typeof v === "string").slice(0, MAX_TARGETS) : [];
  } catch {
    return [];
  }
}

function writeRemembered() {
  try {
    if (!remember()) {
      localStorage.removeItem(REMEMBER_KEY);
      return;
    }
    localStorage.setItem(REMEMBER_KEY, JSON.stringify(targets.map((t) => webhookEndpoint(API_BASE, t.ref))));
  } catch {
    // not remembered; nothing else changes
  }
}

export function setRemember(on: boolean) {
  setRememberSignal(on);
  writeRemembered();
}

export type AddError = WebhookLinkError | "duplicate" | "max";

export function addTarget(link: string): AddError | undefined {
  const parsed = parseWebhookLink(link, API_BASE);
  if (!parsed.ok) return parsed.error;
  const same = targets.find((t) => t.ref.id === parsed.ref.id);
  if (same) {
    if (same.ref.token === parsed.ref.token) return "duplicate";
    // a new token for the same webhook (the old one was reset): use the new one
    setTargets((t) => t.key === same.key, "ref", parsed.ref);
    writeRemembered();
    void checkTarget(same.key);
    return undefined;
  }
  if (targets.length >= MAX_TARGETS) return "max";
  const key = newId();
  setTargets(targets.length, { key, ref: parsed.ref, status: "checking" });
  writeRemembered();
  void checkTarget(key);
  return undefined;
}

export async function checkTarget(key: string) {
  const target = targets.find((t) => t.key === key);
  if (!target) return;
  setTargets((t) => t.key === key, { status: "checking", error: undefined });
  try {
    const info = await getWebhook(target.ref);
    setTargets((t) => t.key === key, { status: "ok", info });
  } catch (error) {
    setTargets((t) => t.key === key, {
      status: "error",
      error: error instanceof ApiError ? error.kind : "Network",
    });
  }
}

export function removeTarget(key: string) {
  setTargets((list) => list.filter((t) => t.key !== key));
  writeRemembered();
}

/** Bring back remembered links on start */
export function restoreTargets() {
  for (const link of readRemembered()) addTarget(link);
}

// --- files to send ----------------------------------------------------------

const [files, setFiles] = createStore<AttachedFile[]>([]);
export { files };

export function addFile(file: File) {
  const preview = file.type.startsWith("image/") ? URL.createObjectURL(file) : undefined;
  setFiles(files.length, { key: newId(), name: file.name, file, preview });
}

export function removeFile(key: string) {
  const f = files.find((x) => x.key === key);
  if (f?.preview) URL.revokeObjectURL(f.preview);
  setFiles((list) => list.filter((x) => x.key !== key));
}

export function clearFiles() {
  for (const f of files) if (f.preview) URL.revokeObjectURL(f.preview);
  setFiles([]);
}

// --- editing a sent message ------------------------------------------------

/** The message being edited in place, or undefined when composing a new one */
export const [editing, setEditing] = createSignal<{
  targetKey: string;
  messageId: string;
  /** The message's embeds as loaded (wire form): left alone when unchanged */
  embedsAsLoaded: string;
  /** The sent message had text: an edit cannot take all of it away */
  hadText: boolean;
}>();

// --- pictures in the preview -------------------------------------------------

/** Pictures of a design from someone else wait for a click (draft.picturesHeld) */
export const showPictures = () => !draft.picturesHeld;

/** Show them, and remember that for the saved copy too */
export function releasePictures() {
  setDraft("picturesHeld", undefined);
  const list = drafts().map((d) => (d.id === draft.id ? { ...d, picturesHeld: undefined } : d));
  setDrafts(list);
  saveDrafts(list);
}
