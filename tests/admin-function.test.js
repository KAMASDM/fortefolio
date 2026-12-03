import { createRequire } from "node:module";
import { beforeEach, describe, expect, it } from "vitest";

const require = createRequire(import.meta.url);
const { createHandler, handler: liveHandler } = require("../netlify/functions/admin.js");
const lib = require("../netlify/functions/admin-lib.js");

const DAY = lib.DAY;
const NOW = Date.UTC(2026, 5, 15, 12, 0, 0);

// ------------------------------------------------------------- fakes

const makeDb = (seed = {}) => {
  const root = structuredClone(seed);
  const parts = (path) => String(path || "").split("/").filter(Boolean);
  const read = (path) =>
    parts(path).reduce((node, key) => (node == null ? undefined : node[key]), root);
  const write = (path, value) => {
    const keys = parts(path);
    let node = root;
    keys.slice(0, -1).forEach((key) => {
      if (node[key] == null || typeof node[key] !== "object") node[key] = {};
      node = node[key];
    });
    const last = keys[keys.length - 1];
    if (value === null || value === undefined) delete node[last];
    else node[last] = structuredClone(value);
  };
  let pushes = 0;
  const snapshot = (value) => ({
    val: () => (value === undefined ? null : structuredClone(value)),
    exists: () => value !== undefined && value !== null,
  });
  const ref = (path = "", limit = 0) => ({
    get: async () => {
      const value = read(path);
      if (limit && value && typeof value === "object")
        return snapshot(Object.fromEntries(Object.entries(value).sort().slice(-limit)));
      return snapshot(value);
    },
    set: async (value) => write(path, value),
    remove: async () => write(path, null),
    update: async (updates) =>
      Object.entries(updates).forEach(([key, value]) =>
        write([path, key].filter(Boolean).join("/"), value),
      ),
    push: async (value) => {
      const key = `-push${String(++pushes).padStart(4, "0")}`;
      write(`${path}/${key}`, value);
      return { key };
    },
    orderByKey: () => ref(path, limit),
    limitToLast: (count) => ref(path, count),
  });
  return { ref, root };
};

const iso = (ms) => new Date(ms).toUTCString();
const makeAuth = (users, tokens) => {
  const calls = [];
  const find = (uid) => {
    const user = users.find((entry) => entry.uid === uid);
    if (!user) throw Object.assign(new Error("missing"), { code: "auth/user-not-found" });
    return user;
  };
  return {
    calls,
    verifyIdToken: async (token) => {
      if (!tokens[token]) throw new Error("bad token");
      return tokens[token];
    },
    listUsers: async () => ({ users }),
    getUser: async (uid) => find(uid),
    getUserByEmail: async (email) => {
      const user = users.find((entry) => entry.email === email);
      if (!user) throw Object.assign(new Error("missing"), { code: "auth/user-not-found" });
      return user;
    },
    setCustomUserClaims: async (uid, claims) => {
      calls.push(["claims", uid, claims]);
      find(uid).customClaims = claims;
    },
    updateUser: async (uid, change) => {
      calls.push(["update", uid, change]);
      Object.assign(find(uid), change);
    },
    revokeRefreshTokens: async (uid) => calls.push(["revoke", uid]),
    deleteUser: async (uid) => {
      calls.push(["delete", uid]);
      users.splice(users.indexOf(find(uid)), 1);
    },
  };
};

const user = (uid, email, extra = {}) => ({
  uid,
  email,
  emailVerified: true,
  displayName: uid.toUpperCase(),
  photoURL: "",
  disabled: false,
  metadata: {
    creationTime: iso(NOW - 3 * DAY),
    lastSignInTime: iso(NOW - 2 * DAY),
    lastRefreshTime: iso(NOW - 2 * DAY),
  },
  ...extra,
});

