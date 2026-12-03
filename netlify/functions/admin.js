// Admin panel backend. POST { action, ...params } with a Firebase ID token.
// Every request is verified and re-checked for admin rights here; the panel
// in the browser is only a view. Private resume content never leaves this
// function: resume records are reduced to titles, dates and counts.

const { getAuth } = require("firebase-admin/auth");
const { getDatabase } = require("firebase-admin/database");
const { getAdminApp, parseBearerToken, withCors } = require("./security");
const {
  DAY,
  EVENT_TYPES,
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
  resolveAdmin,
  stripResume,
  validateAnnouncement,
  validatePost,
} = require("./admin-lib");

const CACHE_MS = 60 * 1000;
const MAX_BODY = 200 * 1000;
const RATE_LIMIT = 180; // requests per admin per minute, per warm instance
const INDEX_BATCH = 200; // accounts recounted per request
const INDEX_CONCURRENCY = 20;
const EVENT_RETENTION_DAYS = 90;
const SHARE_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const json = (statusCode, payload) => ({
  statusCode,
  headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  body: JSON.stringify(payload),
});

const defaultServices = () => {
  const app = getAdminApp();
  return { auth: getAuth(app), db: getDatabase(app) };
};

const time = (value) => {
  const ms = value ? Date.parse(value) : NaN;
  return Number.isFinite(ms) ? ms : null;
};

const toRow = (record, allowlist) => ({
  uid: record.uid,
  email: record.email || "",
  name: record.displayName || "",
  photo: record.photoURL || "",
  createdAt: time(record.metadata?.creationTime),
  lastSignIn: time(record.metadata?.lastSignInTime),
  lastRefresh: time(record.metadata?.lastRefreshTime),
  disabled: record.disabled === true,
  isAdmin:
    record.customClaims?.admin === true ||
    (record.emailVerified === true && isAllowlistedEmail(record.email, allowlist)),
  allowlisted:
    record.emailVerified === true && isAllowlistedEmail(record.email, allowlist),
});

const inBatches = async (items, size, worker) => {
  for (let i = 0; i < items.length; i += size)
    await Promise.all(items.slice(i, i + size).map(worker));
};

