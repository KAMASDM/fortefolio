import { describe, expect, it } from "vitest";
import {
  DIRECT_PREFIX,
  filterDirectJobs,
  normalizeWebsite,
  toListing,
  validateApplication,
  validateEmployer,
  validateJobPost,
} from "../src/services/employer/jobPostModel";
import { rankJobs } from "../src/services/jobs/jobMatch";

const post = (extra = {}) => ({
  id: "abc",
  employerUid: "employer-1",
  title: "Frontend Developer",
  company: "Acme",
  description: "Build interfaces in React and TypeScript with our design team.",
  location: "Pune",
  country: "in",
  remote: false,
  type: "Full-time",
  status: "open",
  createdAt: 1700000000000,
  ...extra,
});

describe("employer profile", () => {
  it("requires a company name and a real email, and tidies the website", () => {
    expect(validateEmployer({}).errors).toMatchObject({
      companyName: expect.any(String),
      contactEmail: expect.any(String),
    });
    const { values, errors } = validateEmployer({
      companyName: "  Acme  ",
      contactEmail: " jobs@acme.com ",
      website: "acme.com/",
      location: "",
      about: "  ",
    });
    expect(errors).toEqual({});
    // Empty optional fields are left out: the database rules reject empty keys' types.
    expect(values).toEqual({ companyName: "Acme", contactEmail: "jobs@acme.com", website: "https://acme.com" });
  });

  it("rejects web addresses that are not http links", () => {
    expect(normalizeWebsite("javascript:alert(1)")).toBe("");
    expect(normalizeWebsite("not a site")).toBe("");
    expect(normalizeWebsite("http://example.org/careers")).toBe("http://example.org/careers");
    expect(validateEmployer({ companyName: "Acme", contactEmail: "a@b.co", website: "nope" }).errors.website).toBeTruthy();
  });
});

describe("job posting", () => {
  const valid = {
    title: "Frontend Developer",
    description: "Build interfaces in React with our design team.",
    location: "Pune",
    country: "in",
    type: "Full-time",
    remote: false,
  };

  it("accepts a complete posting and leaves out an empty salary", () => {
    const { values, errors } = validateJobPost({ ...valid, salaryMin: "", salaryMax: "", salaryCurrency: "INR" });
    expect(errors).toEqual({});
    expect(values).toEqual({ ...valid });
  });

  it("reads typed salary figures and checks the range", () => {
    const { values, errors } = validateJobPost({
      ...valid,
      salaryMin: "8,00,000",
      salaryMax: "1200000",
      salaryCurrency: "INR",
      salaryPeriod: "year",
    });
    expect(errors).toEqual({});
    expect(values).toMatchObject({ salaryMin: 800000, salaryMax: 1200000, salaryCurrency: "INR", salaryPeriod: "year" });
    expect(validateJobPost({ ...valid, salaryMin: "90", salaryMax: "50" }).errors.salaryMax).toBeTruthy();
    expect(validateJobPost({ ...valid, salaryMin: "lots" }).errors.salaryMin).toBeTruthy();
  });

  it("needs a title, a description, a type and a place or remote", () => {
    const { errors } = validateJobPost({ title: "QA", description: "short", type: "Gig", location: "" });
    expect(Object.keys(errors).sort()).toEqual(["description", "location", "title", "type"]);
    expect(validateJobPost({ ...valid, location: "", remote: true }).errors).toEqual({});
    expect(validateJobPost({ ...valid, country: "xx" }).values.country).toBeUndefined();
  });
});

describe("application details", () => {
  it("needs a name and an email; phone and note are optional", () => {
    expect(Object.keys(validateApplication({}).errors).sort()).toEqual(["email", "name"]);
    expect(validateApplication({ name: "Asha", email: "asha@example.com", phone: " ", note: " Hello " })).toEqual({
      values: { name: "Asha", email: "asha@example.com", note: "Hello" },
      errors: {},
    });
    expect(validateApplication({ name: "Asha", email: "a@b.co", note: "x".repeat(1501) }).errors.note).toBeTruthy();
  });
});

describe("postings among the job listings", () => {
  it("gives a posting the shape the job cards and matcher use", () => {
    const listing = toListing(post({ salaryMin: 10 }), "https://makemyforte.com");
    expect(listing).toMatchObject({
      id: `${DIRECT_PREFIX}abc`,
      postId: "abc",
      direct: true,
      status: "open",
      url: "https://makemyforte.com/jobs?post=abc",
      postedAt: 1700000000000,
      salaryMin: 10,
      salaryMax: null,
    });
    expect(toListing(post({ location: "", remote: true })).location).toBe("Remote");
    const [ranked] = rankJobs([listing], { what: "Frontend Developer", skills: ["React", "Go"] });
    expect(ranked.match.score).toBeGreaterThanOrEqual(70);
    expect(ranked.match.matched).toEqual(["React"]);
  });

  it("shows open postings that fit the search", () => {
    const listings = [
      toListing(post()),
      toListing(post({ id: "closed", status: "closed" })),
      toListing(post({ id: "nurse", title: "Staff Nurse", description: "Care for patients on the ward." })),
      toListing(post({ id: "uk", country: "gb", location: "Leeds" })),
      toListing(post({ id: "remote", country: "gb", location: "", remote: true })),
    ];
    const ids = (query) => filterDirectJobs(listings, query).map((listing) => listing.postId);
    // No search yet: everything that is open.
    expect(ids(null)).toEqual(["abc", "nurse", "uk", "remote"]);
    // A word of the searched title, in the right country; remote roles cross borders.
    expect(ids({ what: "Senior frontend engineer", country: "in" })).toEqual(["abc", "remote"]);
    expect(ids({ what: "developer", country: "in", remoteOnly: true })).toEqual(["remote"]);
    expect(ids({ what: "plumber", country: "in" })).toEqual([]);
  });
});
