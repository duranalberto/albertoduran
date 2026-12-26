/**
 * True the first time a key is seen in this window. The router can run a page's
 * inline script again after a client-side navigation, so a flag inside the
 * module does not survive.
 */
export function firstRun(key: string): boolean {
  const host = window as Window & { __firstRun?: Set<string> };
  const seen = (host.__firstRun ??= new Set());
  if (seen.has(key)) return false;
  seen.add(key);
  return true;
}
