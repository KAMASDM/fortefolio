// Client for the admin function (netlify/functions/admin.js). The server
// decides who is an admin on every call; nothing here grants access.

import { auth } from "../firebaseConfig";

const ENDPOINT = "/.netlify/functions/admin";

const isLocal = () =>
  typeof window !== "undefined" &&
  /^(localhost|127\.0\.0\.1)$/.test(window.location.hostname);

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

const call = async (action, params = {}) => {
  const user = auth.currentUser;
  if (!user) throw new AdminError("Please sign in again.", { status: 401, code: "AUTH_REQUIRED" });

  let response;
  try {
    response = await fetch(ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${await user.getIdToken()}`,
      },
      body: JSON.stringify({ action, ...params }),
    });
  } catch {
    throw new AdminError(
      isLocal()
        ? FUNCTIONS_OFFLINE_MESSAGE
        : "Couldn't reach the server. Check your connection and try again.",
      { code: "NETWORK" },
    );
  }

  let result = null;
  try {
    result = await response.json();
  } catch {
    // Not JSON: usually a proxy or hosting error page.
  }

  // The Vite dev proxy answers 503 when `netlify dev` is not running.
  if (isLocal() && (response.status === 503 || response.status === 404) && result?.errorCode !== "NOT_CONFIGURED")
    throw new AdminError(FUNCTIONS_OFFLINE_MESSAGE, { status: response.status, code: "FUNCTIONS_OFFLINE" });

  if (!response.ok || !result?.success)
    throw new AdminError(
      result?.error || "The server couldn't complete that. Please try again.",
      { status: response.status, code: result?.errorCode || "" },
    );

  // The server has just stored the admin claim; pick it up.
  if (result.refreshToken || result.data?.refreshToken) {
    try {
      await user.getIdToken(true);
    } catch {
      // The next sign-in will carry the claim.
    }
  }
  return result.data;
};

const tzOffset = () => new Date().getTimezoneOffset();

export const whoAmI = () => call("whoami");
export const getOverview = ({ force = false } = {}) =>
  call("overview", { force, tzOffset: tzOffset() });
export const listUsers = ({ query = "", sort = "newest", offset = 0, limit = 25, force = false } = {}) =>
  call("users.list", { query, sort, offset, limit, force });
export const getUser = (uid) => call("users.get", { uid });
export const setUserDisabled = (uid, disabled) =>
  call("users.setDisabled", { uid, disabled });
export const deleteUser = (uid, confirmEmail) =>
  call("users.delete", { uid, confirmEmail });
export const listPublished = ({ force = false } = {}) => call("published.list", { force });
export const takedownPublished = (uid, resumeId) =>
  call("published.takedown", { uid, resumeId });
export const listAdmins = () => call("admins.list");
export const grantAdmin = (email) => call("admins.grant", { email });
export const revokeAdmin = (uid) => call("admins.revoke", { uid });
export const getRecentActivity = ({ limit = 100, type = "", force = false } = {}) =>
  call("activity.recent", { limit, type, force });
export const getAuditLog = () => call("audit.list");
export const getHealth = () => call("health");
export const pruneEvents = () => call("events.prune");

export const getContent = () => call("content.get");
export const saveDraft = ({ slug, previousSlug, isNew, post }) =>
  call("content.saveDraft", { slug, previousSlug, isNew, post });
export const publishPost = (slug) => call("content.publish", { slug });
export const unpublishPost = (slug) => call("content.unpublish", { slug });
export const deletePost = (slug) => call("content.delete", { slug });
export const setBlogOverride = (slug, { hidden, featured }) =>
  call("content.setOverride", { slug, hidden, featured });
export const saveAnnouncement = ({ enabled, text, href }) =>
  call("content.setAnnouncement", { enabled, text, href });
