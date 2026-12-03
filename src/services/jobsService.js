// Client for the job search function (netlify/functions/jobs.js).

import { auth } from "../firebaseConfig";

const ENDPOINT = "/.netlify/functions/jobs";

export class JobsError extends Error {
  constructor(message, { status = 0, code = "" } = {}) {
    super(message);
    this.name = "JobsError";
    this.status = status;
    this.code = code;
  }
}

const UNAVAILABLE = "We couldn't load jobs right now. Please try again in a moment.";

/**
 * Searches job listings. Sends only the job title, place and country.
 * Resolves to { jobs, total, nextCursor, attribution, remoteOnlySource }.
 */
export const searchJobs = async ({ what, where = "", country = "us", remoteOnly = false, cursor = "" }) => {
  const user = auth.currentUser;
  if (!user) throw new JobsError("Please sign in again to search jobs.", { status: 401, code: "AUTH_REQUIRED" });

  let response;
  try {
    response = await fetch(ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${await user.getIdToken()}`,
      },
      body: JSON.stringify({ what, where, country, remoteOnly, cursor }),
    });
  } catch {
    throw new JobsError(
      typeof navigator !== "undefined" && navigator.onLine === false
        ? "You're offline. Reconnect to search for jobs."
        : UNAVAILABLE,
      { code: "NETWORK" },
    );
  }

  let result = null;
  try {
    result = await response.json();
  } catch {
    // Not JSON: the function is not running (for example plain `vite dev`).
  }
  if (!response.ok || !result?.success) {
    throw new JobsError(result?.error || UNAVAILABLE, {
      status: response.status,
      code: result?.code || "JOBS_ERROR",
    });
  }
  return {
    jobs: Array.isArray(result.jobs) ? result.jobs : [],
    total: typeof result.total === "number" ? result.total : null,
    nextCursor: result.nextCursor || "",
    attribution: result.attribution || null,
    remoteOnlySource: Boolean(result.remoteOnlySource),
  };
};