const setup = ({ adminEmails = "owner@example.com" } = {}) => {
  const users = [
    user("owner", "owner@example.com"),
    user("boss", "boss@example.com", { customClaims: { admin: true } }),
    user("ann", "ann@example.com"),
    user("old", "old@example.com", {
      metadata: {
        creationTime: iso(NOW - 200 * DAY),
        lastSignInTime: iso(NOW - 100 * DAY),
        lastRefreshTime: iso(NOW - 100 * DAY),
      },
    }),
  ];
  const tokens = {
    owner: { uid: "owner", email: "owner@example.com", email_verified: true },
    boss: { uid: "boss", email: "boss@example.com", email_verified: true, admin: true },
    ann: { uid: "ann", email: "ann@example.com", email_verified: true },
    unverified: { uid: "x", email: "owner@example.com", email_verified: false },
  };
  const db = makeDb({
    users: {
      ann: {
        profile: { email: "ann@example.com", lastActiveAt: NOW - 1000 },
        resumes: {
          r1: {
            resumeData: { personalInfo: { fullName: "Ann Secret", phone: "555-PRIVATE" } },
            metadata: { title: "Designer CV", lastModified: NOW - DAY, shared: true, sharing: { slug: "ann-designer-k3x9wq" } },
          },
          r2: {
            resumeData: { personalInfo: { fullName: "Ann Secret" } },
            metadata: { title: "Second", lastModified: NOW - 2 * DAY },
          },
        },
      },
    },
    publicResumes: {
      ann: { r1: { resumeData: { personalInfo: { fullName: "Ann Secret" } }, presentation: {}, title: "Designer CV", publishedAt: NOW - DAY } },
    },
    publicSlugs: {
      "ann-designer-k3x9wq": { uid: "ann", resumeId: "r1", createdAt: 1 },
      "someone-else-b2c3d4": { uid: "other", resumeId: "r9", createdAt: 1 },
    },
    usageEvents: {
      ann: {
        e1: { type: "export_pdf", at: NOW - 3600000, path: "/resume" },
        e2: { type: "ai_used", at: NOW - 2 * DAY },
        e3: { type: "ai_used", at: NOW - 120 * DAY },
        e4: { type: "not_a_type", at: NOW },
      },
    },
    aiRateLimits: { ann: { generate: { count: 2, windowStart: 1 } } },
  });
  const auth = makeAuth(users, tokens);
  const handler = createHandler({
    services: () => ({ auth, db }),
    env: () => ({ ADMIN_EMAILS: adminEmails }),
    now: () => NOW,
  });
  const call = async (token, body, method = "POST") => {
    const response = await handler(
      {
        httpMethod: method,
        headers: token ? { authorization: `Bearer ${token}` } : {},
        body: body === undefined ? "" : JSON.stringify(body),
      },
      {},
    );
    return { status: response.statusCode, ...(response.body ? JSON.parse(response.body) : {}), raw: response.body };
  };
  return { call, db, auth, users };
};

// ------------------------------------------------------------- tests

