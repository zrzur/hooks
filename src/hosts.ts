// Where the Zrzur file server lives next to the API: `cdn.<domain>` for
// `api.<domain>`, or `/autumn` on the same host (a local or self-hosted
// setup). Used by the page and by the build's Content Security Policy.

export function filesBase(apiUrl: string): string {
  const api = new URL(apiUrl);
  return api.hostname.startsWith("api.") ? `${api.protocol}//cdn.${api.hostname.slice(4)}` : `${api.origin}/autumn`;
}

export function filesOrigin(apiUrl: string): string {
  return new URL(filesBase(apiUrl)).origin;
}
