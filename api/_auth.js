// The instructor PIN, checked the same way everywhere.
//
// A file in api/ that starts with an underscore is not a route; Vercel skips
// those. instructor-auth.js compares a PIN so the dashboard can open, and any
// route that does something on my behalf, like minting an upload link, needs
// the same compare. One copy, so the two cannot drift.

export function pinMatches(pin) {
  const expected = process.env.INSTRUCTOR_PIN;
  if (!expected || !pin) return false;
  // Constant-time compare, so the response time says nothing about how much of
  // the PIN was right.
  const a = Buffer.from(String(pin));
  const b = Buffer.from(String(expected));
  let same = a.length === b.length;
  const len = Math.max(a.length, b.length);
  for (let i = 0; i < len; i++) {
    if ((a[i] || 0) !== (b[i] || 0)) same = false;
  }
  return same;
}

// Who is asking: the PIN in the body, or a Supabase session in the bearer
// header whose email teaches. The instructor signs in the way a student does
// now, so a route that used to want the PIN takes either.
import { SUPABASE_URL, serviceHeaders } from "./_supabase.js";
import { isInstructorEmail } from "../src/instructors.js";
import { memo, forget } from "./_cache.js";

export async function callerAllowed(req, body) {
  if (pinMatches(body?.pin)) return true;
  return isInstructorEmail(await callerEmail(req));
}

// Whose session is in the bearer header, as a lowercased email, or nothing.
// A route that opens to a class's students, not only to me, asks this and
// checks the roster itself.
export async function callerEmail(req) {
  const auth = req.headers?.authorization || req.headers?.Authorization || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!token) return "";
  // A token that checked out is good for five minutes here, so a page that
  // asks every few seconds does not ask Supabase auth every time. A token that
  // failed is never kept.
  const key = "who:" + token;
  try {
    const email = await memo(key, 5 * 60 * 1000, async () => {
      const r = await fetch(SUPABASE_URL + "/auth/v1/user", { headers: { ...serviceHeaders(), Authorization: "Bearer " + token } });
      if (!r.ok) return "";
      const user = await r.json();
      return String(user?.email || "").trim().toLowerCase();
    });
    if (!email) forget(key);
    return email;
  } catch { return ""; }
}

export function readBody(req) {
  let body = req.body;
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch { return null; }
  }
  return body && typeof body === "object" ? body : null;
}