describe("admin function: who gets in", () => {
  let ctx;
  beforeEach(() => {
    ctx = setup();
  });

  it("requires a token, without touching Firebase", async () => {
    const response = await liveHandler({ httpMethod: "POST", headers: {}, body: "{}" }, {});
    expect(response.statusCode).toBe(401);
    expect(JSON.parse(response.body).errorCode).toBe("AUTH_REQUIRED");
  });

  it("rejects an invalid token", async () => {
    expect((await ctx.call("forged", { action: "overview" })).status).toBe(401);
  });

  it("refuses every action for a signed-in non-admin", async () => {
    for (const action of ["overview", "users.list", "users.get", "users.delete", "admins.grant", "content.get", "content.setAnnouncement", "audit.list", "health", "nonsense"]) {
      const result = await ctx.call("ann", { action, uid: "old", email: "ann@example.com" });
      expect([action, result.status, result.errorCode]).toEqual([action, 403, "NOT_ADMIN"]);
    }
    expect(ctx.auth.calls).toEqual([]);
  });

  it("tells a non-admin only that they are not an admin", async () => {
    const result = await ctx.call("ann", { action: "whoami" });
    expect(result.status).toBe(200);
    expect(result.data).toEqual({ isAdmin: false });
  });

  it("admits an allowlisted address, stores the claim and asks for a token refresh", async () => {
    const result = await ctx.call("owner", { action: "whoami" });
    expect(result.data).toMatchObject({ isAdmin: true, via: "allowlist", refreshToken: true });
    expect(ctx.auth.calls).toContainEqual(["claims", "owner", { admin: true }]);
  });

  it("admits a caller with the admin claim", async () => {
    const result = await ctx.call("boss", { action: "whoami" });
    expect(result.data).toMatchObject({ isAdmin: true, via: "claim", refreshToken: false });
  });

  it("ignores the allowlist for an unverified email, and when it is empty", async () => {
    expect((await ctx.call("unverified", { action: "overview" })).status).toBe(403);
    const closed = setup({ adminEmails: "" });
    expect((await closed.call("owner", { action: "overview" })).status).toBe(403);
    expect((await closed.call("boss", { action: "overview" })).status).toBe(200);
  });

  it("answers preflight and refuses other methods", async () => {
    expect((await ctx.call(null, undefined, "OPTIONS")).status).toBe(200);
    expect((await ctx.call("boss", undefined, "GET")).status).toBe(405);
  });

  it("never leaks internals when something breaks", async () => {
    ctx.auth.listUsers = async () => {
      throw new Error("secret stack: service-account@private.iam at /var/task/x.js:1");
    };
    const result = await ctx.call("boss", { action: "overview" });
    expect(result.status).toBe(500);
    expect(result.raw).not.toMatch(/secret|service-account|var\/task/);
  });
});

