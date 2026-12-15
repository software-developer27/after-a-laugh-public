// Schema upgrades. Version 1 is the first version; upgrade(from) exists so later versions can add steps.
import { SCHEMA_VERSION } from './schema';

/** Returns the data in the current schema, or null if it cannot be upgraded. */
export function upgrade(data: Record<string, unknown>, from: number): Record<string, unknown> | null {
  if (!Number.isInteger(from) || from < 1 || from > SCHEMA_VERSION) return null;
  let d = { ...data };
  // if (from < 2) d = v1ToV2(d);   <- future steps go here, in order
  d = { ...d, schemaVersion: SCHEMA_VERSION };
  return d;
}
