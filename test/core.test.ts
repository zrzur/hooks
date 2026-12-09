import assert from "node:assert/strict";
import { test } from "node:test";

import { exportFile, importFile, loadDrafts, messageFrom, saveDrafts } from "../src/files.ts";
import { blocksUseNewFiles } from "../src/blocks.ts";
import { filesBase } from "../src/hosts.ts";
import { isWebAddress, parseChannelLink, parseMessageLink, parseWebhookLink, storedFileId, webhookEndpoint } from "../src/links.ts";
import { parseBlocks, parseInline, directionOf } from "../src/markdown.ts";
import { emptyBlock, emptyEmbed, emptyMessage, newDraft } from "../src/model.ts";
import { editBody, editKeepsOldPictures, embedsKey, messageToDraft, referencedFiles, sendBody, threadOf } from "../src/payload.ts";
import { PERMISSION, missing } from "../src/permissions.ts";
import { designFromHash, shareLink } from "../src/share.ts";
import { TEMPLATES, TEMPLATE_CATEGORIES, next } from "../src/templates.ts";
import { checkMessage, isReaction } from "../src/validate.ts";

const API = "https://api.zrzur.com";
const ID = "01JF0000000000000000000000";
const TOKEN = "zrzur_wh_abcdefghijklmnopqrstuvwxyz0123456789ABCDEFG";

test("a webhook link to the API is read", () => {
  const r = parseWebhookLink(`  ${API}/webhooks/${ID}/${TOKEN}  `, API);
  assert.deepEqual(r, { ok: true, ref: { id: ID, token: TOKEN } });
  assert.equal(parseWebhookLink(`${API}/webhooks/${ID}/${TOKEN}/`, API).ok, true);
  assert.equal(webhookEndpoint(API, { id: ID, token: TOKEN }), `${API}/webhooks/${ID}/${TOKEN}`);
});

test("a webhook link anywhere else is refused, so the token never leaves", () => {
  for (const [link, error] of [
    [`https://evil.example/webhooks/${ID}/${TOKEN}`, "other-host"],
    [`https://api.zrzur.com.evil.example/webhooks/${ID}/${TOKEN}`, "other-host"],
    [`http://api.zrzur.com/webhooks/${ID}/${TOKEN}`, "other-host"],
    [`https://user:pw@api.zrzur.com/webhooks/${ID}/${TOKEN}`, "other-host"],
    [`javascript:alert(1)`, "not-a-link"],
    [`${API}/webhooks/${ID}/${TOKEN}/github`, "not-a-webhook"],
    [`${API}/webhooks/${ID}`, "not-a-webhook"],
    [`${API}/webhooks/not-an-id/${TOKEN}`, "not-a-webhook"],
    [`${API}/webhooks/${ID}/short`, "not-a-webhook"],
    [`${API}/users/${ID}/${TOKEN}`, "not-a-webhook"],
    ["", "empty"],
  ] as const) {
    assert.deepEqual(parseWebhookLink(link, API), { ok: false, error }, link);
  }
});

test("an API under a path prefix (self-hosted /api) works", () => {
  const base = "https://chat.example/api";
  assert.equal(parseWebhookLink(`${base}/webhooks/${ID}/${TOKEN}`, base).ok, true);
  assert.equal(parseWebhookLink(`https://chat.example/webhooks/${ID}/${TOKEN}`, base).ok, false);
});

test("message links and ids", () => {
  const M = "01JF1111111111111111111111";
  assert.equal(parseMessageLink(M), M);
  assert.equal(parseMessageLink(`https://app.zrzur.com/server/${ID}/channel/${ID}/${M}`), M);
  assert.equal(parseMessageLink(`https://app.zrzur.com/channel/${ID}/${M}`), M);
  assert.equal(parseMessageLink(`https://app.zrzur.com/server/${ID}/channel/${ID}`), undefined);
  assert.equal(parseMessageLink("hello"), undefined);
});