describe("admin function: data", () => {
  let ctx;
  beforeEach(() => {
    ctx = setup();
  });

  it("builds the overview and never returns resume content", async () => {
    const result = await ctx.call("boss", { action: "overview", tzOffset: 0 });
    expect(result.status).toBe(200);
    expect(result.data.totals).toMatchObject({
      users: 4,
      newUsers7: 3,
      newUsers30: 3,
      active1: 1,
      active7: 3,
      resumes: 2,
      publishedResumes: 1,
      usersWithResumes: 1,
      events30: 2,
    });
    expect(result.data.signupsPerDay).toHaveLength(30);
    expect(result.raw).not.toMatch(/Ann Secret|555-PRIVATE|resumeData/);
  });

  it("lists and searches users with counts", async () => {
    const result = await ctx.call("boss", { action: "users.list", query: "ANN@" });
    expect(result.data.total).toBe(1);
    expect(result.data.users[0]).toMatchObject({ uid: "ann", resumeCount: 2, publishedCount: 1, isAdmin: false });
    const all = await ctx.call("boss", { action: "users.list", limit: 2 });
    expect(all.data.users).toHaveLength(2);
    expect(all.data.nextOffset).toBe(2);
    expect(all.raw).not.toMatch(/Ann Secret|resumeData/);
  });

  it("shows one user's resume titles and events, but not the resume itself", async () => {
    const result = await ctx.call("boss", { action: "users.get", uid: "ann" });
    expect(result.data.resumes.map((resume) => resume.title)).toEqual(["Designer CV", "Second"]);
    expect(result.data.resumes[0]).toMatchObject({ id: "r1", shared: true, published: true });
    expect(result.data.events.map((event) => event.type)).toEqual(["export_pdf", "ai_used", "ai_used"]);
    expect(result.raw).not.toMatch(/Ann Secret|555-PRIVATE|resumeData|personalInfo/);
  });

  it("protects self and other admins from disable and delete", async () => {
    expect((await ctx.call("boss", { action: "users.setDisabled", uid: "boss", disabled: true })).errorCode).toBe("SELF_ACTION");
    expect((await ctx.call("boss", { action: "users.delete", uid: "owner", confirmEmail: "owner@example.com" })).errorCode).toBe("TARGET_IS_ADMIN");
    expect((await ctx.call("owner", { action: "users.setDisabled", uid: "boss", disabled: true })).errorCode).toBe("TARGET_IS_ADMIN");
  });

  it("disables an account, ends its sessions and writes an audit record", async () => {
    const result = await ctx.call("boss", { action: "users.setDisabled", uid: "ann", disabled: true });
    expect(result.data).toEqual({ uid: "ann", disabled: true });
    expect(ctx.auth.calls).toContainEqual(["revoke", "ann"]);
    const audit = Object.values(ctx.db.root.adminAudit);
    expect(audit).toHaveLength(1);
    expect(audit[0]).toMatchObject({ adminUid: "boss", action: "users.disable", target: "ann", at: NOW });
  });

  it("deletes an account only with the matching email, and removes all of its data", async () => {
    const wrong = await ctx.call("boss", { action: "users.delete", uid: "ann", confirmEmail: "nope@example.com" });
    expect(wrong.errorCode).toBe("CONFIRM_MISMATCH");
    expect(ctx.db.root.users.ann).toBeDefined();

    const result = await ctx.call("boss", { action: "users.delete", uid: "ann", confirmEmail: "Ann@Example.com" });
    expect(result.data.deleted).toBe(true);
    expect(ctx.db.root.users.ann).toBeUndefined();
    expect(ctx.db.root.publicResumes.ann).toBeUndefined();
    expect(ctx.db.root.usageEvents.ann).toBeUndefined();
    expect(ctx.db.root.aiRateLimits.ann).toBeUndefined();
    expect(ctx.db.root.publicSlugs["ann-designer-k3x9wq"]).toBeUndefined();
    expect(ctx.db.root.publicSlugs["someone-else-b2c3d4"]).toBeDefined();
    expect(ctx.auth.calls).toContainEqual(["delete", "ann"]);
    const audit = Object.values(ctx.db.root.adminAudit).pop();
    expect(audit.action).toBe("users.delete");
    expect(JSON.stringify(audit)).not.toContain("ann@example.com");
  });

  it("takes down a public resume and flips the private flag", async () => {
    await ctx.call("boss", { action: "published.list" });
    const result = await ctx.call("boss", { action: "published.takedown", uid: "ann", resumeId: "r1" });
    expect(result.status).toBe(200);
    expect(ctx.db.root.publicResumes?.ann?.r1).toBeUndefined();
    expect(ctx.db.root.users.ann.resumes.r1.metadata.shared).toBe(false);
    expect(ctx.db.root.users.ann.resumes.r1.resumeData).toBeDefined();
    expect(ctx.db.root.publicSlugs["ann-designer-k3x9wq"]).toBeUndefined();
    expect((await ctx.call("boss", { action: "published.list" })).data.items).toEqual([]);
  });

  it("does not create a resume when taking down a link whose resume is gone", async () => {
    await ctx.call("boss", { action: "published.takedown", uid: "ann", resumeId: "ghost" });
    expect(ctx.db.root.users.ann.resumes.ghost).toBeUndefined();
  });

  it("rejects ids that could reach other database paths", async () => {
    for (const uid of ["../users", "a/b", "", "a.b", "$x"]) {
      const result = await ctx.call("boss", { action: "published.takedown", uid, resumeId: "r1" });
      expect(result.status).toBe(400);
    }
  });

  it("grants and revokes admin access with the right limits", async () => {
    expect((await ctx.call("boss", { action: "admins.grant", email: "nobody@example.com" })).errorCode).toBe("USER_NOT_FOUND");
    expect((await ctx.call("boss", { action: "admins.grant", email: "Ann@Example.com" })).status).toBe(200);
    expect(ctx.users.find((entry) => entry.uid === "ann").customClaims).toEqual({ admin: true });

    const listed = (await ctx.call("boss", { action: "admins.list" })).data.admins;
    expect(listed.map((admin) => admin.uid).sort()).toEqual(["ann", "boss", "owner"]);
    expect(listed.find((admin) => admin.uid === "owner").locked).toBe(true);

    expect((await ctx.call("boss", { action: "admins.revoke", uid: "boss" })).errorCode).toBe("SELF_ACTION");
    expect((await ctx.call("boss", { action: "admins.revoke", uid: "owner" })).errorCode).toBe("ALLOWLISTED");
    expect((await ctx.call("boss", { action: "admins.revoke", uid: "ann" })).status).toBe(200);
    expect(ctx.users.find((entry) => entry.uid === "ann").customClaims).toEqual({});
    expect(ctx.auth.calls).toContainEqual(["revoke", "ann"]);
  });

  it("reports health without revealing the allowlist", async () => {
    const result = await ctx.call("boss", { action: "health" });
    expect(result.data).toMatchObject({ function: true, adminEmailsConfigured: true, eventsStored: 3 });
    expect(result.raw).not.toContain("owner@example.com");
  });

  it("removes only old usage events", async () => {
    const result = await ctx.call("boss", { action: "events.prune" });
    expect(result.data.removed).toBe(1);
    expect(Object.keys(ctx.db.root.usageEvents.ann).sort()).toEqual(["e1", "e2", "e4"]);
  });

  it("returns recent activity with the account's email", async () => {
    const result = await ctx.call("boss", { action: "activity.recent", type: "ai_used" });
    expect(result.data.events).toHaveLength(1);
    expect(result.data.events[0]).toMatchObject({ type: "ai_used", email: "ann@example.com" });
  });
});

