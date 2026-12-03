import { createRequire } from "node:module";
import { beforeEach, describe, expect, it } from "vitest";
import {
  cityOf,
  formatPosted,
  formatSalary,
  guessCountry,
  rankJobs,
  resumeProfile,
  scoreJob,
} from "../src/services/jobs/jobMatch";

const require = createRequire(import.meta.url);
const lib = require("../netlify/functions/jobs-lib.js");
const { createHandler } = require("../netlify/functions/jobs.js");

const ok = (payload) => async () => ({ ok: true, status: 200, json: async () => payload });

describe("job search function", () => {
  beforeEach(() => lib._cache.clear());

  it("validates and trims the search", () => {
    expect(() => lib.parseQuery({ what: " " })).toThrow(/job title/);
    expect(
      lib.parseQuery({ what: "  <b>React</b> developer ", where: "Pune", country: "IN", cursor: "a b" }),
    ).toEqual({ what: "React developer", where: "Pune", country: "in", remoteOnly: false, cursor: "" });
    expect(lib.parseQuery({ what: "nurse", country: "xx" }).country).toBe("us");
  });

  it("turns provider HTML into plain text and rejects unsafe links", () => {
    expect(lib.cleanText("<p>Build &amp; ship</p><script>alert(1)</script><li>Fast&#33;</li>")).toBe(
      "Build & ship Fast!",
    );
    expect(lib.cleanText("x".repeat(50), 10)).toHaveLength(10);
    expect(lib.safeUrl("javascript:alert(1)")).toBe("");
    expect(lib.safeUrl("https://example.com/a")).toBe("https://example.com/a");
  });

  it("uses Jobicy without keys and never sends more than the search", async () => {
    let requested;
    const result = await lib.searchJobs(lib.parseQuery({ what: "designer", where: "Pune", country: "in" }), {
      env: {},
      fetchImpl: async (url) => {
        requested = url;
        return ok({
          hasMore: true,
          nextCursor: "abc",
          jobs: [
            { id: 7, jobTitle: "Product Designer", companyName: "Acme", jobGeo: "APAC", url: "https://jobicy.com/jobs/7", pubDate: "2026-12-01T00:00:00+00:00", jobDescription: "<p>Figma</p>", jobType: ["Full-Time"], salaryMin: 10, salaryMax: 20, salaryCurrency: "USD", salaryPeriod: "hourly" },
            { id: 8, jobTitle: "No link", url: "javascript:1" },
          ],
        })();
      },
    });
    expect(requested).toBe("https://jobicy.com/api/jobs?count=20&tag=designer");
    expect(result.provider).toBe("jobicy");
    expect(result.remoteOnlySource).toBe(true);
    expect(result.attribution.name).toBe("Jobicy");
    expect(result.nextCursor).toBe("abc");
    expect(result.jobs).toHaveLength(1);
    expect(result.jobs[0]).toMatchObject({ id: "jobicy-7", description: "Figma", remote: true, salaryPeriod: "hour", type: "Full-Time" });
  });

  it("uses Adzuna when keys are set, pages by number and hides predicted pay", async () => {
    let requested;
    const env = { ADZUNA_APP_ID: "id", ADZUNA_APP_KEY: "key" };
    const result = await lib.searchJobs(lib.parseQuery({ what: "nurse", where: "Leeds", country: "gb", remoteOnly: true }), {
      env,
      fetchImpl: async (url) => {
        requested = new URL(url);
        return ok({
          count: 45,
          results: [
            { id: "1", title: "<strong>Nurse</strong>", company: { display_name: "NHS" }, location: { display_name: "Leeds" }, redirect_url: "https://www.adzuna.co.uk/land/1", created: "2026-11-30T10:00:00Z", description: "Care", contract_time: "full_time", salary_min: 30000, salary_max: 35000, salary_is_predicted: "1" },
            { id: "2", title: "Remote Nurse Advisor", redirect_url: "https://www.adzuna.co.uk/land/2", salary_min: 30000, salary_max: 35000, salary_is_predicted: "0" },
          ],
        })();
      },
    });
    expect(requested.pathname).toBe("/v1/api/jobs/gb/search/1");
    expect(requested.searchParams.get("what")).toBe("nurse remote");
    expect(requested.searchParams.get("where")).toBe("Leeds");
    expect(result.total).toBe(45);
    expect(result.nextCursor).toBe("2");
    expect(result.jobs[0]).toMatchObject({ title: "Nurse", company: "NHS", salaryMin: null, type: "Full-time" });
    expect(result.jobs[1]).toMatchObject({ salaryMin: 30000, salaryCurrency: "GBP", salaryPeriod: "", remote: true });
  });

  it("caches a repeated search and reports provider failures plainly", async () => {
    let count = 0;
    const fetchImpl = async () => (count++, ok({ jobs: [] })());
    const query = lib.parseQuery({ what: "chef" });
    await lib.searchJobs(query, { env: {}, fetchImpl });
    await lib.searchJobs(query, { env: {}, fetchImpl });
    expect(count).toBe(1);
    await expect(
      lib.searchJobs(lib.parseQuery({ what: "pilot" }), { env: {}, fetchImpl: async () => ({ ok: false, status: 500 }) }),
    ).rejects.toMatchObject({ code: "JOBS_UNAVAILABLE", statusCode: 502 });
  });

  it("requires sign-in and maps errors to status codes", async () => {
    const event = (body) => ({ httpMethod: "POST", headers: {}, body: JSON.stringify(body) });
    const denied = createHandler({
      authenticate: async () => {
        throw Object.assign(new Error("Authentication required."), { code: "AUTH_REQUIRED" });
      },
    });
    expect((await denied(event({ what: "chef" }))).statusCode).toBe(401);

    const seen = [];
    const handler = createHandler({
      authenticate: async () => ({ uid: "u1" }),
      rateLimit: async (options) => (seen.push(options), { limit: 120, remaining: 119, reset: 1 }),
      search: async (query) => ({ provider: "jobicy", jobs: [], total: null, nextCursor: "", query }),
    });
    expect((await handler(event({ what: "" }))).statusCode).toBe(400);
    expect(seen).toHaveLength(0);
    const good = await handler(event({ what: "chef" }));
    expect(good.statusCode).toBe(200);
    expect(JSON.parse(good.body)).toMatchObject({ success: true, provider: "jobicy" });
    expect(seen[0]).toMatchObject({ uid: "u1", endpoint: "jobs" });
    expect((await handler({ httpMethod: "GET", headers: {} })).statusCode).toBe(405);
  });
});