test("web addresses: http(s), no spaces, a host", () => {
  assert.equal(isWebAddress("https://zrzur.com/a?b=c"), true);
  assert.equal(isWebAddress("http://x.y"), true);
  for (const bad of ["javascript:alert(1)", "data:text/html,x", "https://", "https:///x", "https://a b", " https://a.b", "ftp://a.b"]) {
    assert.equal(isWebAddress(bad), false, bad);
  }
});

test("an empty message cannot be sent", () => {
  assert.deepEqual(checkMessage(emptyMessage()).map((i) => i.key), ["nothing"]);
});

test("limits and addresses are checked where they are", () => {
  const m = emptyMessage();
  m.content = "x".repeat(2001);
  const e = emptyEmbed();
  e.title = "t";
  e.url = "javascript:alert(1)";
  e.colour = "red";
  e.image = "attachment://missing.png";
  e.fields.push({ id: "f", name: "only a name", value: "", inline: false });
  m.embeds.push(e);
  const row = emptyBlock("buttons");
  row.buttons[0]!.url = "https://zrzur.com";
  m.blocks.push(row);
  const keys = checkMessage(m).map((i) => `${i.key}@${i.path}`);
  assert.deepEqual(keys.sort(), [
    "bad-address@embeds.0.url",
    "bad-colour@embeds.0.colour",
    "button-needs-label@blocks.0.buttons.0.label",
    "field-needs-both@embeds.0.fields.0",
    "missing-file@embeds.0.image",
    "too-long@content",
  ]);
  assert.equal(checkMessage(m, ["missing.png"]).some((i) => i.key === "missing-file"), false);
});

test("Arabic letters and emoji count once", () => {
  const m = emptyMessage();
  m.content = "زرزور".repeat(400); // 2000 letters, 4000 UTF-16 units
  assert.deepEqual(checkMessage(m), []);
  m.content = "🐦".repeat(2000);
  assert.deepEqual(checkMessage(m), []);
});

test("the body has only what is filled in", () => {
  const m = emptyMessage();
  m.content = "Hello";
  m.username = " News ";
  m.silent = true;
  const e = emptyEmbed();
  e.title = "Rules";
  e.colour = "#E0195F";
  e.description = "1. Be kind\n2. No spam";
  e.fields.push({ id: "a", name: "A", value: "B", inline: true }, { id: "b", name: "", value: "", inline: false });
  e.image = "attachment://a.png";
  e.timestamp = "2026-12-09T10:00:00.000Z";
  m.embeds.push(e, emptyEmbed());
  const row = emptyBlock("buttons");
  row.buttons[0] = { id: "x", label: "Site", url: "https://zrzur.com", emoji: "" };
  m.blocks.push(row);
  assert.deepEqual(sendBody(m, ["a.png"]), {
    content: "Hello",
    username: "News",
    embeds: [
      {
        title: "Rules",
        description: "1. Be kind\n2. No spam",
        color: 0xe0195f,
        fields: [{ name: "A", value: "B", inline: true }],
        image: { url: "attachment://a.png" },
        timestamp: "2026-12-09T10:00:00.000Z",
      },
    ],
    components: [{ type: "ActionRow", components: [{ type: "Button", style: "Link", url: "https://zrzur.com", label: "Site" }] }],
    flags: 4096,
    allowed_mentions: { parse: ["users"] },
    attachments: [{ id: 0, filename: "a.png" }],
  });
  m.notify = "everyone";
  assert.deepEqual(sendBody(m).allowed_mentions, { parse: ["everyone", "roles", "users"] });
  m.notify = "none";
  assert.deepEqual(sendBody(m).allowed_mentions, { parse: [] });
  assert.deepEqual(Object.keys(editBody(m)).sort(), ["components", "content", "embeds"]);
  // unchanged embeds are not sent again (their uploaded pictures stay)
  assert.deepEqual(Object.keys(editBody(m, embedsKey(m))).sort(), ["components", "content"]);
});

