// Stands in for adminService, usage and announcement in browser tests, so the
// admin panel can be exercised without Firebase or the Netlify function.
// `localStorage["mock.admin"] = "1"` makes the test user an admin.

const DAY = 86400000;
const NOW = Date.now();
const isAdmin = () => window.localStorage.getItem("mock.admin") === "1";

export const FUNCTIONS_OFFLINE_MESSAGE =
  "Admin tools need the server functions. Start the app with `npx netlify dev`.";
export class AdminError extends Error {
  constructor(message, { status = 0, code = "" } = {}) {
    super(message);
    this.name = "AdminError";
    this.status = status;
    this.code = code;
  }
}

const reply = async (work) => {
  await new Promise((resolve) => setTimeout(resolve, 20));
  if (window.localStorage.getItem("mock.adminOffline") === "1")
    throw new AdminError(FUNCTIONS_OFFLINE_MESSAGE, { status: 503, code: "FUNCTIONS_OFFLINE" });
  if (!isAdmin())
    throw new AdminError("You don't have access to the admin panel.", { status: 403, code: "NOT_ADMIN" });
  return structuredClone(work());
};

// ---- deterministic sample data
const NAMES = ["Priya Shah", "Daniel Okafor", "Mei Tanaka", "Lucas Martin", "Aisha Khan", "Tom Becker", "Sofia Rossi", "Noah Williams", "Fatima Ali", "Ethan Brown", "Chloe Dubois", "Arjun Mehta"];
const TYPES = ["session_start", "resume_opened", "resume_created", "preview_opened", "export_pdf", "ai_used", "template_changed", "coach_fix_applied", "export_docx", "resume_published", "import_used", "backup_downloaded"];
const rand = (seed) => {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
};

const users = [
  { uid: "test-user", email: "alex@example.com", name: "Alex Morgan", photo: "", createdAt: NOW - 200 * DAY, lastSignIn: NOW - 3600000, lastActive: NOW - 60000, resumeCount: 3, publishedCount: 1, disabled: false, isAdmin: true },
  ...Array.from({ length: 47 }, (_, i) => {
    const name = `${NAMES[i % NAMES.length]}${i >= NAMES.length ? ` ${Math.floor(i / NAMES.length) + 1}` : ""}`;
    const created = NOW - Math.floor(rand(i + 1) * 120) * DAY - 3600000;
    return {
      uid: `user-${i + 1}`,
      email: `${name.toLowerCase().replace(/[^a-z0-9]+/g, ".")}@example.com`,
      name,
      photo: "",
      createdAt: created,
      lastSignIn: Math.min(NOW - 7200000, created + Math.floor(rand(i + 50) * 30) * DAY),
      lastActive: Math.min(NOW - 600000 * (i + 1), created + Math.floor(rand(i + 90) * 60) * DAY),
      resumeCount: Math.floor(rand(i + 7) * 4),
      publishedCount: i % 9 === 0 ? 1 : 0,
      disabled: i === 5,
      isAdmin: false,
    };
  }),
];

const events = Array.from({ length: 420 }, (_, i) => {
  const owner = users[Math.floor(rand(i + 300) * users.length)];
  const day = Math.floor(rand(i + 11) ** 1.6 * 30);
  const hour = [9, 10, 11, 14, 15, 19, 20, 21, 21, 22][Math.floor(rand(i + 23) * 10)];
  const at = new Date(NOW - day * DAY);
  at.setHours(hour, Math.floor(rand(i + 5) * 60), 0, 0);
  return { id: `e${i}`, uid: owner.uid, type: TYPES[Math.floor(rand(i + 77) ** 1.5 * TYPES.length)], at: Math.min(at.getTime(), NOW - 60000 * (i + 1)), path: "/resume" };
}).sort((a, b) => b.at - a.at);

const published = users
  .filter((user) => user.publishedCount)
  .map((user, i) => ({ uid: user.uid, resumeId: `resume-${i + 1}`, title: `${user.name.split(" ")[0]}'s resume`, publishedAt: NOW - (i + 1) * 3 * DAY, ownerEmail: user.email, ownerName: user.name }));

const audit = [
  { id: "a1", adminUid: "test-user", adminEmail: "alex@example.com", action: "admins.bootstrap", target: "test-user", detail: "from ADMIN_EMAILS", at: NOW - 20 * DAY },
];
const record = (action, target, detail = "") =>
  audit.unshift({ id: `a${audit.length + 1}`, adminUid: "test-user", adminEmail: "alex@example.com", action, target, detail, at: Date.now() });

const admins = [{ uid: "test-user", email: "alex@example.com", name: "Alex Morgan", photo: "", locked: true, isSelf: true }];

