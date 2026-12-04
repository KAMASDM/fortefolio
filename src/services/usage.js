// Product usage events: which feature was used and when. Deliberately tiny.
// An event is { type, at, path? } under usageEvents/{uid}; it never carries
// resume content, free text, or anything about the person beyond their uid.
// Everything here is fire-and-forget and must never break the app.

import { push, ref, serverTimestamp, set, update } from "firebase/database";
import { auth, database } from "../firebaseConfig";

// Keep in step with database.rules.json and netlify/functions/admin-lib.js.
export const EVENT_TYPES = [
  "session_start",
  "resume_created",
  "resume_opened",
  "resume_deleted",
  "resume_duplicated",
  "preview_opened",
  "export_pdf",
  "export_docx",
  "export_print",
  "resume_published",
  "resume_unpublished",
  "ai_used",
  "coach_fix_applied",
  "template_changed",
  "import_used",
  "backup_downloaded",
  "app_installed",
  "jobs_searched",
  "job_apply_clicked",
  "job_saved",
  "employer_registered",
  "job_posted",
  "job_applied",
];

const SECOND = 1000;
const DEFAULT_THROTTLE = 5 * SECOND;
// The same event inside this window is counted once.
const THROTTLE = {
  session_start: 30 * 60 * SECOND,
  resume_opened: 60 * SECOND,
  preview_opened: 60 * SECOND,
  template_changed: 30 * SECOND,
  coach_fix_applied: 10 * SECOND,
  jobs_searched: 20 * SECOND,
};
const ACTIVE_BUMP_MS = 5 * 60 * SECOND;
const MAX_EVENTS_PER_VISIT = 200;
const SESSION_KEY = "usage.sessionAt";

const lastSent = new Map();
let lastActiveBump = 0;
let sent = 0;

// Only the first path segment, so resume ids never reach the log.
const routeOf = () => {
  const segment = (window.location.pathname.split("/")[1] || "").toLowerCase();
  return /^[a-z-]{1,40}$/.test(segment) ? `/${segment}` : "/";
};

const sessionRecently = (now) => {
  try {
    const at = Number(window.sessionStorage.getItem(SESSION_KEY));
    if (at && now - at < THROTTLE.session_start) return true;
    window.sessionStorage.setItem(SESSION_KEY, String(now));
  } catch {
    // Storage blocked: the in-memory throttle below still applies.
  }
  return false;
};

/** Records that a feature was used. Safe to call anywhere; never throws. */
export const track = (type) => {
  try {
    const uid = auth?.currentUser?.uid;
    if (!uid || !EVENT_TYPES.includes(type) || typeof window === "undefined") return;
    const now = Date.now();
    const wait = THROTTLE[type] ?? DEFAULT_THROTTLE;
    const key = `${uid}:${type}`;
    if (now - (lastSent.get(key) || 0) < wait) return;
    if (type === "session_start" && sessionRecently(now)) {
      lastSent.set(key, now);
      return;
    }
    if (sent >= MAX_EVENTS_PER_VISIT) return;
    lastSent.set(key, now);
    sent += 1;

    set(push(ref(database, `usageEvents/${uid}`)), {
      type,
      at: serverTimestamp(),
      path: routeOf(),
    }).catch(() => {});

    if (now - lastActiveBump >= ACTIVE_BUMP_MS) {
      lastActiveBump = now;
      update(ref(database, `users/${uid}/profile`), {
        lastActiveAt: serverTimestamp(),
      }).catch(() => {});
    }
  } catch {
    // Usage tracking is best effort.
  }
};
