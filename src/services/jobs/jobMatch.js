// Turns a resume into a job search and scores listings against it. Runs in
// the browser: the resume itself is never sent anywhere, only the job title,
// place and country the person searches for.

// Keep in step with COUNTRIES in netlify/functions/jobs-lib.js.
export const JOB_COUNTRIES = [
  { code: "in", name: "India", aliases: ["india", "bharat"] },
  { code: "us", name: "United States", aliases: ["united states", "usa", "u.s.", "america"] },
  { code: "gb", name: "United Kingdom", aliases: ["united kingdom", "uk", "england", "scotland", "wales", "london"] },
  { code: "ca", name: "Canada", aliases: ["canada"] },
  { code: "au", name: "Australia", aliases: ["australia"] },
  { code: "de", name: "Germany", aliases: ["germany", "deutschland"] },
  { code: "fr", name: "France", aliases: ["france"] },
  { code: "nl", name: "Netherlands", aliases: ["netherlands", "holland"] },
  { code: "es", name: "Spain", aliases: ["spain", "españa"] },
  { code: "it", name: "Italy", aliases: ["italy", "italia"] },
  { code: "at", name: "Austria", aliases: ["austria"] },
  { code: "be", name: "Belgium", aliases: ["belgium"] },
  { code: "ch", name: "Switzerland", aliases: ["switzerland"] },
  { code: "pl", name: "Poland", aliases: ["poland"] },
  { code: "sg", name: "Singapore", aliases: ["singapore"] },
  { code: "nz", name: "New Zealand", aliases: ["new zealand"] },
  { code: "za", name: "South Africa", aliases: ["south africa"] },
  { code: "br", name: "Brazil", aliases: ["brazil", "brasil"] },
  { code: "mx", name: "Mexico", aliases: ["mexico", "méxico"] },
];

const CODES = new Set(JOB_COUNTRIES.map((country) => country.code));

const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// A term bounded by anything that is not part of a word, so "Java" does not
// match "JavaScript" and "C++" or "C#" still match themselves.
const containsTerm = (text, term) =>
  new RegExp(`(^|[^a-z0-9+#])${escapeRegExp(term)}($|[^a-z0-9+#])`, "i").test(text);

/**
 * The country to search in: named in the resume's location if possible,
 * otherwise the browser's region, otherwise the United States.
 */
export const guessCountry = (location = "", locale = "") => {
  const place = String(location).toLowerCase();
  const named = JOB_COUNTRIES.find((country) =>
    country.aliases.some((alias) => containsTerm(place, alias)),
  );
  if (named) return named.code;
  const region = String(locale).split("-")[1]?.toLowerCase();
  return CODES.has(region) ? region : "us";
};

/** "Vadodara, Gujarat, India" → "Vadodara": the part a job board understands. */
export const cityOf = (location = "") => String(location).split(",")[0].trim().slice(0, 80);

const latestRole = (experience = []) => {
  const roles = (Array.isArray(experience) ? experience : []).filter(
    (item) => item && typeof item.position === "string" && item.position.trim(),
  );
  const current = roles.find((item) => item.current);
  if (current) return current.position.trim();
  return (
    [...roles].sort((a, b) =>
      String(b.endDate || b.startDate || "").localeCompare(String(a.endDate || a.startDate || "")),
    )[0]?.position.trim() || ""
  );
};

/** What to search for, and what to compare listings against. */
export const resumeProfile = (resumeData = {}, locale = "") => {
  const info = resumeData.personalInfo || {};
  const skills = [
    ...new Set(
      (Array.isArray(resumeData.skills) ? resumeData.skills : [])
        .flatMap((group) => (Array.isArray(group?.skills) ? group.skills : []))
        .filter((skill) => typeof skill === "string")
        .map((skill) => skill.trim())
        .filter((skill) => skill.length > 1 && skill.length <= 40),
    ),
  ];
  const location = typeof info.location === "string" ? info.location : "";
  return {
    what: (typeof info.jobTitle === "string" && info.jobTitle.trim()) || latestRole(resumeData.experience),
    where: cityOf(location),
    country: guessCountry(location, locale),
    skills,
  };
};

const TITLE_NOISE = new Set(["and", "of", "the", "for", "in", "at", "to", "a", "an", "with"]);

const titleWords = (title = "") =>
  (String(title).toLowerCase().match(/[a-z0-9+#]+/g) || []).filter(
    (word) => !TITLE_NOISE.has(word),
  );

/**
 * How well a listing fits: the share of the searched title's words found in
 * the job title, and how many of the resume's skills the listing mentions.
 * Listings often carry only a short excerpt, so five matched skills counts
 * as a full skills score.
 */
export const scoreJob = (job, { what = "", skills = [] } = {}) => {
  const wanted = titleWords(what);
  const have = new Set(titleWords(job.title));
  const titleScore = wanted.length
    ? wanted.filter((word) => have.has(word)).length / wanted.length
    : null;

  const text = `${job.title} ${job.category || ""} ${job.description || ""}`;
  const matched = skills.filter((skill) => containsTerm(text, skill));
  const skillScore = skills.length
    ? Math.min(1, matched.length / Math.min(skills.length, 5))
    : null;

  let score = 0;
  if (titleScore !== null && skillScore !== null) score = titleScore * 0.6 + skillScore * 0.4;
  else if (titleScore !== null) score = titleScore;
  else if (skillScore !== null) score = skillScore;

  const percent = Math.round(score * 100);
  return {
    score: percent,
    matched,
    label: percent >= 70 ? "Strong match" : percent >= 40 ? "Good match" : "Possible match",
  };
};

/** Scored listings, best fit first; ties keep the provider's own order. */
export const rankJobs = (jobs = [], profile) =>
  jobs
    .map((job, index) => ({ job, index, match: scoreJob(job, profile) }))
    .sort((a, b) => b.match.score - a.match.score || a.index - b.index)
    .map(({ job, match }) => ({ ...job, match }));

const PERIOD_SUFFIX = { year: "a year", month: "a month", week: "a week", hour: "an hour" };

/** "₹8,00,000 – ₹12,00,000 a year", or "" when the employer gave no figure. */
export const formatSalary = (job, locale) => {
  const { salaryMin: min, salaryMax: max, salaryCurrency: currency } = job;
  if (!min && !max) return "";
  const format = (amount) => {
    try {
      return new Intl.NumberFormat(locale, {
        style: "currency",
        currency: currency || "USD",
        maximumFractionDigits: 0,
      }).format(amount);
    } catch {
      return String(amount);
    }
  };
  const range = min && max && min !== max ? `${format(min)} – ${format(max)}` : format(min || max);
  const suffix = PERIOD_SUFFIX[job.salaryPeriod];
  return suffix ? `${range} ${suffix}` : range;
};

const DAY = 86400000;

export const formatPosted = (postedAt, now = Date.now()) => {
  if (!postedAt) return "";
  const days = Math.floor((now - postedAt) / DAY);
  if (days <= 0) return "Posted today";
  if (days === 1) return "Posted yesterday";
  if (days < 30) return `Posted ${days} days ago`;
  return "Posted over a month ago";
};