const ANNOUNCEMENT_KEY = "mock.announcement";
const content = {
  drafts: {
    "five-questions-to-ask-your-interviewer": {
      title: "Five Questions to Ask Your Interviewer",
      description: "Good questions show preparation. These five work in almost any interview.",
      body: "Asking questions is part of the interview.\n\n## Start with the role\n\n- What does a good first 90 days look like?\n- How is success measured?\n\n> Ask what you **actually** want to know.",
      category: "interviews",
      tags: ["interviews"],
      status: "draft",
      updatedAt: NOW - 2 * DAY,
    },
  },
  published: {},
  overrides: {},
  get announcement() {
    try {
      return JSON.parse(window.localStorage.getItem(ANNOUNCEMENT_KEY));
    } catch {
      return null;
    }
  },
};

const dayKey = (ms) => {
  const date = new Date(ms);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};

const overview = () => {
  const days = Array.from({ length: 30 }, (_, i) => dayKey(NOW - (29 - i) * DAY));
  const within = (ms, n) => NOW - ms <= n * DAY;
  const byType = {};
  events.forEach((event) => (byType[event.type] = (byType[event.type] || 0) + 1));
  return {
    generatedAt: NOW,
    cachedAt: NOW,
    indexing: { pending: 0 },
    totals: {
      users: users.length,
      disabledUsers: users.filter((user) => user.disabled).length,
      newUsers7: users.filter((user) => within(user.createdAt, 7)).length,
      newUsers30: users.filter((user) => within(user.createdAt, 30)).length,
      active1: users.filter((user) => within(user.lastActive, 1)).length,
      active7: users.filter((user) => within(user.lastActive, 7)).length,
      active30: users.filter((user) => within(user.lastActive, 30)).length,
      resumes: users.reduce((sum, user) => sum + user.resumeCount, 0),
      publishedResumes: published.length,
      usersWithResumes: users.filter((user) => user.resumeCount).length,
      events30: events.length,
    },
    signupsPerDay: days.map((date) => ({ date, count: users.filter((user) => dayKey(user.createdAt) === date).length })),
    eventsPerDay: days.map((date) => {
      const day = events.filter((event) => dayKey(event.at) === date);
      return { date, count: day.length, users: new Set(day.map((event) => event.uid)).size };
    }),
    eventsByType: Object.entries(byType).map(([type, count]) => ({ type, count })).sort((a, b) => b.count - a.count),
    busiestHours: Array.from({ length: 24 }, (_, hour) => ({ hour, count: events.filter((event) => new Date(event.at).getHours() === hour).length })),
  };
};

export const whoAmI = async () => {
  await new Promise((resolve) => setTimeout(resolve, 20));
  if (window.localStorage.getItem("mock.adminOffline") === "1")
    throw new AdminError(FUNCTIONS_OFFLINE_MESSAGE, { status: 503, code: "FUNCTIONS_OFFLINE" });
  return isAdmin() ? { isAdmin: true, uid: "test-user", email: "alex@example.com", via: "claim", refreshToken: false } : { isAdmin: false };
};
export const getOverview = () => reply(overview);
export const listUsers = ({ query = "", sort = "newest", offset = 0, limit = 25 } = {}) =>
  reply(() => {
    const needle = query.trim().toLowerCase();
    const rows = users.filter((user) => !needle || user.email.includes(needle) || user.name.toLowerCase().includes(needle));
    const sorts = {
      newest: (a, b) => b.createdAt - a.createdAt,
      active: (a, b) => b.lastActive - a.lastActive,
      resumes: (a, b) => b.resumeCount - a.resumeCount,
      name: (a, b) => a.name.localeCompare(b.name),
    };
    rows.sort(sorts[sort] || sorts.newest);
    return { users: rows.slice(offset, offset + limit), total: rows.length, nextOffset: offset + limit < rows.length ? offset + limit : null, indexing: { pending: 0 } };
  });
const find = (uid) => {
  const user = users.find((entry) => entry.uid === uid);
  if (!user) throw new AdminError("That account no longer exists.", { status: 404 });
  return user;
};
export const getUser = (uid) =>
  reply(() => {
    const user = find(uid);
    return {
      user: { ...user, isSelf: uid === "test-user" },
      resumes: Array.from({ length: user.resumeCount }, (_, i) => ({ id: `r${i}`, title: ["Product Designer CV", "Graduate resume", "Marketing resume", "Short version"][i], lastModified: user.lastActive - i * DAY, createdAt: user.createdAt, shared: i === 0 && user.publishedCount > 0, published: i === 0 && user.publishedCount > 0 })),
      events: events.filter((event) => event.uid === uid).slice(0, 100),
    };
  });
export const setUserDisabled = (uid, disabled) =>
  reply(() => {
    find(uid).disabled = disabled;
    record(disabled ? "users.disable" : "users.enable", uid, find(uid).email);
    return { uid, disabled };
  });
export const deleteUser = (uid, confirmEmail) =>
  reply(() => {
    const user = find(uid);
    if (String(confirmEmail).trim().toLowerCase() !== user.email)
      throw new AdminError("Type the account's email address exactly to confirm.", { status: 400 });
    users.splice(users.indexOf(user), 1);
    record("users.delete", uid, `${user.email[0]}***@example.com`);
    return { uid, deleted: true };
  });