describe("admin function: content", () => {
  let ctx;
  const post = { title: " My Post ", description: "About it", body: "## Hi\n\nText", category: "interviews", tags: ["a", "a", " b "] };
  beforeEach(() => {
    ctx = setup();
  });

  it("saves a draft, publishes it, then unpublishes and keeps the draft", async () => {
    const saved = await ctx.call("boss", { action: "content.saveDraft", slug: "my-post", isNew: true, post });
    expect(saved.data.draft).toMatchObject({ title: "My Post", status: "draft", tags: ["a", "b"] });
    expect(ctx.db.root.content).toBeUndefined();

    const published = await ctx.call("boss", { action: "content.publish", slug: "my-post" });
    expect(published.status).toBe(200);
    const live = ctx.db.root.content.blogPosts["my-post"];
    expect(live).toMatchObject({ title: "My Post", category: "interviews", publishedAt: NOW, updatedAt: NOW, readMinutes: 1 });
    expect(live.status).toBeUndefined();

    await ctx.call("boss", { action: "content.unpublish", slug: "my-post" });
    expect(ctx.db.root.content?.blogPosts?.["my-post"]).toBeUndefined();
    expect(ctx.db.root.contentDrafts.blogPosts["my-post"].status).toBe("draft");
  });

  it("will not publish an incomplete post or reuse a taken address", async () => {
    await ctx.call("boss", { action: "content.saveDraft", slug: "thin", isNew: true, post: { title: "Thin" } });
    expect((await ctx.call("boss", { action: "content.publish", slug: "thin" })).status).toBe(400);
    expect((await ctx.call("boss", { action: "content.saveDraft", slug: "thin", isNew: true, post })).errorCode).toBe("SLUG_TAKEN");
    expect((await ctx.call("boss", { action: "content.saveDraft", slug: "Bad Slug", isNew: true, post })).status).toBe(400);
  });

  it("lets the address change before publishing but not after", async () => {
    await ctx.call("boss", { action: "content.saveDraft", slug: "first", isNew: true, post });
    const moved = await ctx.call("boss", { action: "content.saveDraft", slug: "second", previousSlug: "first", post });
    expect(moved.status).toBe(200);
    expect(Object.keys(ctx.db.root.contentDrafts.blogPosts)).toEqual(["second"]);
    await ctx.call("boss", { action: "content.publish", slug: "second" });
    const locked = await ctx.call("boss", { action: "content.saveDraft", slug: "third", previousSlug: "second", post });
    expect(locked.errorCode).toBe("SLUG_LOCKED");
  });

  it("stores overrides and removes them when both are off", async () => {
    await ctx.call("boss", { action: "content.setOverride", slug: "how-to-write-a-resume", hidden: true });
    expect(ctx.db.root.content.blogOverrides["how-to-write-a-resume"]).toEqual({ hidden: true, featured: false });
    await ctx.call("boss", { action: "content.setOverride", slug: "how-to-write-a-resume", hidden: false, featured: false });
    expect(ctx.db.root.content.blogOverrides?.["how-to-write-a-resume"]).toBeUndefined();
  });

  it("validates the announcement", async () => {
    const good = await ctx.call("boss", { action: "content.setAnnouncement", enabled: true, text: "New templates", href: "/blogs" });
    expect(good.data.announcement).toEqual({ enabled: true, text: "New templates", href: "/blogs", updatedAt: NOW });
    for (const href of ["javascript:alert(1)", "//evil.example", "http://plain.example", "https://a.example/\"onmouseover"]) {
      const bad = await ctx.call("boss", { action: "content.setAnnouncement", enabled: true, text: "x", href });
      expect([href, bad.status]).toEqual([href, 400]);
    }
    expect((await ctx.call("boss", { action: "content.setAnnouncement", enabled: true, text: "" })).status).toBe(400);
    expect((await ctx.call("boss", { action: "content.setAnnouncement", enabled: true, text: "x".repeat(161) })).status).toBe(400);
  });
});

