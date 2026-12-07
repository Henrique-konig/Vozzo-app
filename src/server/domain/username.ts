export const USERNAME_RE = /^[a-z0-9_]{3,20}$/;

/** Slug base from a name/email: lowercase ascii, [a-z0-9_], 3–15 chars. */
export function usernameBase(source: string): string {
  const slug = source
    .split("@")[0]
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 15);
  return slug.length >= 3 ? slug : `user_${slug}`.slice(0, 15);
}
