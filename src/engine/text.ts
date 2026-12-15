/** Replace {name} placeholders. Unknown placeholders are left as they are. */
export function fmt(s: string, vars: Record<string, string | number | undefined>): string {
  return s.replace(/\{(\w+)\}/g, (m, k: string) => (vars[k] === undefined ? m : String(vars[k])));
}

export function cap(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