export const listPublished = () => reply(() => ({ items: published, indexing: { pending: 0 } }));
export const takedownPublished = (uid, resumeId) =>
  reply(() => {
    const index = published.findIndex((item) => item.uid === uid && item.resumeId === resumeId);
    if (index >= 0) published.splice(index, 1);
    record("published.takedown", `${uid}/${resumeId}`);
    return { uid, resumeId, removed: true };
  });
export const listAdmins = () => reply(() => ({ admins }));
export const grantAdmin = (email) =>
  reply(() => {
    const user = users.find((entry) => entry.email === String(email).toLowerCase());
    if (!user)
      throw new AdminError("No account uses that email yet. Ask them to sign in to the app once, then try again.", { status: 404 });
    user.isAdmin = true;
    if (!admins.some((admin) => admin.uid === user.uid))
      admins.push({ uid: user.uid, email: user.email, name: user.name, photo: "", locked: false, isSelf: false });
    record("admins.grant", user.uid, user.email);
    return { uid: user.uid, email: user.email };
  });
export const revokeAdmin = (uid) =>
  reply(() => {
    const index = admins.findIndex((admin) => admin.uid === uid);
    if (index >= 0) admins.splice(index, 1);
    find(uid).isAdmin = false;
    record("admins.revoke", uid, find(uid).email);
    return { uid };
  });
export const getRecentActivity = ({ limit = 100, type = "" } = {}) =>
  reply(() => ({
    events: events
      .filter((event) => !type || event.type === type)
      .slice(0, limit)
      .map((event) => ({ ...event, email: find(event.uid).email, name: find(event.uid).name, photo: "" })),
    total: events.length,
  }));
export const getAuditLog = () => reply(() => ({ entries: audit }));
export const getHealth = () =>
  reply(() => ({ function: true, adminEmailsConfigured: true, serviceAccountConfigured: true, databaseUrlConfigured: true, aiConfigured: true, database: true, eventsStored: events.length + 310, eventRetentionDays: 90, serverTime: Date.now() }));
export const pruneEvents = () => reply(() => (record("events.prune", "usageEvents", "310 removed"), { removed: 310 }));

export const getContent = () =>
  reply(() => ({ drafts: content.drafts, published: content.published, overrides: content.overrides, announcement: content.announcement }));
export const saveDraft = ({ slug, previousSlug, post }) =>
  reply(() => {
    const before = content.drafts[previousSlug || slug] || {};
    if (previousSlug && previousSlug !== slug) delete content.drafts[previousSlug];
    content.drafts[slug] = { ...post, status: "draft", updatedAt: Date.now(), ...(before.publishedAt ? { publishedAt: before.publishedAt } : {}) };
    record("content.saveDraft", slug);
    return { slug, draft: content.drafts[slug] };
  });
export const publishPost = (slug) =>
  reply(() => {
    const { status: _status, ...post } = content.drafts[slug];
    const publishedAt = post.publishedAt || Date.now();
    content.published[slug] = { ...post, publishedAt, updatedAt: Date.now() };
    content.drafts[slug] = { ...post, status: "draft", publishedAt, updatedAt: content.published[slug].updatedAt };
    record("content.publish", slug);
    return { slug, published: content.published[slug] };
  });
export const unpublishPost = (slug) =>
  reply(() => {
    delete content.published[slug];
    record("content.unpublish", slug);
    return { slug };
  });
export const deletePost = (slug) =>
  reply(() => {
    delete content.published[slug];
    delete content.drafts[slug];
    record("content.delete", slug);
    return { slug };
  });
export const setBlogOverride = (slug, { hidden, featured }) =>
  reply(() => {
    if (hidden || featured) content.overrides[slug] = { hidden: Boolean(hidden), featured: Boolean(featured) };
    else delete content.overrides[slug];
    record("content.setOverride", slug);
    return { slug, hidden, featured };
  });

// ---- announcement (public read in the real app)
const announcementListeners = new Set();
export const safeAnnouncementHref = (href) =>
  typeof href === "string" && ((href.startsWith("/") && !href.startsWith("//")) || href.startsWith("https://")) ? href : "";
export const normalizeAnnouncement = (value) =>
  value && value.enabled === true && value.text
    ? { text: value.text, href: safeAnnouncementHref(value.href), updatedAt: value.updatedAt || 0 }
    : null;
export const subscribeAnnouncement = (onChange) => {
  const listener = () => onChange(normalizeAnnouncement(content.announcement));
  announcementListeners.add(listener);
  listener();
  return () => announcementListeners.delete(listener);
};
export const saveAnnouncement = ({ enabled, text, href }) =>
  reply(() => {
    const announcement = { enabled, text, ...(href ? { href } : {}), updatedAt: Date.now() };
    window.localStorage.setItem(ANNOUNCEMENT_KEY, JSON.stringify(announcement));
    announcementListeners.forEach((listener) => listener());
    record("content.setAnnouncement", "site/announcement", enabled ? "turned on" : "turned off");
    return { announcement };
  });

// ---- usage: record calls so tests can assert on them, never hit the network
export const EVENT_TYPES = TYPES;
export const track = (type) => {
  window.__usageEvents = [...(window.__usageEvents || []), type];
};