describe("admin helpers", () => {
  it("parses the allowlist case-insensitively and ignores junk", () => {
    const list = lib.parseAdminEmails(" Owner@Example.com , ,not-an-email, second@example.com ");
    expect([...list]).toEqual(["owner@example.com", "second@example.com"]);
    expect(lib.parseAdminEmails(undefined).size).toBe(0);
  });

  it("resolves admin status from the claim or a verified allowlisted email", () => {
    const list = "owner@example.com";
    expect(lib.resolveAdmin({ uid: "a", admin: true }, list)).toMatchObject({ isAdmin: true, via: "claim" });
    expect(lib.resolveAdmin({ uid: "a", email: "OWNER@example.com", email_verified: true }, list)).toMatchObject({ isAdmin: true, via: "allowlist" });
    expect(lib.resolveAdmin({ uid: "a", email: "owner@example.com", email_verified: false }, list).isAdmin).toBe(false);
    expect(lib.resolveAdmin({ uid: "a", admin: "true" }, list).isAdmin).toBe(false);
    expect(lib.resolveAdmin({ uid: "a", email: "owner@example.com", email_verified: true }, "").isAdmin).toBe(false);
    expect(lib.resolveAdmin(null, list).isAdmin).toBe(false);
  });

  it("aggregates sign-ups, activity, event types and hours in one pass", () => {
    const users = [
      { uid: "a", createdAt: NOW - 1 * DAY, lastSignIn: NOW - 1000 },
      { uid: "b", createdAt: NOW - 10 * DAY, lastSignIn: NOW - 9 * DAY },
      { uid: "c", createdAt: NOW - 90 * DAY, lastSignIn: NOW - 60 * DAY, disabled: true },
    ];
    const tree = {
      a: { 1: { type: "ai_used", at: NOW - 1000 }, 2: { type: "ai_used", at: NOW - DAY }, 3: { type: "export_pdf", at: NOW - 40 * DAY } },
      c: { 1: { type: "export_pdf", at: NOW - 5 * DAY }, 2: { type: "bogus", at: NOW } },
    };
    const flat = lib.flattenEvents(tree, { now: NOW });
    expect(flat.events.map((event) => event.at)).toEqual([NOW - 1000, NOW - DAY, NOW - 5 * DAY]);
    expect(flat.total).toBe(4);

    const overview = lib.aggregateOverview({
      users,
      events: flat.events,
      lastEventAt: flat.lastEventAt,
      index: { a: { n: 2, pub: { r1: {} } }, b: { n: 0 } },
      now: NOW,
      tzOffsetMinutes: 0,
    });
    expect(overview.totals).toMatchObject({
      users: 3,
      disabledUsers: 1,
      newUsers7: 1,
      newUsers30: 2,
      active1: 1,
      active7: 2, // "c" used the app five days ago, after its last sign-in
      active30: 3,
      resumes: 2,
      publishedResumes: 1,
      usersWithResumes: 1,
      events30: 3,
    });
    expect(overview.eventsByType).toEqual([
      { type: "ai_used", count: 2 },
      { type: "export_pdf", count: 1 },
    ]);
    expect(overview.signupsPerDay.at(-2)).toEqual({ date: "2026-06-14", count: 1 });
    expect(overview.eventsPerDay.at(-1)).toMatchObject({ date: "2026-06-15", count: 1, users: 1 });
    expect(overview.busiestHours).toHaveLength(24);
    expect(overview.busiestHours[11].count).toBe(1); // 11:59:59 UTC
    expect(overview.busiestHours[12].count).toBe(2);
  });

  it("buckets days in the admin's time zone", () => {
    const users = [{ uid: "a", createdAt: Date.UTC(2026, 5, 14, 20, 0, 0) }];
    // India is UTC+5:30, so getTimezoneOffset() is -330: 20:00 UTC is the next day.
    const india = lib.aggregateOverview({ users, now: NOW, tzOffsetMinutes: -330 });
    expect(india.signupsPerDay.find((day) => day.count === 1).date).toBe("2026-06-15");
    const utc = lib.aggregateOverview({ users, now: NOW, tzOffsetMinutes: 0 });
    expect(utc.signupsPerDay.find((day) => day.count === 1).date).toBe("2026-06-14");
    expect(lib.clampTz("junk")).toBe(0);
    expect(lib.clampTz(99999)).toBe(840);
  });

  it("pages and sorts users", () => {
    const rows = Array.from({ length: 30 }, (_, i) => ({ uid: `u${i}`, email: `user${i}@example.com`, name: `User ${i}`, createdAt: i, resumeCount: 30 - i }));
    const first = lib.pageUsers(rows, { limit: 25 });
    expect(first.users[0].uid).toBe("u29");
    expect(first.nextOffset).toBe(25);
    expect(lib.pageUsers(rows, { offset: 25 }).nextOffset).toBeNull();
    expect(lib.pageUsers(rows, { sort: "resumes" }).users[0].uid).toBe("u0");
    expect(lib.pageUsers(rows, { query: "user7@" }).total).toBe(1);
  });

  it("strips a resume down to what an admin may see", () => {
    const stripped = lib.stripResume("r1", { resumeData: { secret: true }, metadata: { title: "CV", lastModified: 5, shared: true, sharing: { email: true } } });
    expect(stripped).toEqual({ id: "r1", title: "CV", lastModified: 5, createdAt: null, shared: true });
  });

  it("validates posts and slugs", () => {
    expect(lib.slugify("  Héllo, World! 10 Tips ")).toBe("hello-world-10-tips");
    expect(() => lib.assertSlug("ok-slug-2")).not.toThrow();
    expect(() => lib.assertSlug("Not OK")).toThrow();
    expect(() => lib.validatePost({ title: "" })).toThrow(/title/);
    expect(() => lib.validatePost({ title: "x".repeat(121) })).toThrow();
    expect(() => lib.validatePost({ title: "T", category: "made-up" })).toThrow();
    expect(() => lib.validatePost({ title: "T" }, { strict: true })).toThrow(/description/);
    expect(lib.validatePost({ title: "T", body: "word ".repeat(660) }).readMinutes).toBe(3);
    expect(lib.maskEmail("jane@example.com")).toBe("j***@example.com");
  });
});
