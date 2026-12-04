import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const rules = JSON.parse(
  readFileSync(`${process.cwd()}/database.rules.json`, "utf8"),
).rules;

describe("database rule contract", () => {
  it("keeps private resumes owner-only", () => {
    const privateRules = rules.users.$uid.resumes.$resumeId;
    expect(privateRules[".read"]).toContain("auth.uid === $uid");
    expect(privateRules[".write"]).toContain("auth.uid === $uid");
  });

  it("allows public reads but only owner publication", () => {
    const publicRules = rules.publicResumes.$uid.$resumeId;
    expect(publicRules[".read"]).toBe(true);
    expect(publicRules[".write"]).toContain("auth.uid === $uid");
    expect(publicRules[".validate"]).toContain("presentation");
  });

  it("lets anyone resolve one share slug but nobody list or steal them", () => {
    // No read at the parent: slugs cannot be enumerated.
    expect(rules.publicSlugs[".read"]).toBeUndefined();
    expect(rules.publicSlugs[".write"]).toBeUndefined();
    const slugRules = rules.publicSlugs.$slug;
    expect(slugRules[".read"]).toBe(true);
    const write = slugRules[".write"];
    expect(write).toContain("auth != null");
    // Create, or change/delete only your own; and only ever to yourself.
    expect(write).toContain("!data.exists() || data.child('uid').val() === auth.uid");
    expect(write).toContain("!newData.exists() || newData.child('uid').val() === auth.uid");
    expect(slugRules[".validate"]).toContain("$slug.matches(/^[a-z0-9]+(-[a-z0-9]+)*$/)");
    expect(slugRules[".validate"]).toContain("hasChildren(['uid', 'resumeId', 'createdAt'])");
    expect(slugRules.uid[".validate"]).toContain("newData.val() === auth.uid");
    // The slug must point at a resume the writer owns.
    expect(slugRules.resumeId[".validate"]).toContain(
      "root.child('users').child(auth.uid).child('resumes').child(newData.val()).exists()",
    );
    expect(slugRules.createdAt[".validate"]).toBe("newData.isNumber()");
    expect(slugRules.$other[".validate"]).toBe(false);
  });

  it("lets admins read profiles but never private resumes", () => {
    const user = rules.users.$uid;
    expect(user.profile[".read"]).toContain("auth.token.admin === true");
    expect(user.profile[".write"]).not.toContain("admin");
    // Read rules cascade downwards, so nothing above the resumes may open up.
    expect(rules.users[".read"]).toBeUndefined();
    expect(user[".read"]).toBeUndefined();
    expect(JSON.stringify(user.resumes)).not.toContain("admin");
    expect(user.profile.createdAt[".validate"]).toContain("newData.val() === data.val()");
  });

  it("accepts usage events only as new, well-formed records from their owner", () => {
    const event = rules.usageEvents.$uid.$eventId;
    expect(rules.usageEvents[".read"]).toBe("auth != null && auth.token.admin === true");
    expect(rules.usageEvents.$uid[".read"]).toBeUndefined();
    expect(event[".write"]).toContain("auth.uid === $uid");
    expect(event[".write"]).toContain("!data.exists()");
    expect(event[".write"]).toContain("newData.exists()");
    expect(event.at[".validate"]).toBe("newData.val() === now");
    expect(event.$other[".validate"]).toBe(false);
    [
      "session_start",
      "resume_created",
      "resume_opened",
      "resume_deleted",
      "resume_duplicated",
      "preview_opened",
      "export_pdf",
      "export_docx",
      "export_print",
      "resume_published",
      "resume_unpublished",
      "ai_used",
      "coach_fix_applied",
      "template_changed",
      "import_used",
      "backup_downloaded",
      "app_installed",
      "employer_registered",
      "job_posted",
      "job_applied",
    ].forEach((type) => expect(event.type[".validate"]).toContain(type));
  });

  it("lets only the owner write an employer profile", () => {
    expect(rules.employers[".read"]).toBe("auth != null && auth.token.admin === true");
    const employer = rules.employers.$uid;
    expect(employer[".read"]).toBe("auth != null && auth.uid === $uid");
    expect(employer[".write"]).toBe("auth != null && auth.uid === $uid");
    expect(employer[".validate"]).toContain("hasChildren(['companyName', 'contactEmail', 'createdAt', 'updatedAt'])");
    expect(employer.createdAt[".validate"]).toContain("newData.val() === data.val()");
    expect(employer.$other[".validate"]).toBe(false);
  });

  it("lets signed-in users read job posts but only a registered employer write their own", () => {
    expect(rules.jobPosts[".read"]).toBe("auth != null");
    expect(rules.jobPosts[".write"]).toBeUndefined();
    expect(rules.jobPosts[".indexOn"]).toEqual(["employerUid", "createdAt"]);
    const post = rules.jobPosts.$jobId;
    expect(post[".write"]).toContain("root.child('employers').child(auth.uid).exists()");
    expect(post[".write"]).toContain("!data.exists() || data.child('employerUid').val() === auth.uid");
    expect(post[".write"]).toContain("!newData.exists() || newData.child('employerUid').val() === auth.uid");
    // Admins can take a posting down, never create or edit one.
    expect(post[".write"]).toContain("auth.token.admin === true && !newData.exists()");
    expect(post.employerUid[".validate"]).toContain("newData.val() === auth.uid");
    expect(post.title[".validate"]).toContain("<= 120");
    expect(post.description[".validate"]).toContain("<= 8000");
    expect(post.status[".validate"]).toContain("(open|closed)");
    expect(post.createdAt[".validate"]).toContain("newData.val() === data.val()");
    expect(post.$other[".validate"]).toBe(false);
  });

  it("shows an application only to the applicant and the employer who posted the job", () => {
    const employerOfJob = "root.child('jobPosts').child($jobId).child('employerUid').val() === auth.uid";
    for (const branch of [rules.jobApplications, rules.applicationResumes]) {
      // Nothing above a single job may be read or written.
      expect(branch[".read"]).toBeUndefined();
      expect(branch[".write"]).toBeUndefined();
      // The employer may only clear a job's applications, when deleting the job.
      expect(branch.$jobId[".write"]).toBe(`auth != null && !newData.exists() && ${employerOfJob}`);
      const own = branch.$jobId.$uid;
      expect(own[".write"]).toContain("auth.uid === $uid");
      // Applying needs an open job that is not the applicant's own; withdrawing does not.
      expect(own[".write"]).toContain("!newData.exists() ||");
      expect(own[".write"]).toContain("child('status').val() === 'open'");
      expect(own[".write"]).toContain("child('employerUid').val() !== auth.uid");
      expect(own.$other[".validate"]).toBe(false);
      expect(JSON.stringify(branch)).not.toContain("admin");
    }
    expect(rules.jobApplications.$jobId[".read"]).toBe(`auth != null && ${employerOfJob}`);
    expect(rules.jobApplications.$jobId.$uid[".read"]).toBe("auth != null && auth.uid === $uid");
    expect(rules.jobApplications.$jobId.$uid.appliedAt[".validate"]).toBe("newData.val() === now");
    // Resume copies cannot be listed for a whole job, only opened one at a time.
    expect(rules.applicationResumes.$jobId[".read"]).toBeUndefined();
    expect(rules.applicationResumes.$jobId.$uid[".read"]).toBe(
      `auth != null && (auth.uid === $uid || ${employerOfJob})`,
    );
    const mine = rules.userApplications.$uid;
    expect(rules.userApplications[".read"]).toBeUndefined();
    expect(mine[".read"]).toBe("auth != null && auth.uid === $uid");
    expect(mine.$jobId[".write"]).toBe("auth != null && auth.uid === $uid");
  });

  it("makes site content public to read and admin-only to write", () => {
    const admin = "auth != null && auth.token.admin === true";
    expect(rules.content[".read"]).toBe(true);
    expect(rules.content[".write"]).toBe(admin);
    expect(rules.contentDrafts[".read"]).toBe(admin);
    expect(rules.contentDrafts[".write"]).toBe(admin);
    const post = rules.content.blogPosts.$slug;
    expect(post.title[".validate"]).toContain("<= 120");
    expect(post.description[".validate"]).toContain("<= 200");
    expect(post.body[".validate"]).toContain("<= 60000");
    expect(post.category[".validate"]).toContain("linkedin-and-branding");
    expect(post.$other[".validate"]).toBe(false);
    expect(rules.contentDrafts.blogPosts.$slug.status[".validate"]).toContain("'draft'");
    const announcement = rules.content.site.announcement;
    expect(announcement.text[".validate"]).toContain("<= 160");
    expect(announcement.href[".validate"]).toContain("https://");
    expect(announcement.href[".validate"]).toContain("!newData.val().beginsWith('//')");
  });

  it("keeps the audit log admin-read-only and server-written", () => {
    expect(rules.adminAudit[".read"]).toBe("auth != null && auth.token.admin === true");
    expect(rules.adminAudit[".write"]).toBe(false);
    expect(rules.adminIndex[".read"]).toBe(false);
    expect(rules.adminIndex[".write"]).toBe(false);
    expect(rules[".read"]).toBe(false);
    expect(rules[".write"]).toBe(false);
  });

  it("prevents clients from reading or writing AI counters", () => {
    expect(rules.aiRateLimits.$uid[".read"]).toBe(false);
    expect(rules.aiRateLimits.$uid[".write"]).toBe(false);
  });
});
