import { defineConfig, loadEnv, type Plugin } from "vite";
import solid from "vite-plugin-solid";

import { filesOrigin } from "./src/hosts.ts";

/**
 * The Content Security Policy of the built site. The page may run only its
 * own files and talk only to the Zrzur API and its file server (for files
 * that blocks show in place). (A server should also send it as
 * a header, with frame-ancestors 'none': see README, "Deploy".)
 */
export function contentSecurityPolicy(apiUrl: string): string {
  const api = new URL(apiUrl).origin;
  const files = filesOrigin(apiUrl);
  return [
    "default-src 'none'",
    "script-src 'self'",
    "style-src 'self'",
    "font-src 'self'",
    // pictures in the preview come from addresses people type
    "img-src 'self' https: blob: data:",
    `connect-src ${files === api ? api : `${api} ${files}`}`,
    "manifest-src 'self'",
    "base-uri 'none'",
    "form-action 'none'",
    "object-src 'none'",
    ...(api.startsWith("https:") ? ["upgrade-insecure-requests"] : []),
  ].join("; ");
}

function csp(apiUrl: string): Plugin {
  return {
    name: "zrzur-hooks-csp",
    apply: "build",
    transformIndexHtml(html) {
      return html.replace(
        "<meta charset=\"UTF-8\" />",
        `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${contentSecurityPolicy(apiUrl)}" />`,
      );
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  const apiUrl = env.VITE_API_URL || "https://api.zrzur.com";
  // the token goes to this address only: a mistake here must stop the build
  const api = new URL(apiUrl);
  const local = api.hostname === "127.0.0.1" || api.hostname === "localhost";
  if (api.protocol !== "https:" && !(api.protocol === "http:" && local)) {
    throw new Error(`VITE_API_URL must be https (or http on this machine): ${apiUrl}`);
  }
  return {
    plugins: [solid(), csp(apiUrl)],
    build: {
      target: "es2022",
      // no inline scripts or data: modules: the CSP allows the site's own files only
      assetsInlineLimit: 0,
      modulePreload: { polyfill: false },
      sourcemap: false,
    },
  };
});