test("a sent message comes back as a draft; only link buttons", () => {
  const draft = messageToDraft({
    content: "hi",
    masquerade: { name: "News" },
    embeds: [
      { type: "Website", url: "https://x.y" },
      {
        type: "Text",
        title: "T",
        colour: "#00ff00",
        fields: [{ name: "a", value: "b", inline: true }],
        footer: { text: "f" },
        image_url: "https://i.example/a.png",
      },
    ],
    components: [
      {
        type: "ActionRow",
        components: [
          { type: "Button", style: "Link", url: "https://zrzur.com", label: "Go" },
          { type: "Button", style: "Primary", custom_id: "x", label: "Bot" },
        ],
      },
    ],
  });
  assert.equal(draft.content, "hi");
  assert.equal(draft.username, "News");
  assert.equal(draft.embeds.length, 1);
  assert.equal(draft.embeds[0]!.colour, "#00FF00");
  assert.equal(draft.embeds[0]!.image, "https://i.example/a.png");
  assert.equal(draft.blocks.length, 1);
  assert.equal(draft.blocks[0]!.buttons.length, 1);
});

test("export and import keep the design and nothing else", () => {
  const d = newDraft("Rules");
  d.message.content = "Hello";
  const e = emptyEmbed();
  e.title = "T";
  d.message.embeds.push(e);
  const text = exportFile(d);
  assert.equal(text.includes("webhook"), false);
  const back = importFile(text, "x.json");
  assert.ok(back.ok);
  if (back.ok) {
    assert.equal(back.draft.name, "Rules");
    assert.equal(back.draft.message.content, "Hello");
    assert.equal(back.draft.message.embeds[0]!.title, "T");
  }
});

test("an imported file is rebuilt: wrong types, extra keys and sizes are dropped", () => {
  const evil = JSON.stringify({
    content: { toString: "x" },
    __proto__: { polluted: true },
    username: "u".repeat(500),
    embeds: Array.from({ length: 50 }, () => ({ title: 1, description: "d", color: 0x1000000, fields: "no", constructor: {} })),
    components: [{ type: "ActionRow", components: [{ type: "Button", style: "Primary", custom_id: "steal" }] }],
    webhook_url: `${API}/webhooks/${ID}/${TOKEN}`,
  });
  const r = importFile(evil, "evil.json");
  assert.ok(r.ok);
  if (!r.ok) return;
  const m = r.draft.message;
  assert.equal(m.content, "");
  assert.equal(m.username.length, 80);
  assert.equal(m.embeds.length, 10);
  assert.equal(m.embeds[0]!.title, "");
  assert.equal(m.embeds[0]!.colour, "");
  assert.deepEqual(m.embeds[0]!.fields, []);
  assert.equal(m.blocks.length, 0);
  assert.equal(JSON.stringify(m).includes(TOKEN), false);
  assert.equal(({} as Record<string, unknown>).polluted, undefined);
});

test("files that are not designs are refused", () => {
  assert.deepEqual(importFile("not json", "a"), { ok: false, error: "not-json" });
  assert.deepEqual(importFile("[1,2]", "a"), { ok: false, error: "not-a-design" });
  assert.deepEqual(importFile('{"a":1}', "a"), { ok: false, error: "not-a-design" });
  assert.deepEqual(importFile(" ".repeat(600 * 1024), "a"), { ok: false, error: "too-big" });
});

test("a webhook body from another tool is read (color, image.url, messages[0].data)", () => {
  const r = importFile(
    JSON.stringify({ messages: [{ data: { content: "x", embeds: [{ color: 255, image: { url: "https://a.b/c.png" } }] } }] }),
    "other.json",
  );
  assert.ok(r.ok);
  if (r.ok) {
    assert.equal(r.draft.message.embeds[0]!.colour, "#0000FF");
    assert.equal(r.draft.message.embeds[0]!.image, "https://a.b/c.png");
  }
});

