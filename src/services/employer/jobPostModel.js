// Shapes and checks for the employer side: a company profile, a job posting
// and how a posting appears among the job listings. Nothing here touches
// Firebase, so it is unit-tested directly (tests/employer.test.js).
// Keep the limits in step with database.rules.json.

import { JOB_COUNTRIES } from "../jobs/jobMatch";

export const JOB_TYPES = ["Full-time", "Part-time", "Contract", "Internship", "Temporary"];
export const SALARY_PERIODS = [
  { value: "year", label: "a year" },
  { value: "month", label: "a month" },
  { value: "hour", label: "an hour" },
];
export const SALARY_CURRENCIES = ["USD", "INR", "GBP", "EUR", "CAD", "AUD", "SGD", "NZD", "CHF", "PLN", "ZAR", "BRL", "MXN"];

export const LIMITS = {
  companyName: [2, 100],
  title: [3, 120],
  description: [30, 8000],
  location: 100,
  about: 2000,
  website: 200,
  email: 200,
  name: 120,
  phone: 40,
  note: 1500,
};

// Ids of postings made here, so they never collide with a job board's ids.
export const DIRECT_PREFIX = "mmf:";

const COUNTRY_CODES = new Set(JOB_COUNTRIES.map((country) => country.code));
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

const text = (value) => (typeof value === "string" ? value.trim() : "");

export const isEmail = (value) => EMAIL.test(text(value)) && text(value).length <= LIMITS.email;

/** "acme.com" → "https://acme.com"; "" when it is not a web address. */
export const normalizeWebsite = (value) => {
  const raw = text(value);
  if (!raw) return "";
  try {
    const url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
    if (!/^https?:$/.test(url.protocol) || !url.hostname.includes(".")) return "";
    return url.href.replace(/\/$/, "");
  } catch {
    return "";
  }
};

const between = (value, [min, max]) => value.length >= min && value.length <= max;

/** { values, errors }: `values` is ready to store when `errors` is empty. */
export const validateEmployer = (input = {}) => {
  const errors = {};
  const companyName = text(input.companyName);
  const contactEmail = text(input.contactEmail);
  const website = normalizeWebsite(input.website);
  const location = text(input.location);
  const about = text(input.about);

  if (!between(companyName, LIMITS.companyName))
    errors.companyName = "Enter your company name (2 to 100 characters).";
  if (!isEmail(contactEmail)) errors.contactEmail = "Enter a valid contact email address.";
  if (text(input.website) && (!website || website.length > LIMITS.website))
    errors.website = "Enter a web address like https://example.com, or leave this empty.";
  if (location.length > LIMITS.location) errors.location = "Keep the location under 100 characters.";
  if (about.length > LIMITS.about) errors.about = "Keep this under 2,000 characters.";

  const values = { companyName, contactEmail };
  if (website) values.website = website;
  if (location) values.location = location;
  if (about) values.about = about;
  return { values, errors };
};

const amount = (value) => {
  if (value === "" || value === null || value === undefined) return null;
  const number = Number(String(value).replace(/[,\s]/g, ""));
  return Number.isFinite(number) && number >= 0 && number <= 1e9 ? Math.round(number) : NaN;
};

