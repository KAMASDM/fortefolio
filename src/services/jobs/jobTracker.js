// Saved and applied jobs. Kept in this browser's storage, per account, so
// nothing about a person's job hunt is stored on the server.

const KEY = (uid) => `jobs.tracker.${uid}`;
const MAX_ENTRIES = 200;
const FIELDS = [
  "id",
  "title",
  "company",
  "location",
  "url",
  "postedAt",
  "type",
  "salaryMin",
  "salaryMax",
  "salaryCurrency",
  "salaryPeriod",
  "remote",
];

export const STATUSES = ["saved", "applied"];

/** { [jobId]: { status, at, job } }, newest first when listed. */
export const readTracker = (uid) => {
  if (!uid || typeof window === "undefined") return {};
  try {
    const stored = JSON.parse(window.localStorage.getItem(KEY(uid)) || "{}");
    if (!stored || typeof stored !== "object" || Array.isArray(stored)) return {};
    return Object.fromEntries(
      Object.entries(stored).filter(
        ([, entry]) =>
          entry &&
          STATUSES.includes(entry.status) &&
          entry.job &&
          typeof entry.job.title === "string" &&
          /^https?:\/\//.test(entry.job.url || ""),
      ),
    );
  } catch {
    return {};
  }
};

const write = (uid, tracker) => {
  const kept = Object.fromEntries(
    Object.entries(tracker)
      .sort((a, b) => (b[1].at || 0) - (a[1].at || 0))
      .slice(0, MAX_ENTRIES),
  );
  try {
    window.localStorage.setItem(KEY(uid), JSON.stringify(kept));
  } catch {
    // Storage full or blocked: the list still works for this visit.
  }
  return kept;
};

/** Sets a job's status, or removes it with `status = null`. Returns the new tracker. */
export const setJobStatus = (uid, job, status, now = Date.now()) => {
  const tracker = { ...readTracker(uid) };
  if (!status) delete tracker[job.id];
  else if (STATUSES.includes(status)) {
    tracker[job.id] = {
      status,
      at: now,
      job: Object.fromEntries(FIELDS.map((field) => [field, job[field] ?? null])),
    };
  }
  return write(uid, tracker);
};

export const listTracked = (tracker, status) =>
  Object.values(tracker)
    .filter((entry) => entry.status === status)
    .sort((a, b) => (b.at || 0) - (a.at || 0));