test("drafts in the browser hold no links", () => {
  const store = new Map<string, string>();
  const storage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
  } as unknown as Storage;
  const d = newDraft("A");
  d.message.content = "x";
  assert.equal(saveDrafts([d], storage), true);
  const back = loadDrafts(storage);
  assert.equal(back.length, 1);
  assert.equal(back[0]!.message.content, "x");
  assert.equal(messageFrom(null).content, "");
});

test("formatting becomes data, never HTML", () => {
  assert.deepEqual(parseInline("**b** *i* __u__ ~~s~~ ||x|| `c`"), [
    { t: "b", c: [{ t: "text", v: "b" }] },
    { t: "text", v: " " },
    { t: "i", c: [{ t: "text", v: "i" }] },
    { t: "text", v: " " },
    { t: "u", c: [{ t: "text", v: "u" }] },
    { t: "text", v: " " },
    { t: "s", c: [{ t: "text", v: "s" }] },
    { t: "text", v: " " },
    { t: "spoiler", c: [{ t: "text", v: "x" }] },
    { t: "text", v: " " },
    { t: "code", v: "c" },
  ]);
  assert.deepEqual(parseInline("<img src=x onerror=alert(1)>"), [{ t: "text", v: "<img src=x onerror=alert(1)>" }]);
  assert.deepEqual(parseInline("[a](javascript:alert(1))"), [{ t: "text", v: "[a](javascript:alert(1))" }]);
  assert.deepEqual(parseInline("see https://zrzur.com."), [
    { t: "text", v: "see " },
    { t: "link", href: "https://zrzur.com", c: [{ t: "text", v: "https://zrzur.com" }] },
    { t: "text", v: "." },
  ]);
  assert.deepEqual(parseInline("snake_case_name"), [{ t: "text", v: "snake_case_name" }]);
  assert.equal(parseInline("@everyone")[0]!.t, "mention");
  assert.equal(parseInline("<t:1700000000:R>")[0]!.t, "time");
});

test("blocks: headings, quotes, lists, code, small text", () => {
  const blocks = parseBlocks("# Title\n> quoted\n- a\n- b\n1. one\n```js\nlet x\n```\n-# small\ntext\nmore");
  assert.deepEqual(blocks.map((b) => b.t), ["h", "quote", "list", "list", "code", "sub", "p"]);
});

test("deep nesting stops instead of hanging", () => {
  const src = "**".repeat(5000) + "x" + "**".repeat(5000);
  const start = Date.now();
  parseInline(src);
  parseBlocks(">".repeat(2000) + " x");
  assert.ok(Date.now() - start < 2000);
});

test("reading direction", () => {
  assert.equal(directionOf("مرحبا Hello"), "rtl");
  assert.equal(directionOf("Hello مرحبا"), "ltr");
  assert.equal(directionOf("123"), undefined);
});

test("an imported file never pings everyone, and its pictures wait", () => {
  const file = JSON.stringify({ format: "zrzur-hooks", version: 1, name: "x", message: { content: "@everyone hi", notify: "everyone", avatarUrl: "https://tracker.example/p.png" } });
  const r = importFile(file, "x.json");
  assert.equal(r.ok, true);
  if (!r.ok) return;
  assert.equal(r.draft.message.notify, "users");
  assert.equal(r.draft.picturesHeld, true);
  // and they still wait after it is saved and opened again
  const store = new Map<string, string>();
  const storage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) } as unknown as Storage;
  saveDrafts([r.draft], storage);
  assert.equal(loadDrafts(storage)[0]?.picturesHeld, true);
  saveDrafts([{ ...r.draft, picturesHeld: undefined }], storage);
  assert.equal(loadDrafts(storage)[0]?.picturesHeld, undefined);
});

