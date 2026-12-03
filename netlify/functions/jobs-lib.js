// Job listings for the /jobs page. Pure helpers, kept apart from the handler
// so they can be tested without Firebase or the network.
//
// Two sources:
//   * Adzuna, when ADZUNA_APP_ID and ADZUNA_APP_KEY are set: listings by
//     country and place.
//   * Jobicy otherwise: remote roles only, no key needed.
// Both require that their name is credited and that "Apply" opens the
// listing URL they return, so every job keeps `url` and results carry
// `attribution`.

// Countries Adzuna serves, with the currency its salaries are quoted in.
const COUNTRIES = {
  in: { name: "India", currency: "INR" },
  us: { name: "United States", currency: "USD" },
  gb: { name: "United Kingdom", currency: "GBP" },
  ca: { name: "Canada", currency: "CAD" },
  au: { name: "Australia", currency: "AUD" },
  de: { name: "Germany", currency: "EUR" },
  fr: { name: "France", currency: "EUR" },
  nl: { name: "Netherlands", currency: "EUR" },
  es: { name: "Spain", currency: "EUR" },
  it: { name: "Italy", currency: "EUR" },
  at: { name: "Austria", currency: "EUR" },
  be: { name: "Belgium", currency: "EUR" },
  ch: { name: "Switzerland", currency: "CHF" },
  pl: { name: "Poland", currency: "PLN" },
  sg: { name: "Singapore", currency: "SGD" },
  nz: { name: "New Zealand", currency: "NZD" },
  za: { name: "South Africa", currency: "ZAR" },
  br: { name: "Brazil", currency: "BRL" },
  mx: { name: "Mexico", currency: "MXN" },
};

const PAGE_SIZE = 20;
const DESCRIPTION_MAX = 3000;
const CACHE_MS = 10 * 60 * 1000;
const CACHE_MAX = 200;

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

/** HTML or text from a provider, as plain text with tidy spacing. */
const cleanText = (value, max = DESCRIPTION_MAX) => {
  if (typeof value !== "string") return "";
  const text = value
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<\/(p|div|li|h[1-6]|ul|ol|br)\s*>|<br\s*\/?>/gi, " ")
    .replace(/<[^>]*>/g, "")
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code) || 32))
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16) || 32))
    .replace(/&([a-z]+);/gi, (match, name) => ENTITIES[name.toLowerCase()] ?? match)
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001f\u007f]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
};

const plainField = (value, max) =>
  cleanText(typeof value === "string" ? value : "", max + 1).slice(0, max);

/** Only http(s) links ever reach the page. */
const safeUrl = (value) => {
  try {
    const url = new URL(String(value));
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : "";
  } catch {
    return "";
  }
};

const toTime = (value) => {
  const time = Date.parse(value);
  return Number.isFinite(time) ? time : null;
};

const toAmount = (value) => {
  const amount = Number(value);
  return Number.isFinite(amount) && amount > 0 ? Math.round(amount) : null;
};

/** Validates what the browser sent. Throws a 400 for anything unusable. */
const parseQuery = (body = {}) => {
  const what = plainField(body.what, 80);
  const where = plainField(body.where, 80);
  if (what.length < 2) {
    const error = new Error("Enter a job title or keyword to search for.");
    error.statusCode = 400;
    error.code = "INVALID_REQUEST";
    throw error;
  }
  const country = String(body.country || "").toLowerCase();
  const cursor = typeof body.cursor === "string" ? body.cursor : "";
  return {
    what,
    where,
    country: COUNTRIES[country] ? country : "us",
    remoteOnly: body.remoteOnly === true,
    cursor: /^[A-Za-z0-9_\-=.]{1,400}$/.test(cursor) ? cursor : "",
  };
};

const activeProvider = (env = process.env) =>
  env.ADZUNA_APP_ID && env.ADZUNA_APP_KEY ? "adzuna" : "jobicy";

// ---------------------------------------------------------------- Adzuna

const adzunaRequest = (query, env) => {
  const page = Math.min(50, Math.max(1, Number(query.cursor) || 1));
  const params = new URLSearchParams({
    app_id: env.ADZUNA_APP_ID,
    app_key: env.ADZUNA_APP_KEY,
    results_per_page: String(PAGE_SIZE),
    what: query.remoteOnly ? `${query.what} remote` : query.what,
    max_days_old: "45",
    sort_by: "relevance",
    "content-type": "application/json",
  });
  if (query.where) params.set("where", query.where);
  return {
    page,
    url: `https://api.adzuna.com/v1/api/jobs/${query.country}/search/${page}?${params}`,
  };
};

const CONTRACT_LABELS = {
  full_time: "Full-time",
  part_time: "Part-time",
  permanent: "Permanent",
  contract: "Contract",
};