const createHandler = ({
  services = defaultServices,
  env = () => process.env,
  now = () => Date.now(),
} = {}) => {
  let cache = null;
  const hits = new Map();

  const rateLimit = (uid) => {
    const minute = Math.floor(now() / 60000);
    const entry = hits.get(uid);
    if (!entry || entry.minute !== minute) {
      if (hits.size > 500) hits.clear();
      hits.set(uid, { minute, count: 1 });
      return;
    }
    entry.count += 1;
    if (entry.count > RATE_LIMIT)
      throw fail("Too many requests. Wait a minute and try again.", 429, "RATE_LIMITED");
  };

  const audit = (ctx, action, target, detail) =>
    ctx.db
      .ref("adminAudit")
      .push({
        adminUid: ctx.caller.uid,
        adminEmail: ctx.caller.email || "",
        action,
        target: String(target || "").slice(0, 200),
        ...(detail ? { detail: String(detail).slice(0, 200) } : {}),
        at: now(),
      });

  // ------------------------------------------------------------ loading

  const listAllUsers = async (ctx) => {
    const rows = [];
    let pageToken;
    do {
      const page = await ctx.auth.listUsers(1000, pageToken);
      page.users.forEach((record) => rows.push(toRow(record, ctx.allowlist)));
      pageToken = page.pageToken;
    } while (pageToken);
    return rows;
  };

  const countResumes = async (ctx, uid) => {
    const [resumes, published] = await Promise.all([
      ctx.db.ref(`users/${uid}/resumes`).get(),
      ctx.db.ref(`publicResumes/${uid}`).get(),
    ]);
    const records = resumes.val() || {};
    const pub = {};
    Object.entries(published.val() || {}).forEach(([id, snapshot]) => {
      pub[id] = {
        title:
          typeof snapshot?.title === "string"
            ? snapshot.title.slice(0, 200)
            : stripResume(id, records[id]).title,
        publishedAt: Number(snapshot?.publishedAt) || null,
      };
    });
    const entry = { n: Object.keys(records).length, t: now(), pub };
    await ctx.db.ref(`adminIndex/resumes/${uid}`).set(entry);
    return { entry, records };
  };

  // Resume counts live in a small server-written index so the overview does
  // not download every resume. An account is recounted when it has been
  // active since it was last counted, a bounded number per request.
  const refreshIndex = async (ctx, snapshot) => {
    const stale = snapshot.users.filter((user) => {
      const entry = snapshot.index[user.uid];
      if (!entry) return true;
      const active = lastActiveOf(user, snapshot.lastEventAt);
      return Boolean(active) && active > (Number(entry.t) || 0);
    });
    const batch = stale.slice(0, INDEX_BATCH);
    await inBatches(batch, INDEX_CONCURRENCY, async (user) => {
      try {
        snapshot.index[user.uid] = (await countResumes(ctx, user.uid)).entry;
      } catch (error) {
        console.error("admin: could not count resumes", error?.code || error?.message);
      }
    });
    snapshot.pending = stale.length - batch.length;
  };

  const loadSnapshot = async (ctx, { force = false } = {}) => {
    const fresh = cache && now() - cache.at < CACHE_MS;
    if (fresh && !force) {
      if (cache.pending > 0) await refreshIndex(ctx, cache);
      return cache;
    }
    const [users, eventTree, indexSnap] = await Promise.all([
      listAllUsers(ctx),
      ctx.db.ref("usageEvents").get(),
      ctx.db.ref("adminIndex/resumes").get(),
    ]);
    const flat = flattenEvents(eventTree.val(), { now: now(), days: 30 });
    const snapshot = {
      at: now(),
      users,
      events: flat.events,
      lastEventAt: flat.lastEventAt,
      totalEvents: flat.total,
      index: indexSnap.val() || {},
      pending: 0,
    };
    await refreshIndex(ctx, snapshot);
    cache = snapshot;
    return snapshot;
  };

  const userRows = (snapshot) =>
    snapshot.users.map((user) => {
      const entry = snapshot.index[user.uid];
      return {
        uid: user.uid,
        email: user.email,
        name: user.name,
        photo: user.photo,
        createdAt: user.createdAt,
        lastSignIn: user.lastSignIn,
        lastActive: lastActiveOf(user, snapshot.lastEventAt),
        resumeCount: entry ? Number(entry.n) || 0 : null,
        publishedCount: entry ? Object.keys(entry.pub || {}).length : null,
        disabled: user.disabled,
        isAdmin: user.isAdmin,
      };
    });

  // Readable share links (publicSlugs/{slug}) that point at these resumes.
  // A slug is only removed when the database confirms it belongs to `uid`.
  const slugRemovals = async (ctx, uid, slugs) => {
    const updates = {};
    await Promise.all(
      [...new Set(slugs)]
        .filter((slug) => typeof slug === "string" && SHARE_SLUG.test(slug))
        .map(async (slug) => {
          const owner = (await ctx.db.ref(`publicSlugs/${slug}/uid`).get()).val();
          if (owner === uid) updates[`publicSlugs/${slug}`] = null;
        }),
    );
    return updates;
  };

  const targetUser = async (ctx, uid) => {
    assertKey(uid, "account");
    const record = await ctx.auth.getUser(uid);
    return { record, row: toRow(record, ctx.allowlist) };
  };

  const protect = (ctx, target, verb) => {
    if (target.uid === ctx.caller.uid)
      throw fail(`You can't ${verb} your own account.`, 400, "SELF_ACTION");
    if (target.isAdmin)
      throw fail(
        `This account is an admin. Remove its admin access before you ${verb} it.`,
        400,
        "TARGET_IS_ADMIN",
      );
  };

  // ------------------------------------------------------------ actions

  const actions = {
    async overview(ctx, params) {
      const snapshot = await loadSnapshot(ctx, { force: params.force === true });
      return {
        ...aggregateOverview({
          users: snapshot.users,
          events: snapshot.events,
          lastEventAt: snapshot.lastEventAt,
          index: snapshot.index,
          now: now(),
          tzOffsetMinutes: clampTz(params.tzOffset),
        }),
        cachedAt: snapshot.at,
        indexing: { pending: snapshot.pending },
      };
    },

    async "users.list"(ctx, params) {
      const snapshot = await loadSnapshot(ctx, { force: params.force === true });
      return {
        ...pageUsers(userRows(snapshot), params),
        indexing: { pending: snapshot.pending },
      };
    },

    async "users.get"(ctx, params) {
      const { row } = await targetUser(ctx, params.uid);
      const [profileSnap, eventSnap, counted] = await Promise.all([
        ctx.db.ref(`users/${row.uid}/profile`).get(),
        ctx.db.ref(`usageEvents/${row.uid}`).orderByKey().limitToLast(100).get(),
        countResumes(ctx, row.uid),
      ]);
      if (cache) cache.index[row.uid] = counted.entry;
      const profile = profileSnap.val() || {};
      const events = Object.entries(eventSnap.val() || {})
        .map(([id, event]) => ({
          id,
          type: event?.type,
          at: Number(event?.at) || null,
          ...(typeof event?.path === "string" ? { path: event.path.slice(0, 80) } : {}),
        }))
        .filter((event) => event.at && EVENT_TYPES.includes(event.type))
        .sort((a, b) => b.at - a.at);
      const published = counted.entry.pub || {};
      const resumes = Object.entries(counted.records)
        .map(([id, record]) => ({
          ...stripResume(id, record),
          published: Boolean(published[id]),
        }))
        .sort((a, b) => (b.lastModified || 0) - (a.lastModified || 0));
      return {
        user: {
          uid: row.uid,
          email: row.email,
          name: row.name,
          photo: row.photo,
          createdAt: row.createdAt,
          lastSignIn: row.lastSignIn,
          lastActive:
            Math.max(
              row.lastSignIn || 0,
              row.lastRefresh || 0,
              Number(profile.lastActiveAt) || 0,
              events[0]?.at || 0,
            ) || null,
          disabled: row.disabled,
          isAdmin: row.isAdmin,
          isSelf: row.uid === ctx.caller.uid,
        },
        resumes,
        events,
      };
    },

    async "users.setDisabled"(ctx, params) {
      const { row } = await targetUser(ctx, params.uid);
      const disabled = params.disabled === true;
      protect(ctx, row, disabled ? "disable" : "change");
      await ctx.auth.updateUser(row.uid, { disabled });
      // Signed-in sessions stop working as soon as their token is checked.
      if (disabled) await ctx.auth.revokeRefreshTokens(row.uid);
      await audit(ctx, disabled ? "users.disable" : "users.enable", row.uid, row.email);
      cache = null;
      return { uid: row.uid, disabled };
    },

    async "users.delete"(ctx, params) {
      const { row } = await targetUser(ctx, params.uid);
      protect(ctx, row, "delete");
      const typed = String(params.confirmEmail || "").trim().toLowerCase();
      if (!row.email || typed !== row.email.toLowerCase())
        throw fail("Type the account's email address exactly to confirm.", 400, "CONFIRM_MISMATCH");
      const resumes = (await ctx.db.ref(`users/${row.uid}/resumes`).get()).val() || {};
      const slugs = Object.values(resumes).map((resume) => resume?.metadata?.sharing?.slug);
      await ctx.db.ref().update({
        ...(await slugRemovals(ctx, row.uid, slugs)),
        [`users/${row.uid}`]: null,
        [`publicResumes/${row.uid}`]: null,
        [`usageEvents/${row.uid}`]: null,
        [`aiRateLimits/${row.uid}`]: null,
        [`adminIndex/resumes/${row.uid}`]: null,
      });
      await ctx.auth.deleteUser(row.uid);
      // The audit trail keeps the uid and a masked address only.
      await audit(ctx, "users.delete", row.uid, maskEmail(row.email));
      cache = null;
      return { uid: row.uid, deleted: true };
    },

    async "published.list"(ctx, params) {
      const snapshot = await loadSnapshot(ctx, { force: params.force === true });
      const owners = new Map(snapshot.users.map((user) => [user.uid, user]));
      const items = [];
      Object.entries(snapshot.index).forEach(([uid, entry]) => {
        const owner = owners.get(uid);
        Object.entries(entry.pub || {}).forEach(([resumeId, item]) => {
          items.push({
            uid,
            resumeId,
            title: item.title || "Untitled",
            publishedAt: item.publishedAt || null,
            ownerEmail: owner?.email || "",
            ownerName: owner?.name || "",
          });
        });
      });
      items.sort((a, b) => (b.publishedAt || 0) - (a.publishedAt || 0));
      return { items, indexing: { pending: snapshot.pending } };
    },

    async "published.takedown"(ctx, params) {
      const uid = assertKey(params.uid, "account");
      const resumeId = assertKey(params.resumeId, "resume");
      const [privateCopy, slug] = await Promise.all([
        ctx.db.ref(`users/${uid}/resumes/${resumeId}/metadata/title`).get(),
        ctx.db.ref(`users/${uid}/resumes/${resumeId}/metadata/sharing/slug`).get(),
      ]);
      const updates = {
        ...(await slugRemovals(ctx, uid, [slug.val()])),
        [`publicResumes/${uid}/${resumeId}`]: null,
      };
      // Only flip the flag on a resume that still exists; writing it to a
      // missing record would create an empty resume.
      if (privateCopy.exists())
        updates[`users/${uid}/resumes/${resumeId}/metadata/shared`] = false;
      await ctx.db.ref().update(updates);
      await ctx.db.ref(`adminIndex/resumes/${uid}/pub/${resumeId}`).remove();
      if (cache?.index[uid]?.pub) delete cache.index[uid].pub[resumeId];
      await audit(ctx, "published.takedown", `${uid}/${resumeId}`);
      return { uid, resumeId, removed: true };
    },

    async "admins.list"(ctx) {
      const snapshot = await loadSnapshot(ctx);
      return {
        admins: snapshot.users
          .filter((user) => user.isAdmin)
          .map((user) => ({
            uid: user.uid,
            email: user.email,
            name: user.name,
            photo: user.photo,
            // Allowlisted accounts are managed through ADMIN_EMAILS.
            locked: user.allowlisted,
            isSelf: user.uid === ctx.caller.uid,
          })),
      };
    },

    async "admins.grant"(ctx, params) {
      const email = String(params.email || "").trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254)
        throw fail("Enter a valid email address.");
      let record;
      try {
        record = await ctx.auth.getUserByEmail(email);
      } catch (error) {
        if (error?.code === "auth/user-not-found")
          throw fail(
            "No account uses that email yet. Ask them to sign in to the app once, then try again.",
            404,
            "USER_NOT_FOUND",
          );
        throw error;
      }
      if (record.disabled) throw fail("That account is disabled. Enable it first.");
      await ctx.auth.setCustomUserClaims(record.uid, {
        ...(record.customClaims || {}),
        admin: true,
      });
      await audit(ctx, "admins.grant", record.uid, record.email);
      cache = null;
      return { uid: record.uid, email: record.email };
    },

    async "admins.revoke"(ctx, params) {
      const { record, row } = await targetUser(ctx, params.uid);
      if (row.uid === ctx.caller.uid)
        throw fail("You can't remove your own admin access.", 400, "SELF_ACTION");
      if (row.allowlisted)
        throw fail(
          "This address is listed in ADMIN_EMAILS. Remove it from the server setting first.",
          400,
          "ALLOWLISTED",
        );
      const claims = { ...(record.customClaims || {}) };
      delete claims.admin;
      await ctx.auth.setCustomUserClaims(row.uid, claims);
      // Ends their current sessions so the change applies immediately.
      await ctx.auth.revokeRefreshTokens(row.uid);
      await audit(ctx, "admins.revoke", row.uid, row.email);
      cache = null;
      return { uid: row.uid };
    },

    async "activity.recent"(ctx, params) {
      const snapshot = await loadSnapshot(ctx, { force: params.force === true });
      const limit = Math.max(1, Math.min(200, Number(params.limit) || 100));
      const type = EVENT_TYPES.includes(params.type) ? params.type : null;
      const owners = new Map(snapshot.users.map((user) => [user.uid, user]));
      const events = [];
      for (const event of snapshot.events) {
        if (type && event.type !== type) continue;
        const owner = owners.get(event.uid);
        events.push({
          ...event,
          email: owner?.email || "",
          name: owner?.name || "",
          photo: owner?.photo || "",
        });
        if (events.length >= limit) break;
      }
      return { events, total: snapshot.events.length };
    },

    async "audit.list"(ctx) {
      const snap = await ctx.db.ref("adminAudit").orderByKey().limitToLast(200).get();
      const entries = Object.entries(snap.val() || {})
        .map(([id, entry]) => ({
          id,
          adminUid: entry?.adminUid || "",
          adminEmail: entry?.adminEmail || "",
          action: entry?.action || "",
          target: entry?.target || "",
          detail: entry?.detail || "",
          at: Number(entry?.at) || null,
        }))
        .sort((a, b) => (b.at || 0) - (a.at || 0));
      return { entries };
    },

    async health(ctx) {
      const variables = env();
      let database = true;
      let eventsStored = null;
      try {
        eventsStored = (await loadSnapshot(ctx)).totalEvents;
      } catch {
        database = false;
      }
      return {
        function: true,
        // Only whether it is set; the addresses themselves are never sent.
        adminEmailsConfigured: ctx.allowlist.size > 0,
        serviceAccountConfigured: Boolean(variables.FIREBASE_SERVICE_ACCOUNT_JSON),
        databaseUrlConfigured: Boolean(
          variables.FIREBASE_DATABASE_URL || variables.VITE_FIREBASE_DATABASE_URL,
        ),
        aiConfigured: Boolean(variables.GEMINI_API_KEY),
        database,
        eventsStored,
        eventRetentionDays: EVENT_RETENTION_DAYS,
        serverTime: now(),
      };
    },

    async "events.prune"(ctx) {
      const cutoff = now() - EVENT_RETENTION_DAYS * DAY;
      const tree = (await ctx.db.ref("usageEvents").get()).val() || {};
      const paths = [];
      Object.entries(tree).forEach(([uid, records]) =>
        Object.entries(records || {}).forEach(([id, event]) => {
          if (!(Number(event?.at) >= cutoff)) paths.push(`${uid}/${id}`);
        }),
      );
      for (let i = 0; i < paths.length; i += 500)
        await ctx.db
          .ref("usageEvents")
          .update(Object.fromEntries(paths.slice(i, i + 500).map((path) => [path, null])));
      await audit(ctx, "events.prune", "usageEvents", `${paths.length} removed`);
      cache = null;
      return { removed: paths.length };
    },

    // ------------------------------------------------------------ content

    async "content.get"(ctx) {
      const [drafts, published, overrides, announcement] = await Promise.all([
        ctx.db.ref("contentDrafts/blogPosts").get(),
        ctx.db.ref("content/blogPosts").get(),
        ctx.db.ref("content/blogOverrides").get(),
        ctx.db.ref("content/site/announcement").get(),
      ]);
      return {
        drafts: drafts.val() || {},
        published: published.val() || {},
        overrides: overrides.val() || {},
        announcement: announcement.val() || null,
      };
    },

    async "content.saveDraft"(ctx, params) {
      const slug = assertSlug(params.slug);
      const post = validatePost(params.post);
      const previous = params.previousSlug ? assertSlug(params.previousSlug) : slug;
      const [existing, live, old] = await Promise.all([
        ctx.db.ref(`contentDrafts/blogPosts/${slug}`).get(),
        ctx.db.ref(`content/blogPosts/${slug}`).get(),
        previous === slug
          ? null
          : ctx.db.ref(`contentDrafts/blogPosts/${previous}`).get(),
      ]);
      const renaming = previous !== slug;
      const isNew = params.isNew === true;
      if ((renaming || isNew) && (existing.exists() || live.exists()))
        throw fail("Another post already uses that web address.", 409, "SLUG_TAKEN");
      const oldDraft = old ? old.val() : null;
      if (renaming) {
        const oldLive = await ctx.db.ref(`content/blogPosts/${previous}`).get();
        if (oldLive.exists() || oldDraft?.publishedAt)
          throw fail(
            "The web address can't change after a post has been published.",
            400,
            "SLUG_LOCKED",
          );
      }
      const base = existing.val() || live.val() || oldDraft || {};
      const draft = {
        ...post,
        status: "draft",
        updatedAt: now(),
        ...(base.publishedAt ? { publishedAt: Number(base.publishedAt) } : {}),
      };
      const updates = { [`contentDrafts/blogPosts/${slug}`]: draft };
      if (renaming) updates[`contentDrafts/blogPosts/${previous}`] = null;
      await ctx.db.ref().update(updates);
      await audit(ctx, "content.saveDraft", slug);
      return { slug, draft };
    },

    async "content.publish"(ctx, params) {
      const slug = assertSlug(params.slug);
      const snap = await ctx.db.ref(`contentDrafts/blogPosts/${slug}`).get();
      if (!snap.exists()) throw fail("Save the post as a draft first.", 404, "NOT_FOUND");
      const draft = snap.val();
      const post = validatePost(draft, { strict: true });
      const publishedAt = Number(draft.publishedAt) || now();
      const updatedAt = now();
      const published = { ...post, publishedAt, updatedAt };
      await ctx.db.ref().update({
        [`content/blogPosts/${slug}`]: published,
        [`contentDrafts/blogPosts/${slug}`]: { ...post, status: "draft", publishedAt, updatedAt },
      });
      await audit(ctx, "content.publish", slug);
      return { slug, published };
    },

    async "content.unpublish"(ctx, params) {
      const slug = assertSlug(params.slug);
      const live = await ctx.db.ref(`content/blogPosts/${slug}`).get();
      const draft = await ctx.db.ref(`contentDrafts/blogPosts/${slug}`).get();
      const updates = { [`content/blogPosts/${slug}`]: null };
      // Keep the text: a post published without a draft becomes one.
      if (live.exists() && !draft.exists())
        updates[`contentDrafts/blogPosts/${slug}`] = { ...live.val(), status: "draft" };
      await ctx.db.ref().update(updates);
      await audit(ctx, "content.unpublish", slug);
      return { slug };
    },

    async "content.delete"(ctx, params) {
      const slug = assertSlug(params.slug);
      await ctx.db.ref().update({
        [`content/blogPosts/${slug}`]: null,
        [`contentDrafts/blogPosts/${slug}`]: null,
      });
      await audit(ctx, "content.delete", slug);
      return { slug };
    },

    async "content.setOverride"(ctx, params) {
      const slug = assertSlug(params.slug);
      const hidden = params.hidden === true;
      const featured = params.featured === true;
      const ref = ctx.db.ref(`content/blogOverrides/${slug}`);
      if (hidden || featured) await ref.set({ hidden, featured });
      else await ref.remove();
      await audit(
        ctx,
        "content.setOverride",
        slug,
        `hidden: ${hidden}, featured: ${featured}`,
      );
      return { slug, hidden, featured };
    },

    async "content.setAnnouncement"(ctx, params) {
      const announcement = { ...validateAnnouncement(params), updatedAt: now() };
      await ctx.db.ref("content/site/announcement").set(announcement);
      await audit(
        ctx,
        "content.setAnnouncement",
        "site/announcement",
        announcement.enabled ? "turned on" : "turned off",
      );
      return { announcement };
    },
  };

  return async (event, context) => {
    if (context) context.callbackWaitsForEmptyEventLoop = false;
    const respond = (response) => withCors(response, event);
    const error = (statusCode, message, errorCode) =>
      respond(json(statusCode, { success: false, error: message, errorCode }));

    if (event.httpMethod === "OPTIONS") return respond({ statusCode: 200, body: "" });
    if (event.httpMethod !== "POST")
      return error(405, "Method not allowed.", "METHOD_NOT_ALLOWED");

    const token = parseBearerToken(event);
    if (!token) return error(401, "Authentication required.", "AUTH_REQUIRED");

    let live;
    try {
      live = services();
    } catch (setupError) {
      console.error("admin: server is not configured", setupError?.code || setupError?.name);
      return error(
        503,
        "Admin tools are not configured on the server. Check the Firebase service account settings.",
        "NOT_CONFIGURED",
      );
    }

    let caller;
    try {
      caller = await live.auth.verifyIdToken(token, true);
    } catch {
      return error(401, "Please sign in again.", "AUTH_REQUIRED");
    }

    try {
      rateLimit(caller.uid);
      if (!event.body || event.body.length > MAX_BODY)
        throw fail("The request is empty or too large.");
      let body;
      try {
        body = JSON.parse(event.body);
      } catch {
        throw fail("The request could not be read.");
      }
      const { action, ...params } = body && typeof body === "object" ? body : {};
      const allowlist = parseAdminEmails(env().ADMIN_EMAILS);
      const admin = resolveAdmin(caller, allowlist);
      const ctx = { ...live, caller, allowlist };

      // First visit by an allowlisted address: store the claim, so database
      // rules recognise the account, and ask the browser to refresh its token.
      let refreshToken = false;
      if (admin.isAdmin && admin.via === "allowlist") {
        const record = await live.auth.getUser(caller.uid);
        await live.auth.setCustomUserClaims(caller.uid, {
          ...(record.customClaims || {}),
          admin: true,
        });
        refreshToken = true;
        await audit(ctx, "admins.bootstrap", caller.uid, "from ADMIN_EMAILS");
      }

      if (action === "whoami")
        return respond(
          json(200, {
            success: true,
            data: admin.isAdmin
              ? {
                  isAdmin: true,
                  uid: caller.uid,
                  email: caller.email || "",
                  via: admin.via,
                  refreshToken,
                }
              : { isAdmin: false },
          }),
        );

      if (!admin.isAdmin)
        return error(403, "You don't have access to the admin panel.", "NOT_ADMIN");

      if (typeof action !== "string" || !Object.hasOwn(actions, action))
        throw fail("Unknown admin action.", 400, "UNKNOWN_ACTION");

      const data = await actions[action](ctx, params);
      return respond(json(200, { success: true, data, refreshToken }));
    } catch (failure) {
      if (failure?.expose)
        return error(failure.statusCode || 400, failure.message, failure.code);
      if (failure?.code === "auth/user-not-found")
        return error(404, "That account no longer exists.", "USER_NOT_FOUND");
      // Log a short reason for the operator; never send internals to the browser.
      console.error("admin: action failed", failure?.code || failure?.message);
      return error(500, "Something went wrong on the server. Please try again.", "SERVER_ERROR");
    }
  };
};

exports.createHandler = createHandler;
exports.handler = createHandler();
