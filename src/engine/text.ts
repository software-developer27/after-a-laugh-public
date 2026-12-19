/** Replace {name} placeholders. Unknown placeholders are left as they are. */
export function fmt(s: string, vars: Record<string, string | number | undefined>): string {
  return s.replace(/\{(\w+)\}/g, (m, k: string) => (vars[k] === undefined ? m : String(vars[k])));
}

/** A person's own words inside one of our sentences: without the full stop at the end, so "the club., on Monday" cannot happen. */
export function inline(s: string): string {
  return s.trim().replace(/[\s.]+$/, '');
}

export function cap(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
