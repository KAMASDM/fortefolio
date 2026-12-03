import { beforeEach, describe, expect, it, vi } from "vitest";

const databaseMocks = vi.hoisted(() => ({
  get: vi.fn(),
  ref: vi.fn((_database, path) => ({ path })),
  set: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
  push: vi.fn(),
  serverTimestamp: vi.fn(() => ({ ".sv": "timestamp" })),
  onValue: vi.fn(),
  off: vi.fn(),
}));

vi.mock("firebase/database", () => databaseMocks);
vi.mock("../src/firebaseConfig", () => ({ database: {} }));

import {
  deleteResume,
  duplicateResume,
  getPublishedResumeBySlug,
  isSlugAvailable,
  publishResume,
  saveResume,
  unpublishResume,
} from "../src/services/resumeService";

describe("resume persistence and sharing service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("saves resume data and canonical presentation atomically", async () => {
    await saveResume("user-1", "resume-1", {
      resumeData: { personalInfo: { fullName: "Ada" } },
      title: "Engineer",
      createdAt: 123,
      presentation: { template: "classic", colorScheme: "blue" },
    });

    expect(databaseMocks.update).toHaveBeenCalledWith(
      { path: "users/user-1/resumes/resume-1" },
      expect.objectContaining({
        resumeData: { personalInfo: { fullName: "Ada" } },
        "metadata/title": "Engineer",
        "metadata/presentation": {
          template: "classic",
          colorScheme: "blue",
        },
      }),
    );
  });

  // Answers each read by path, like the database would.
  const mockDatabase = (records) =>
    databaseMocks.get.mockImplementation(async ({ path }) => {
      const value = path.split("/").reduce((node, key) => node?.[key], records);
      return { exists: () => value != null, val: () => value ?? null };
    });
  const lastUpdate = () => databaseMocks.update.mock.calls.at(-1)[1];
  const resume = (metadata = {}) => ({
    resumeData: { personalInfo: { fullName: "Ada Lovelace", jobTitle: "Engineer" } },
    metadata: { title: "Engineer", ...metadata },
  });

  it("publishes a separate snapshot and marks the private record shared", async () => {
    mockDatabase({ users: { "user-1": { resumes: { "resume-1": resume() } } } });

    const snapshot = await publishResume("user-1", "resume-1");

    expect(databaseMocks.update).toHaveBeenCalledTimes(1);
    expect(databaseMocks.update).toHaveBeenCalledWith(
      { path: undefined },
      expect.objectContaining({
        "publicResumes/user-1/resume-1": expect.objectContaining({
          title: "Engineer",
          indexable: false,
        }),
        "users/user-1/resumes/resume-1/metadata/shared": true,
      }),
    );
    // A readable link is reserved and remembered with the resume.
    expect(snapshot.slug).toMatch(/^ada-lovelace-engineer-[a-z0-9]{6}$/);
    const updates = lastUpdate();
    expect(updates[`publicSlugs/${snapshot.slug}`]).toEqual({
      uid: "user-1",
      resumeId: "resume-1",
      createdAt: { ".sv": "timestamp" },
    });
    expect(updates["users/user-1/resumes/resume-1/metadata/sharing"]).toMatchObject({
      slug: snapshot.slug,
      indexable: false,
    });
  });

  it("keeps the same link when a resume is published again", async () => {
    const slug = "ada-lovelace-engineer-k3x9wq";
    mockDatabase({
      users: { "user-1": { resumes: { "resume-1": resume({ sharing: { slug } }) } } },
      publicSlugs: { [slug]: { uid: "user-1", resumeId: "resume-1" } },
    });
    const snapshot = await publishResume("user-1", "resume-1", { indexable: true });
    expect(snapshot.slug).toBe(slug);
    expect(snapshot.indexable).toBe(true);
    expect(Object.keys(lastUpdate()).filter((key) => key.startsWith("publicSlugs/"))).toEqual([
      `publicSlugs/${slug}`,
    ]);
  });

  it("renames the readable part, keeps the suffix and frees the old link", async () => {
    const slug = "ada-lovelace-engineer-k3x9wq";
    mockDatabase({
      users: { "user-1": { resumes: { "resume-1": resume({ sharing: { slug } }) } } },
      publicSlugs: { [slug]: { uid: "user-1", resumeId: "resume-1" } },
    });
    const snapshot = await publishResume("user-1", "resume-1", {}, { slugBase: "ada" });
    expect(snapshot.slug).toBe("ada-k3x9wq");
    expect(lastUpdate()[`publicSlugs/${slug}`]).toBeNull();
    expect(lastUpdate()["publicSlugs/ada-k3x9wq"]).toMatchObject({ uid: "user-1" });
  });

  it("refuses a link name that belongs to someone else or is invalid", async () => {
    const slug = "ada-lovelace-engineer-k3x9wq";
    mockDatabase({
      users: { "user-1": { resumes: { "resume-1": resume({ sharing: { slug } }) } } },
      publicSlugs: {
        [slug]: { uid: "user-1", resumeId: "resume-1" },
        "grace-k3x9wq": { uid: "user-2", resumeId: "resume-9" },
      },
    });
    await expect(
      publishResume("user-1", "resume-1", {}, { slugBase: "grace" }),
    ).rejects.toThrow(/already taken/);
    await expect(
      publishResume("user-1", "resume-1", {}, { slugBase: "Not Valid!" }),
    ).rejects.toThrow(/Link name/);
    expect(databaseMocks.update).not.toHaveBeenCalled();
    expect(await isSlugAvailable("grace-k3x9wq", "user-1", "resume-1")).toBe(false);
    expect(await isSlugAvailable("free-name-k3x9wq", "user-1", "resume-1")).toBe(true);
  });

  it("resolves a slug to its public copy only while it is published", async () => {
    const slug = "ada-lovelace-engineer-k3x9wq";
    const published = { title: "Engineer", slug };
    mockDatabase({
      publicSlugs: {
        [slug]: { uid: "user-1", resumeId: "resume-1" },
        "stale-link-k3x9wq": { uid: "user-1", resumeId: "resume-1" },
        "orphan-k3x9wq": { uid: "user-1", resumeId: "gone" },
      },
      publicResumes: { "user-1": { "resume-1": published } },
    });
    expect(await getPublishedResumeBySlug(slug)).toEqual({
      ...published,
      userId: "user-1",
      resumeId: "resume-1",
    });
    expect(await getPublishedResumeBySlug("stale-link-k3x9wq")).toBeNull();
    expect(await getPublishedResumeBySlug("orphan-k3x9wq")).toBeNull();
    expect(await getPublishedResumeBySlug("unknown-k3x9wq")).toBeNull();
    expect(await getPublishedResumeBySlug("../users")).toBeNull();
  });

  it("removes the public copy and the slug when unpublishing", async () => {
    const slug = "ada-lovelace-engineer-k3x9wq";
    mockDatabase({
      users: { "user-1": { resumes: { "resume-1": resume({ sharing: { slug } }) } } },
    });
    await unpublishResume("user-1", "resume-1");
    expect(databaseMocks.update).toHaveBeenCalledWith(
      { path: undefined },
      expect.objectContaining({
        "publicResumes/user-1/resume-1": null,
        [`publicSlugs/${slug}`]: null,
        "users/user-1/resumes/resume-1/metadata/shared": false,
      }),
    );
    // The private record keeps its slug so re-publishing restores the link.
    expect(Object.keys(lastUpdate())).not.toContain(
      "users/user-1/resumes/resume-1/metadata/sharing",
    );
  });

  it("still unpublishes when the slug cannot be looked up", async () => {
    databaseMocks.get.mockRejectedValue(new Error("offline"));
    await unpublishResume("user-1", "resume-1");
    expect(lastUpdate()["publicResumes/user-1/resume-1"]).toBeNull();
  });

  it("frees the slug when a resume is deleted and never copies it", async () => {
    const slug = "ada-lovelace-engineer-k3x9wq";
    mockDatabase({
      users: {
        "user-1": { resumes: { "resume-1": resume({ shared: true, sharing: { slug, phone: true } }) } },
      },
    });
    await deleteResume("user-1", "resume-1");
    expect(lastUpdate()).toEqual({
      "users/user-1/resumes/resume-1": null,
      "publicResumes/user-1/resume-1": null,
      [`publicSlugs/${slug}`]: null,
    });

    databaseMocks.push.mockReturnValue({ key: "copy-1" });
    await duplicateResume("user-1", "resume-1");
    const copy = databaseMocks.set.mock.calls.at(-1)[1];
    expect(copy.metadata.shared).toBe(false);
    expect(copy.metadata.sharing).toEqual({ phone: true });
  });
});