test("a webhook link inside the message is a problem", () => {
  const m = emptyMessage();
  m.content = `look ${API}/webhooks/${ID}/${TOKEN}`;
  assert.ok(checkMessage(m).some((i) => i.key === "secret-link"));
  m.content = "https://zrzur.com/webhooks";
  assert.ok(!checkMessage(m).some((i) => i.key === "secret-link"));
});

test("cards, reactions, a reply and a name colour reach the server as Zrzur expects", () => {
  const m = emptyMessage();
  const card = emptyBlock("card");
  card.accent = "#55DCC8";
  card.children[0]!.text = "Inside";
  const sep = emptyBlock("separator");
  sep.large = true;
  const gallery = emptyBlock("gallery");
  gallery.items[0]!.url = "https://i.example/a.png";
  gallery.items[0]!.spoiler = true;
  card.children.push(sep, gallery);
  const section = emptyBlock("section");
  section.paragraphs = ["Left"];
  section.accessory = "button";
  section.button = { id: "b", label: "Open", url: "https://zrzur.com", emoji: "" };
  m.blocks.push(card, section);
  m.reactions = ["👍", ":01JF0000000000000000000001:"];
  m.restrictReactions = true;
  m.nameColour = "#FF7AA8";
  m.replyTo = `https://zrzur.com/server/${ID}/channel/${ID}/01JF0000000000000000000002`;
  assert.deepEqual(checkMessage(m), []);
  const body = sendBody(m) as Record<string, unknown>;
  assert.deepEqual(body.components, [
    {
      type: "Container",
      accent: "#55DCC8",
      components: [
        { type: "Text", content: "Inside" },
        { type: "Separator", divider: true, spacing: "Large" },
        { type: "Gallery", items: [{ url: "https://i.example/a.png", spoiler: true }] },
      ],
    },
    { type: "Section", text: ["Left"], button: { type: "Button", style: "Link", url: "https://zrzur.com", label: "Open" } },
  ]);
  assert.deepEqual(body.interactions, { reactions: ["👍", "01JF0000000000000000000001"], restrict_reactions: true });
  assert.deepEqual(body.masquerade, { colour: "#FF7AA8" });
  assert.deepEqual(body.replies, [{ id: "01JF0000000000000000000002", mention: false, fail_if_not_exists: true }]);
});

test("bad reactions, an empty block and a wrong reply are caught", () => {
  const m = emptyMessage();
  m.content = "x";
  m.reactions = ["not an emoji"];
  m.blocks.push(emptyBlock("text"));
  m.replyTo = "https://example.com/nope";
  const keys = checkMessage(m).map((i) => i.key).sort();
  assert.deepEqual(keys, ["bad-reaction", "bad-reply", "empty-block"]);
});

test("a reply pings its author only when asked; the rest of the webhook API", () => {
  const m = emptyMessage();
  m.content = "hi";
  m.replyTo = "01JTESTMESSAGE0000000000AA";
  assert.deepEqual(sendBody(m).allowed_mentions, { parse: ["users"] });
  m.replyMention = true;
  assert.deepEqual(sendBody(m).allowed_mentions, { parse: ["users"], replied_user: true });
  // a new forum post with tags; tags without a post name are an issue
  m.threadName = "Release notes";
  m.forumTags = "01jtesttag000000000000000a, 01JTESTTAG000000000000000B";
  assert.deepEqual(sendBody(m).applied_tags, ["01JTESTTAG000000000000000A", "01JTESTTAG000000000000000B"]);
  assert.equal(checkMessage(m).length, 0);
  m.forumTags = "nope";
  assert.ok(checkMessage(m).some((i) => i.key === "bad-tag"));
  m.forumTags = "";
  // into an existing thread: thread_id goes in the address, no thread_name
  m.threadLink = "https://zrzur.com/server/01JTESTSERVER0000000000000/channel/01JTESTTHREAD0000000000000";
  assert.equal(threadOf(m), "01JTESTTHREAD0000000000000");
  assert.ok(checkMessage(m).some((i) => i.key === "thread-both"));
  m.threadName = "";
  assert.equal(sendBody(m).thread_name, undefined);
  assert.equal(checkMessage(m).length, 0);
  m.threadLink = "https://example.com/x";
  assert.ok(checkMessage(m).some((i) => i.key === "bad-thread"));
});

