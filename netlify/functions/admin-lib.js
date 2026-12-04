// Pure helpers for the admin function: who is an admin, input validation and
// the single-pass aggregation behind the overview. Nothing here touches
// Firebase, so it is unit-tested directly (tests/admin-function.test.js).

const DAY = 24 * 60 * 60 * 1000;

const EVENT_TYPES = [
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

const BLOG_CATEGORIES = [
  "resume-basics",
  "resume-sections",
  "ats-and-formatting",
  "cover-letters",
  "career-situations",
  "job-search",
  "interviews",
  "linkedin-and-branding",
];

const LIMITS = {
  title: 120,
  description: 200,
  body: 60000,
  tag: 40,
  tags: 12,
  slug: 80,
  announcementText: 160,
  announcementHref: 300,
};

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
// Realtime Database keys may not contain these characters.
const SAFE_KEY = /^[^.#$/[\]\s]{1,128}$/;

const fail = (message, statusCode = 400, code = "INVALID_REQUEST") => {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.code = code;
  error.expose = true;
  return error;
};

// ---------------------------------------------------------------- admins

const parseAdminEmails = (value) =>
  new Set(
    String(value || "")
      .split(",")
      .map((email) => email.trim().toLowerCase())
      .filter((email) => email.includes("@")),
  );

const isAllowlistedEmail = (email, allowlist) =>
  Boolean(email) && allowlist.has(String(email).trim().toLowerCase());

/**
 * Decides whether a verified ID token belongs to an admin.
 * `via` is "claim" when the token already carries the custom claim, and
 * "allowlist" when a verified email matches ADMIN_EMAILS (the caller then
 * stores the claim so database rules recognise the account too).
 */
const resolveAdmin = (token, adminEmails) => {
  const allowlist =
    adminEmails instanceof Set ? adminEmails : parseAdminEmails(adminEmails);
  if (!token || !token.uid) return { isAdmin: false, via: null };
  const allowlisted =
    token.email_verified === true && isAllowlistedEmail(token.email, allowlist);
  if (token.admin === true)
    return { isAdmin: true, via: "claim", allowlisted };
  if (allowlisted) return { isAdmin: true, via: "allowlist", allowlisted };
  return { isAdmin: false, via: null, allowlisted: false };
};

const maskEmail = (email) => {
  const [name, domain] = String(email || "").split("@");
  if (!domain) return "";
  return `${name.slice(0, 1)}***@${domain}`;
};

// ------------------------------------------------------------ validation

const text = (value, max) =>
  typeof value === "string" ? value.trim().slice(0, max + 1) : "";

const assertKey = (value, label = "id") => {
  if (typeof value !== "string" || !SAFE_KEY.test(value))
    throw fail(`A valid ${label} is required.`);
  return value;
};

const slugify = (value) =>
  String(value || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, LIMITS.slug)
    .replace(/-+$/g, "");

const assertSlug = (value) => {
  if (
    typeof value !== "string" ||
    value.length > LIMITS.slug ||
    !SLUG_PATTERN.test(value)
  )
    throw fail(
      "The web address can only use lowercase letters, numbers and hyphens.",
    );
  return value;
};

const readMinutes = (body) =>
  Math.max(1, Math.round(String(body || "").split(/\s+/).filter(Boolean).length / 220));

/**
 * Cleans a blog post sent by the panel. `strict` is used when publishing,
 * where every public field must be present; drafts may be incomplete.
 */
const validatePost = (input, { strict = false } = {}) => {
  const source = input && typeof input === "object" ? input : {};
  const title = text(source.title, LIMITS.title);
  const description = text(source.description, LIMITS.description);
  const body = typeof source.body === "string" ? source.body : "";
  const category = text(source.category, 60);
  const tags = Array.isArray(source.tags)
    ? [
        ...new Set(
          source.tags
            .filter((tag) => typeof tag === "string")
            .map((tag) => tag.trim().slice(0, LIMITS.tag))
            .filter(Boolean),
        ),
      ].slice(0, LIMITS.tags)
    : [];

  if (!title) throw fail("Add a title.");
  if (title.length > LIMITS.title)
    throw fail(`Keep the title to ${LIMITS.title} characters.`);
  if (description.length > LIMITS.description)
    throw fail(`Keep the description to ${LIMITS.description} characters.`);
  if (body.length > LIMITS.body)
    throw fail(`Keep the article under ${LIMITS.body} characters.`);
  if (category && !BLOG_CATEGORIES.includes(category))
    throw fail("Choose one of the listed categories.");
  if (strict) {
    if (!description) throw fail("Add a description before publishing.");
    if (!body.trim()) throw fail("Write the article before publishing.");
    if (!category) throw fail("Choose a category before publishing.");
  }

  return {
    title,
    description,
    body,
    ...(category ? { category } : {}),
    ...(tags.length ? { tags } : {}),
    readMinutes: readMinutes(body),
  };
};

const validateAnnouncement = (input) => {
  const source = input && typeof input === "object" ? input : {};
  const enabled = source.enabled === true;
  const message = text(source.text, LIMITS.announcementText);
  const href = text(source.href, LIMITS.announcementHref);

  if (message.length > LIMITS.announcementText)
    throw fail(`Keep the announcement to ${LIMITS.announcementText} characters.`);
  if (enabled && !message)
    throw fail("Write the announcement before turning it on.");
  if (href) {
    if (href.length > LIMITS.announcementHref)
      throw fail(`Keep the link to ${LIMITS.announcementHref} characters.`);
    const internal = href.startsWith("/") && !href.startsWith("//");
    if (!internal && !href.startsWith("https://"))
      throw fail('The link must start with "/" or "https://".');
    if (/[\s<>"']/.test(href)) throw fail("The link contains characters that are not allowed.");
  }
  return { enabled, text: message, ...(href ? { href } : {}) };
};

// ----------------------------------------------------------- aggregation

/** Resume metadata an admin may see. Never includes resumeData. */
const stripResume = (id, record) => {
  const metadata = (record && record.metadata) || {};
  return {
    id,
    title: typeof metadata.title === "string" ? metadata.title.slice(0, 200) : "Untitled",
    lastModified: Number(metadata.lastModified) || null,
    createdAt: Number(metadata.createdAt) || null,
    shared: metadata.shared === true,
  };
};

/**
 * Flattens `usageEvents/{uid}/{pushId}` once. Returns the events of the last
 * `days` days, newest first, and each user's most recent event time.
 */
const flattenEvents = (tree, { now = Date.now(), days = 30 } = {}) => {
  const since = now - days * DAY;
  const events = [];
  const lastEventAt = {};
  let total = 0;
  Object.entries(tree || {}).forEach(([uid, records]) => {
    Object.entries(records || {}).forEach(([id, event]) => {
      const at = Number(event && event.at);
      if (!at || !EVENT_TYPES.includes(event.type)) return;
      total += 1;
      if (!lastEventAt[uid] || at > lastEventAt[uid]) lastEventAt[uid] = at;
      if (at >= since)
        events.push({
          id,
          uid,
          type: event.type,
          at,
          ...(typeof event.path === "string" ? { path: event.path.slice(0, 80) } : {}),
        });
    });
  });
  events.sort((a, b) => b.at - a.at);
  return { events, lastEventAt, total };
};

const localDay = (ms, tzOffsetMinutes) =>
  new Date(ms - tzOffsetMinutes * 60000).toISOString().slice(0, 10);
const localHour = (ms, tzOffsetMinutes) =>
  new Date(ms - tzOffsetMinutes * 60000).getUTCHours();

const clampTz = (value) => {
  const minutes = Number(value);
  if (!Number.isFinite(minutes)) return 0;
  return Math.max(-14 * 60, Math.min(14 * 60, Math.round(minutes)));
};

const lastActiveOf = (user, lastEventAt = {}) =>
  Math.max(
    Number(user.lastSignIn) || 0,
    Number(user.lastRefresh) || 0,
    Number(lastEventAt[user.uid]) || 0,
  ) || null;

/**
 * Builds the overview in one pass over users and one over events.
 * `users`: [{ uid, createdAt, lastSignIn, lastRefresh, disabled }]
 * `events`: output of flattenEvents (last 30 days)
 * `index`: { [uid]: { n: resumeCount, pub: { [resumeId]: {...} } } }
 * `tzOffsetMinutes`: Date#getTimezoneOffset() of the admin's browser, so
 * days and hours are bucketed in the admin's local time.
 */
const aggregateOverview = ({
  users = [],
  events = [],
  lastEventAt = {},
  index = {},
  now = Date.now(),
  tzOffsetMinutes = 0,
}) => {
  const tz = clampTz(tzOffsetMinutes);
  const days = [];
  for (let i = 29; i >= 0; i -= 1) days.push(localDay(now - i * DAY, tz));
  const dayIndex = new Map(days.map((day, i) => [day, i]));
  const signupsPerDay = days.map((date) => ({ date, count: 0 }));
  const eventsPerDay = days.map((date) => ({ date, count: 0, users: 0 }));
  const activeUsersPerDay = days.map(() => new Set());

  const totals = {
    users: users.length,
    disabledUsers: 0,
    newUsers7: 0,
    newUsers30: 0,
    active1: 0,
    active7: 0,
    active30: 0,
    resumes: 0,
    publishedResumes: 0,
    usersWithResumes: 0,
    events30: events.length,
  };

  users.forEach((user) => {
    if (user.disabled) totals.disabledUsers += 1;
    const created = Number(user.createdAt) || 0;
    if (created) {
      if (now - created <= 7 * DAY) totals.newUsers7 += 1;
      if (now - created <= 30 * DAY) totals.newUsers30 += 1;
      const slot = dayIndex.get(localDay(created, tz));
      if (slot !== undefined) signupsPerDay[slot].count += 1;
    }
    const active = lastActiveOf(user, lastEventAt);
    if (active) {
      if (now - active <= DAY) totals.active1 += 1;
      if (now - active <= 7 * DAY) totals.active7 += 1;
      if (now - active <= 30 * DAY) totals.active30 += 1;
    }
    const entry = index[user.uid];
    if (entry) {
      const count = Number(entry.n) || 0;
      totals.resumes += count;
      if (count > 0) totals.usersWithResumes += 1;
      totals.publishedResumes += Object.keys(entry.pub || {}).length;
    }
  });

  const byType = Object.fromEntries(EVENT_TYPES.map((type) => [type, 0]));
  const hours = Array.from({ length: 24 }, (_, hour) => ({ hour, count: 0 }));
  events.forEach((event) => {
    byType[event.type] += 1;
    hours[localHour(event.at, tz)].count += 1;
    const slot = dayIndex.get(localDay(event.at, tz));
    if (slot !== undefined) {
      eventsPerDay[slot].count += 1;
      activeUsersPerDay[slot].add(event.uid);
    }
  });
  eventsPerDay.forEach((day, i) => {
    day.users = activeUsersPerDay[i].size;
  });

  return {
    generatedAt: now,
    totals,
    signupsPerDay,
    eventsPerDay,
    eventsByType: EVENT_TYPES.map((type) => ({ type, count: byType[type] }))
      .filter((entry) => entry.count > 0)
      .sort((a, b) => b.count - a.count),
    busiestHours: hours,
  };
};

const USER_SORTS = {
  newest: (a, b) => (b.createdAt || 0) - (a.createdAt || 0),
  active: (a, b) => (b.lastActive || 0) - (a.lastActive || 0),
  resumes: (a, b) => (b.resumeCount || 0) - (a.resumeCount || 0),
  name: (a, b) =>
    String(a.name || a.email || "").localeCompare(String(b.name || b.email || "")),
};

/** Search, sort and page the user list. `rows` are already admin-safe. */
const pageUsers = (rows, { query = "", sort = "newest", offset = 0, limit = 25 } = {}) => {
  const needle = String(query || "").trim().toLowerCase().slice(0, 100);
  const matched = needle
    ? rows.filter(
        (row) =>
          String(row.email || "").toLowerCase().includes(needle) ||
          String(row.name || "").toLowerCase().includes(needle) ||
          row.uid === query,
      )
    : rows.slice();
  matched.sort(USER_SORTS[sort] || USER_SORTS.newest);
  const size = Math.max(1, Math.min(100, Number(limit) || 25));
  const start = Math.max(0, Number(offset) || 0);
  const page = matched.slice(start, start + size);
  return {
    users: page,
    total: matched.length,
    nextOffset: start + size < matched.length ? start + size : null,
  };
};

module.exports = {
  BLOG_CATEGORIES,
  DAY,
  EVENT_TYPES,
  LIMITS,
  aggregateOverview,
  assertKey,
  assertSlug,
  clampTz,
  fail,
  flattenEvents,
  isAllowlistedEmail,
  lastActiveOf,
  maskEmail,
  pageUsers,
  parseAdminEmails,
  readMinutes,
  resolveAdmin,
  slugify,
  stripResume,
  validateAnnouncement,
  validatePost,
};
