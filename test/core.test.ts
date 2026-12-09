import assert from "node:assert/strict";
import { test } from "node:test";

import { exportFile, importFile, loadDrafts, messageFrom, saveDrafts } from "../src/files.ts";
import { isWebAddress, parseMessageLink, parseWebhookLink, webhookEndpoint } from "../src/links.ts";
import { parseBlocks, parseInline, directionOf } from "../src/markdown.ts";
import { emptyBlock, emptyEmbed, emptyMessage, newDraft } from "../src/model.ts";
import { editBody, messageToDraft, sendBody } from "../src/payload.ts";
import { checkMessage } from "../src/validate.ts";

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
  m.pingEveryone = true;
  assert.deepEqual(sendBody(m).allowed_mentions, { parse: ["everyone", "roles", "users"] });
  assert.deepEqual(Object.keys(editBody(m)).sort(), ["components", "content", "embeds"]);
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
  const file = JSON.stringify({ format: "zrzur-hooks", version: 1, name: "x", message: { content: "@everyone hi", pingEveryone: true, avatarUrl: "https://tracker.example/p.png" } });
  const r = importFile(file, "x.json");
  assert.equal(r.ok, true);
  if (!r.ok) return;
  assert.equal(r.draft.message.pingEveryone, false);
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
