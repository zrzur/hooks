// After a build: the page must carry its CSP, run no inline script, and the
// source must never turn text into HTML or code.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const fail = (msg) => {
  console.error(`check-dist: ${msg}`);
  process.exitCode = 1;
};

const html = readFileSync("dist/index.html", "utf8");
if (!html.includes('http-equiv="Content-Security-Policy"')) fail("dist/index.html has no CSP");
if (/<script(?![^>]*\bsrc=)[^>]*>/i.test(html)) fail("dist/index.html has an inline script");
if (/\son[a-z]+=/i.test(html)) fail("dist/index.html has an inline event handler");

const walk = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
const banned = [/\binnerHTML\b/, /\bouterHTML\b/, /insertAdjacentHTML/, /\beval\s*\(/, /new\s+Function\s*\(/, /document\.write/, /innerText\s*=.*</];
for (const file of walk("src").filter((f) => /\.(ts|tsx)$/.test(f))) {
  const text = readFileSync(file, "utf8");
  for (const pattern of banned) if (pattern.test(text)) fail(`${file} uses ${pattern}`);
}
// nothing from other sites: every script and style is the site's own
if (/<(script|link)[^>]+(src|href)="https?:/i.test(html)) fail("dist/index.html loads something from another site");
if (!process.exitCode) console.log("check-dist: ok");
