// Stands in for jobsService in browser tests: fixed listings, no network.
// `localStorage["mock.jobsFail"] = "1"` makes the next searches fail.

export class JobsError extends Error {
  constructor(message, { status = 0, code = "" } = {}) {
    super(message);
    this.name = "JobsError";
    this.status = status;
    this.code = code;
  }
}

const DAY = 86400000;
const NOW = Date.now();
const job = (n, title, company, description, extra = {}) => ({
  id: `mock-${n}`,
  title,
  company,
  location: "London",
  url: `https://jobs.example.com/listing/${n}`,
  postedAt: NOW - n * DAY,
  description,
  type: "Full-time",
  category: "Design",
  salaryMin: null,
  salaryMax: null,
  salaryCurrency: "GBP",
  salaryPeriod: "year",
  remote: false,
  ...extra,
});

const PAGE_ONE = [
  job(1, "Office Manager", "Northwind", "Run the front desk and keep the office supplied."),
  job(2, "Product Designer", "Lumen Labs", "Design flows in Figma, run user Research and build Prototyping skills across the team.", { salaryMin: 55000, salaryMax: 70000 }),
  job(3, "Senior Designer", "Harbor", "Own visual design for the marketing site.", { remote: true }),
];
const PAGE_TWO = [job(4, "Product Designer II", "Quill", "Work with engineers on a design system in Figma.")];

export const calls = [];

export const searchJobs = async (query) => {
  calls.push(query);
  window.__jobQueries = calls;
  await new Promise((resolve) => setTimeout(resolve, 20));
  if (window.localStorage.getItem("mock.jobsFail") === "1")
    throw new JobsError("We couldn't reach the job listings just now. Please try again in a moment.", { status: 502, code: "JOBS_UNAVAILABLE" });
  if (/zzz/i.test(query.what)) return { jobs: [], total: 0, nextCursor: "", attribution: { label: "Jobs by Adzuna", url: "https://www.adzuna.com/" }, remoteOnlySource: false };
  return structuredClone({
    jobs: query.cursor ? PAGE_TWO : PAGE_ONE,
    total: 4,
    nextCursor: query.cursor ? "" : "2",
    attribution: { name: "Adzuna", label: "Jobs by Adzuna", url: "https://www.adzuna.com/" },
    remoteOnlySource: false,
  });
};