test("files placed in blocks are uploaded first and named by id", () => {
  const m = emptyMessage();
  const file = emptyBlock("file");
  file.picture.url = "attachment://report.pdf";
  const gallery = emptyBlock("gallery");
  gallery.items[0]!.url = "attachment://a.png";
  m.blocks = [file, gallery];
  m.embeds = [{ ...emptyEmbed(), title: "x", image: "attachment://b.png" }];
  assert.equal(blocksUseNewFiles(m.blocks), true);
  assert.deepEqual(referencedFiles(m).sort(), ["a.png", "b.png", "report.pdf"]);
  assert.equal(checkMessage(m, ["report.pdf", "a.png", "b.png"]).length, 0);
  assert.ok(checkMessage(m, ["a.png", "b.png"]).some((i) => i.key === "missing-file"));
  const uploaded = new Map([
    ["report.pdf", "F1"],
    ["a.png", "F2"],
    ["b.png", "F3"],
  ]);
  const body = sendBody(m, [], uploaded);
  assert.deepEqual(body.components, [
    { type: "File", attachment: "F1" },
    { type: "Gallery", items: [{ attachment: "F2" }] },
  ]);
  // the embed's file is claimed by the embed, the others by the message
  assert.equal((body.embeds as { image: unknown }[])[0]!.image, "F3");
  assert.deepEqual(body.attachments, ["F1", "F2"]);
  // a file block with nothing chosen is an issue; an edit cannot add files
  file.picture.url = "";
  assert.ok(checkMessage(m, ["a.png", "b.png"]).some((i) => i.key === "needs-file"));
  file.picture.url = "attachment://report.pdf";
  assert.ok(checkMessage(m, ["report.pdf"], true).some((i) => i.key === "new-file-in-edit"));
});

test("a sent message keeps its uploaded pictures and files when edited", () => {
  const draft = messageToDraft({
    content: "x",
    embeds: [{ type: "Text", title: "t", media: { _id: "IMG1", tag: "attachments" }, thumbnail: { _id: "TH1" } }],
    components: [{ type: "File", attachment: "DOC1", spoiler: true }],
  });
  assert.equal(draft.embeds[0]!.image, "file:IMG1");
  assert.equal(draft.embeds[0]!.thumbnail, "file:TH1");
  assert.equal(draft.blocks[0]!.kind, "file");
  assert.equal(draft.blocks[0]!.picture.url, "file:DOC1");
  assert.equal(draft.blocks[0]!.picture.spoiler, true);
  assert.equal(checkMessage(draft, [], true).length, 0);
  assert.ok(checkMessage(draft).some((i) => i.key === "old-file"));
  const loaded = embedsKey(draft);
  const body = editBody(draft, loaded);
  assert.equal(body.embeds, undefined);
  assert.deepEqual(body.components, [{ type: "File", attachment: "DOC1", spoiler: true }]);
  // once the embeds change, the server would not take those files again
  draft.embeds[0]!.title = "changed";
  assert.equal(editKeepsOldPictures(draft, loaded), true);
  assert.equal((editBody(draft, loaded).embeds as Record<string, unknown>[])[0]!.image, "IMG1");
});

test("what a design asks of the webhook's permissions", () => {
  const m = emptyMessage();
  m.content = "hello @everyone";
  const bit = (...names: (keyof typeof PERMISSION)[]) => names.reduce((a, n) => a | (1n << PERMISSION[n]), 0n);
  assert.deepEqual(missing(bit("SendMessage"), m, 0, false), []);
  m.notify = "everyone";
  assert.deepEqual(missing(bit("SendMessage"), m, 0, false), [{ name: "MentionEveryone", refused: false }]);
  m.username = "News";
  m.reactions = ["👍"];
  assert.deepEqual(
    missing(bit("SendMessage", "MentionEveryone"), m, 1, false).map((n) => n.name),
    ["UploadFiles", "Masquerade", "React"],
  );
  assert.deepEqual(missing(undefined, m, 1, false), []);
  // an edit changes text, embeds and blocks only
  assert.deepEqual(missing(bit("SendMessage"), m, 1, true), []);
});

