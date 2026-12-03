// POST /.netlify/functions/jobs  { what, where, country, remoteOnly, cursor }
// Signed-in users only. Returns normalized job listings; see jobs-lib.js.

const {
  authenticateRequest,
  enforceRateLimit,
  rateLimitHeaders,
  withCors,
} = require("./security");
const { parseQuery, searchJobs } = require("./jobs-lib");

const json = (statusCode, body) => ({
  statusCode,
  headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  body: JSON.stringify(body),
});

const createHandler =
  ({
    authenticate = authenticateRequest,
    rateLimit = enforceRateLimit,
    search = searchJobs,
  } = {}) =>
  async (event) => {
    const respond = (response, headers) => withCors(response, event, headers);
    if (event.httpMethod === "OPTIONS") return respond({ statusCode: 200, body: "" });
    if (event.httpMethod !== "POST")
      return respond(json(405, { success: false, error: "Method not allowed" }));

    let limit = null;
    try {
      const user = await authenticate(event);
      if (!event.body || event.body.length > 2000) {
        return respond(
          json(400, { success: false, error: "That search is too long.", code: "INVALID_REQUEST" }),
        );
      }
      let body;
      try {
        body = JSON.parse(event.body);
      } catch {
        return respond(
          json(400, { success: false, error: "That search could not be read.", code: "INVALID_REQUEST" }),
        );
      }
      const query = parseQuery(body);
      limit = await rateLimit({ uid: user.uid, endpoint: "jobs", limit: 120 });
      const result = await search(query);
      return respond(json(200, { success: true, ...result }), rateLimitHeaders(limit));
    } catch (error) {
      const known = {
        AUTH_REQUIRED: [401, "Authentication required."],
        RATE_LIMITED: [429, "You've searched a lot in a short time. Please wait a few minutes and try again."],
        INVALID_REQUEST: [400, error.message],
        JOBS_UNAVAILABLE: [error.statusCode || 502, error.message],
      }[error.code];
      if (!known) console.error("Job search error:", error);
      const [statusCode, message] = known || [
        500,
        "We couldn't load jobs right now. Please try again.",
      ];
      return respond(
        json(statusCode, { success: false, error: message, code: error.code || "JOBS_ERROR" }),
        {
          ...rateLimitHeaders(limit),
          ...(error.retryAfter ? { "Retry-After": String(error.retryAfter) } : {}),
        },
      );
    }
  };

module.exports = { createHandler, handler: createHandler() };
