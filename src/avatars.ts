// Zrzur's own default pictures (public/avatars, the owner's work: see
// public/avatars/SOURCES.md), chosen exactly as the app chooses them, so a
// webhook without a picture looks the same here as in Zrzur.

const AVATARS = [
  "avatar-01-raspberry",
  "avatar-02-cherry",
  "avatar-03-coral",
  "avatar-04-tangerine",
  "avatar-05-amber",
  "avatar-06-lemon",
  "avatar-07-lime",
  "avatar-08-leaf",
  "avatar-09-mint",
  "avatar-10-teal",
  "avatar-11-cyan",
  "avatar-12-ocean",
  "avatar-13-royal",
  "avatar-14-indigo",
  "avatar-15-violet",
  "avatar-16-lavender",
  "avatar-17-rose",
  "avatar-18-berry",
  "avatar-19-slate",
  "avatar-20-midnight",
] as const;

/** FNV-1a over `zrzur-default-v1:<id>`, as the app (sampleAvatars.ts) */
export function defaultAvatarIndex(id: string): number {
  let hash = 2166136261;
  for (const byte of new TextEncoder().encode(`zrzur-default-v1:${id}`)) {
    hash ^= byte;
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  return hash % AVATARS.length;
}

export function defaultAvatar(id: string): string {
  return `/avatars/${AVATARS[defaultAvatarIndex(id)]}.svg`;
}