test("channel links, file references and the file server", () => {
  assert.equal(parseChannelLink("01JTESTTHREAD0000000000000"), "01JTESTTHREAD0000000000000");
  assert.equal(parseChannelLink("https://zrzur.com/channel/01JTESTTHREAD0000000000000"), "01JTESTTHREAD0000000000000");
  assert.equal(parseChannelLink("https://zrzur.com/server/01JTESTSERVER0000000000000/channel/01JTESTTHREAD0000000000000/01JTESTMESSAGE0000000000AA"), "01JTESTTHREAD0000000000000");
  assert.equal(parseChannelLink("javascript:alert(1)"), undefined);
  assert.equal(storedFileId("file:abc_DEF-1"), "abc_DEF-1");
  assert.equal(storedFileId("file:../x"), undefined);
  assert.equal(filesBase("https://api.zrzur.com"), "https://cdn.zrzur.com");
  assert.equal(filesBase("http://127.0.0.1:14831"), "http://127.0.0.1:14831/autumn");
});

test("every template builds a design the server takes, in every language", () => {
  const langs = ["en", "ar", "de", "fr", "es", "ru", "zh-Hans"] as const;
  assert.ok(TEMPLATES.length >= 9);
  assert.equal(new Set(TEMPLATES.map((x) => x.id)).size, TEMPLATES.length);
  for (const template of TEMPLATES) {
    for (const lang of langs) {
      assert.ok(template.name[lang]?.trim() && template.about[lang]?.trim(), `${template.id} ${lang}: names`);
      const message = template.build(lang);
      assert.deepEqual(checkMessage(message), [], `${template.id} ${lang}`);
      const body = sendBody(message);
      // only what a webhook may send: link buttons, static blocks
      assert.ok(!JSON.stringify(body).includes("custom_id"), template.id);
      for (const r of message.reactions) assert.ok(isReaction(r), `${template.id}: ${r}`);
    }
  }
});

test("keycap emoji are reactions the server takes", () => {
  assert.equal(isReaction("1️⃣"), true);
  assert.equal(isReaction("#️⃣"), true);
  assert.equal(isReaction("1"), false);
});

test("a share link carries the design and opens it like an imported file", async () => {
  const draft = newDraft();
  draft.name = "Sports night";
  draft.message.content = "Kick-off <t:1796855820:F> @everyone";
  draft.message.notify = "everyone";
  const link = await shareLink(draft, "https://hooks.zrzur.com/");
  assert.ok(link?.startsWith("https://hooks.zrzur.com/#d="));
  const back = await designFromHash(link!.slice(link!.indexOf("#")));
  assert.ok(back?.ok);
  assert.equal(back.draft.message.content, draft.message.content);
  // like a file: a link someone sends you cannot ping everyone by itself
  assert.notEqual(back.draft.message.notify, "everyone");
  assert.equal(back.draft.picturesHeld, true);
  assert.equal(await designFromHash("#other"), undefined);
  assert.deepEqual(await designFromHash("#d=not*base64"), { ok: false, error: "not-a-design" });
  assert.deepEqual(await designFromHash("#d=AAAA"), { ok: false, error: "not-a-design" });
});

