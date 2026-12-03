/**
 * Keys a piece of source code writes with localStorage/sessionStorage
 * `setItem`, sorted and de-duplicated. A key held in a variable is resolved
 * from a `NAME = "value"` assignment in the same source; anything it can't
 * resolve throws, so a new storage key can't slip past the privacy-page check.
 */
export function storageKeysWritten(source: string): string[] {
  const keys = new Set<string>();
  const call = /\.setItem\(\s*(?:(["'])([^"']+)\1|([A-Za-z_$][\w$]*))/g;
  for (const match of source.matchAll(call)) {
    const [, , literal, identifier] = match;
    if (literal) {
      keys.add(literal);
      continue;
    }
    const assignment = new RegExp(`\\b${identifier}\\s*=\\s*(["'])([^"']+)\\1`).exec(source);
    if (!assignment) {
      throw new Error(`Cannot resolve storage key "${identifier}"`);
    }
    keys.add(assignment[2]);
  }
  return [...keys].sort();
}