describe("matching jobs to a resume", () => {
  const resume = {
    personalInfo: { location: "Vadodara, Gujarat, India" },
    experience: [
      { position: "Junior Developer", startDate: "2019-01", endDate: "2021-01" },
      { position: "Frontend Developer", startDate: "2021-02", current: true },
    ],
    skills: [{ name: "Tech", skills: ["React", "Java", "C++", " TypeScript "] }, { skills: ["React"] }],
  };

  it("builds the search from the resume", () => {
    expect(resumeProfile(resume)).toEqual({
      what: "Frontend Developer",
      where: "Vadodara",
      country: "in",
      skills: ["React", "Java", "C++", "TypeScript"],
    });
    expect(resumeProfile({ personalInfo: { jobTitle: "Nurse" } }, "en-GB")).toMatchObject({ what: "Nurse", country: "gb" });
    expect(resumeProfile(undefined)).toMatchObject({ what: "", skills: [] });
    expect(guessCountry("Austin, TX", "en-XX")).toBe("us");
    expect(cityOf("Leeds, UK")).toBe("Leeds");
  });

  it("scores on title and whole-word skills", () => {
    const profile = resumeProfile(resume);
    const match = scoreJob(
      { title: "Senior Frontend Developer", description: "React, JavaScript and C++ experience." },
      profile,
    );
    expect(match.matched).toEqual(["React", "C++"]); // not Java from JavaScript
    expect(match.score).toBe(80);
    expect(match.label).toBe("Strong match");
    expect(scoreJob({ title: "Chef", description: "" }, profile).score).toBe(0);
    expect(scoreJob({ title: "Chef" }, { what: "", skills: [] }).score).toBe(0);
  });

  it("ranks best fit first and keeps provider order on ties", () => {
    const ranked = rankJobs(
      [{ id: "a", title: "Chef" }, { id: "b", title: "Frontend Developer" }, { id: "c", title: "Baker" }],
      resumeProfile(resume),
    );
    expect(ranked.map((job) => job.id)).toEqual(["b", "a", "c"]);
  });

  it("formats pay and dates", () => {
    expect(formatSalary({ salaryMin: 50000, salaryMax: 60000, salaryCurrency: "USD", salaryPeriod: "year" }, "en-US")).toBe("$50,000 – $60,000 a year");
    expect(formatSalary({ salaryMin: null, salaryMax: null })).toBe("");
    expect(formatSalary({ salaryMin: 280, salaryMax: 280, salaryCurrency: "GBP", salaryPeriod: "" }, "en-GB")).toBe("£280");
    expect(formatPosted(1000, 1000 + 3 * 86400000)).toBe("Posted 3 days ago");
    expect(formatPosted(null)).toBe("");
  });
});

describe("service account parsing", () => {
  const { parseServiceAccount } = require("../netlify/functions/security.js");
  const json = '{"type":"service_account","project_id":"demo","private_key":"a\\nb"}';

  it("accepts the value with or without wrapping quotes", () => {
    for (const raw of [json, `'${json}'`, `"${json}"`, `  '${json}'\n`])
      expect(parseServiceAccount(raw)).toEqual({ type: "service_account", project_id: "demo", private_key: "a\nb" });
    expect(() => parseServiceAccount("'not json'")).toThrow();
  });
});