test("up to five replies, links or ids, one per line", () => {
  const m = emptyMessage();
  m.content = "Answering these";
  const ids = ["01JF0000000000000000000001", "01JF0000000000000000000002", "01JF0000000000000000000003"];
  m.replyTo = `${ids[0]}
https://zrzur.com/server/${ids[1]}/channel/${ids[1]}/${ids[1]}
${ids[2]} ${ids[2]}`;
  m.replyMention = true;
  const body = sendBody(m, []) as { replies?: Array<{ id: string; mention: boolean }> };
  assert.deepEqual(body.replies?.map((r) => r.id), ids);
  assert.ok(body.replies?.every((r) => r.mention));
  assert.equal(checkMessage(m, [], false).length, 0);
  m.replyTo = Array.from({ length: 6 }, (_, i) => `01JF000000000000000000000${i}`).join(String.fromCharCode(10));
  assert.ok(checkMessage(m, [], false).some((i) => i.key === "too-many-replies"));
});

test("templates put their times on the next such weekday, never in the past", () => {
  const wed = new Date(2026, 11, 9, 21, 0, 0); // a Wednesday evening
  const fri = new Date(next(5, 20, wed) * 1000);
  assert.equal(fri.getDay(), 5);
  assert.equal(fri.getHours(), 20);
  assert.equal(fri.getDate(), 11);
  // the same weekday, later that day: today; earlier: next week
  assert.equal(new Date(next(3, 22, wed) * 1000).getDate(), 9);
  assert.equal(new Date(next(3, 20, wed) * 1000).getDate(), 16);
});

test("a plain line right under a list item joins it, as the app draws it", () => {
  const blocks = parseBlocks("- one\n- two\ncontinued\n-# not small here\n\nafter");
  assert.equal(blocks.length, 2);
  const list = blocks[0] as { t: string; items: Array<Array<{ v?: string }>> };
  assert.equal(list.t, "list");
  assert.equal(list.items.length, 2);
  assert.equal(list.items[1]!.map((x) => x.v ?? "").join(""), "two continued not small here");
  assert.equal(blocks[1]!.t, "p");
  // a heading or a quote still ends the list
  assert.equal(parseBlocks("- one\n## Title").length, 2);
  assert.equal(parseBlocks("- one\n> quote").length, 2);
});

test("templates are translated, sorted into a group, and their times are now or later", () => {
  const langs = ["en", "ar", "de", "fr", "es", "ru", "zh-Hans"] as const;
  for (const c of TEMPLATE_CATEGORIES) assert.ok(TEMPLATES.some((x) => x.category === c), c);
  const start = Math.floor(Date.now() / 1000) - 5;
  for (const template of TEMPLATES) {
    assert.ok(TEMPLATE_CATEGORIES.includes(template.category), template.id);
    const english = JSON.stringify(template.build("en"));
    for (const lang of langs) {
      const all = JSON.stringify(template.build(lang));
      // no placeholder left behind, no "undefined" from a missing word
      assert.ok(!/\{[a-z]+\}|undefined/.test(all), `${template.id} ${lang}`);
      if (lang !== "en") assert.notEqual(all, english, `${template.id} ${lang}: not translated`);
      for (const [, at] of all.matchAll(/<t:(\d+)(?::[tTdDfFRsS])?>/g)) {
        assert.ok(Number(at) >= start, `${template.id} ${lang}: a time in the past`);
      }
      // Arabic and Chinese texts carry their own script, not only English words
      if (lang === "ar") assert.ok(/[\u0600-\u06FF]/.test(all), template.id);
      if (lang === "zh-Hans") assert.ok(/[\u4E00-\u9FFF]/.test(all), template.id);
    }
  }
});

test("an edit leaves out empty text, which Zrzur refuses and keeps as it was", () => {
  const m = emptyMessage();
  m.blocks = [{ ...emptyBlock("card"), children: [{ ...emptyBlock("text"), text: "Only a card" }] }];
  const body = editBody(m) as { content?: string; components?: unknown[] };
  assert.equal("content" in body, false);
  assert.equal(body.components?.length, 1);
  m.content = "Now with text";
  assert.equal((editBody(m) as { content?: string }).content, "Now with text");
});