/** { values, errors } for the posting form. */
export const validateJobPost = (input = {}) => {
  const errors = {};
  const title = text(input.title);
  const description = text(input.description);
  const location = text(input.location);
  const country = COUNTRY_CODES.has(input.country) ? input.country : "";
  const remote = Boolean(input.remote);
  const type = JOB_TYPES.includes(input.type) ? input.type : "";
  const salaryMin = amount(input.salaryMin);
  const salaryMax = amount(input.salaryMax);

  if (!between(title, LIMITS.title)) errors.title = "Enter the job title (3 to 120 characters).";
  if (description.length < LIMITS.description[0])
    errors.description = "Describe the role in at least a sentence or two (30 characters).";
  else if (description.length > LIMITS.description[1])
    errors.description = "Keep the description under 8,000 characters.";
  if (location.length > LIMITS.location) errors.location = "Keep the location under 100 characters.";
  else if (!location && !remote) errors.location = "Say where the job is based, or mark it as remote.";
  if (!type) errors.type = "Choose the type of employment.";
  if (Number.isNaN(salaryMin)) errors.salaryMin = "Enter a number, or leave this empty.";
  if (Number.isNaN(salaryMax)) errors.salaryMax = "Enter a number, or leave this empty.";
  else if (salaryMin && salaryMax && salaryMax < salaryMin)
    errors.salaryMax = "The top of the range is lower than the bottom.";

  const values = { title, description, remote, type };
  if (location) values.location = location;
  if (country) values.country = country;
  if (salaryMin || salaryMax) {
    if (salaryMin) values.salaryMin = salaryMin;
    if (salaryMax) values.salaryMax = salaryMax;
    values.salaryCurrency = SALARY_CURRENCIES.includes(input.salaryCurrency) ? input.salaryCurrency : "USD";
    values.salaryPeriod = SALARY_PERIODS.some((period) => period.value === input.salaryPeriod)
      ? input.salaryPeriod
      : "year";
  }
  return { values, errors };
};

/** What the applicant sends with their resume. */
export const validateApplication = (input = {}) => {
  const errors = {};
  const name = text(input.name);
  const email = text(input.email);
  const phone = text(input.phone);
  const note = text(input.note);
  if (!name || name.length > LIMITS.name) errors.name = "Enter your name.";
  if (!isEmail(email)) errors.email = "Enter the email address the employer should reply to.";
  if (phone.length > LIMITS.phone) errors.phone = "That phone number is too long.";
  if (note.length > LIMITS.note) errors.note = "Keep the note under 1,500 characters.";
  const values = { name, email };
  if (phone) values.phone = phone;
  if (note) values.note = note;
  return { values, errors };
};

/** A stored posting in the shape the job cards and the matcher use. */
export const toListing = (post, origin = "") => ({
  id: `${DIRECT_PREFIX}${post.id}`,
  postId: post.id,
  direct: true,
  employerUid: post.employerUid || "",
  status: post.status === "closed" ? "closed" : "open",
  title: post.title || "",
  company: post.company || "",
  location: post.location || (post.remote ? "Remote" : ""),
  country: post.country || "",
  url: `${origin}/jobs?post=${encodeURIComponent(post.id)}`,
  postedAt: post.createdAt || null,
  description: post.description || "",
  type: post.type || "",
  category: "",
  salaryMin: post.salaryMin ?? null,
  salaryMax: post.salaryMax ?? null,
  salaryCurrency: post.salaryCurrency || null,
  salaryPeriod: post.salaryPeriod || null,
  remote: Boolean(post.remote),
});

const NOISE = new Set(["and", "of", "the", "for", "in", "at", "to", "a", "an", "with"]);
const words = (value = "") =>
  (String(value).toLowerCase().match(/[a-z0-9+#]+/g) || []).filter(
    (word) => word.length > 1 && !NOISE.has(word),
  );

/**
 * Open postings relevant to a search. Deliberately generous: a posting is
 * kept when it mentions any word of the searched title, and the matcher then
 * ranks it. With no search yet, every open posting is shown.
 */
export const filterDirectJobs = (listings = [], query = null) => {
  const open = listings.filter((listing) => listing.status === "open");
  if (!query) return open;
  const wanted = words(query.what);
  return open.filter((listing) => {
    if (query.remoteOnly && !listing.remote) return false;
    if (listing.country && query.country && listing.country !== query.country && !listing.remote)
      return false;
    if (!wanted.length) return true;
    const have = new Set(words(`${listing.title} ${listing.description}`));
    return wanted.some((word) => have.has(word));
  });
};