const normalizeAdzuna = (payload, query, page) => {
  const results = Array.isArray(payload?.results) ? payload.results : [];
  const total = Number(payload?.count) || 0;
  const jobs = results
    .map((item) => {
      // Adzuna fills gaps with an estimate; only show what the employer gave.
      const stated = String(item.salary_is_predicted) !== "1";
      return {
        id: `adzuna-${item.id}`,
        title: plainField(item.title, 160),
        company: plainField(item.company?.display_name, 120),
        location: plainField(item.location?.display_name, 120),
        url: safeUrl(item.redirect_url),
        postedAt: toTime(item.created),
        description: cleanText(item.description),
        type: [CONTRACT_LABELS[item.contract_time], CONTRACT_LABELS[item.contract_type]]
          .filter(Boolean)
          .join(" · "),
        category: plainField(item.category?.label, 80),
        salaryMin: stated ? toAmount(item.salary_min) : null,
        salaryMax: stated ? toAmount(item.salary_max) : null,
        salaryCurrency: COUNTRIES[query.country].currency,
        // Adzuna does not say whether a figure is yearly, daily or hourly.
        salaryPeriod: "",
        remote: /\bremote\b|work from home/i.test(`${item.title} ${item.location?.display_name || ""}`),
      };
    })
    .filter((job) => job.title && job.url);
  return {
    jobs,
    total,
    nextCursor: page * PAGE_SIZE < total && page < 50 ? String(page + 1) : "",
  };
};

// ---------------------------------------------------------------- Jobicy

const jobicyRequest = (query) => {
  const params = new URLSearchParams({ count: String(PAGE_SIZE), tag: query.what });
  if (query.cursor) params.set("cursor", query.cursor);
  return { url: `https://jobicy.com/api/jobs?${params}` };
};

const PERIODS = { yearly: "year", monthly: "month", weekly: "week", hourly: "hour" };

const normalizeJobicy = (payload) => {
  const results = Array.isArray(payload?.jobs) ? payload.jobs : [];
  const jobs = results
    .map((item) => ({
      id: `jobicy-${item.id}`,
      title: plainField(item.jobTitle, 160),
      company: plainField(item.companyName, 120),
      location: plainField(item.jobGeo, 120) || "Anywhere",
      url: safeUrl(item.url),
      postedAt: toTime(item.pubDate),
      description: cleanText(item.jobDescription || item.jobExcerpt),
      type: (Array.isArray(item.jobType) ? item.jobType : [item.jobType])
        .filter((entry) => typeof entry === "string")
        .map((entry) => plainField(entry, 30))
        .join(" · "),
      category: (Array.isArray(item.jobIndustry) ? item.jobIndustry : [])
        .filter((entry) => typeof entry === "string")
        .map((entry) => plainField(entry, 60))
        .slice(0, 2)
        .join(", "),
      salaryMin: toAmount(item.salaryMin),
      salaryMax: toAmount(item.salaryMax),
      salaryCurrency: /^[A-Z]{3}$/.test(item.salaryCurrency || "") ? item.salaryCurrency : "",
      salaryPeriod: PERIODS[item.salaryPeriod] || "year",
      remote: true,
    }))
    .filter((job) => job.title && job.url);
  return {
    jobs,
    // Jobicy reports the page size, not the number of matches.
    total: null,
    nextCursor:
      payload?.hasMore && typeof payload.nextCursor === "string" ? payload.nextCursor : "",
  };
};

const ATTRIBUTION = {
  adzuna: { name: "Adzuna", label: "Jobs by Adzuna", url: "https://www.adzuna.com/" },
  jobicy: { name: "Jobicy", label: "Remote jobs from Jobicy", url: "https://jobicy.com/" },
};

// ---------------------------------------------------------------- search

const cache = new Map();

const providerError = (statusCode = 502) => {
  const error = new Error(
    "We couldn't reach the job listings just now. Please try again in a moment.",
  );
  error.statusCode = statusCode;
  error.code = "JOBS_UNAVAILABLE";
  return error;
};

/**
 * Runs one search. `fetchImpl` and `now` are injectable for tests.
 * Only the job title, place and country ever leave the server; nothing
 * about the person searching is sent to the listing provider.
 */
const searchJobs = async (
  query,
  { env = process.env, fetchImpl = fetch, now = Date.now, timeoutMs = 8000 } = {},
) => {
  const provider = activeProvider(env);
  const key = JSON.stringify([provider, query]);
  const hit = cache.get(key);
  if (hit && now() - hit.at < CACHE_MS) return hit.value;

  const request = provider === "adzuna" ? adzunaRequest(query, env) : jobicyRequest(query);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let payload;
  try {
    const response = await fetchImpl(request.url, {
      headers: { Accept: "application/json", "User-Agent": "resume-builder-jobs/1.0" },
      signal: controller.signal,
    });
    if (!response.ok) throw providerError(response.status === 429 ? 503 : 502);
    payload = await response.json();
  } catch (error) {
    if (error.code === "JOBS_UNAVAILABLE") throw error;
    throw providerError();
  } finally {
    clearTimeout(timer);
  }

  const normalized =
    provider === "adzuna"
      ? normalizeAdzuna(payload, query, request.page)
      : normalizeJobicy(payload);
  const value = {
    provider,
    attribution: ATTRIBUTION[provider],
    // True when the source has no listings tied to a place.
    remoteOnlySource: provider === "jobicy",
    ...normalized,
  };

  if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value);
  cache.set(key, { at: now(), value });
  return value;
};

module.exports = {
  COUNTRIES,
  PAGE_SIZE,
  activeProvider,
  cleanText,
  normalizeAdzuna,
  normalizeJobicy,
  parseQuery,
  safeUrl,
  searchJobs,
  _cache: cache,
};
