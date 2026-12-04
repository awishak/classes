// A short memory inside one running function, so a page that asks the same
// thing every few seconds does not send every ask to Supabase.
//
// 2026-12-04: the database (Nano) ran out of memory twice in one morning. The
// builder polls /api/exhibit every few seconds for each student, and each poll
// made about a dozen Supabase calls: the token check, the roster, the teams
// file, the topics, the state, the feedback files. All of those change rarely.
// This keeps each answer for a short time and shares one in-flight ask between
// callers. It is per instance, so another instance may be a little behind; the
// times below are how far behind a student's page can be.
//
// A file in api/ that starts with an underscore is not a route.

const kept = new Map();   // key -> { at, value } or { wait }
const MAX = 2000;

export async function memo(key, ms, fn) {
  const now = Date.now();
  const hit = kept.get(key);
  if (hit && hit.wait) return hit.wait;
  if (hit && now - hit.at < ms) return hit.value;
  const wait = (async () => {
    try {
      const value = await fn();
      if (kept.size > MAX) kept.clear();
      kept.set(key, { at: Date.now(), value });
      return value;
    } catch (e) { kept.delete(key); throw e; }
  })();
  kept.set(key, { wait });
  return wait;
}

// Drop what is kept under a key, or under every key that starts with it.
export function forget(start) {
  for (const k of kept.keys()) if (k === start || k.startsWith(start)) kept.delete(k);
}
