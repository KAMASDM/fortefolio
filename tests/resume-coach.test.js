import { describe, expect, it } from "vitest";
import {
  analyzeResume,
  applyFix,
  applyQuickFixes,
} from "../src/services/resumeCoach";
import { gerundOf, pastOf, thirdPersonOf } from "../src/services/resumeCoach/lexicon";

const now = new Date("2026-06-15");
const strong = () => ({
  personalInfo: {
    fullName: "Alex Morgan",
    jobTitle: "Product Designer",
    email: "alex@example.com",
    phone: "+1 555 010 0100",
    location: "London, UK",
    linkedin: "linkedin.com/in/alexmorgan",
    summary:
      "Product designer with 6 years of experience creating accessible digital products. Partners with engineering and research teams to turn customer evidence into clear interfaces, most recently cutting onboarding time by 30%.",
  },
  experience: [
    {
      id: 1,
      company: "Studio North",
      position: "Product Designer",
      startDate: "2022-01",
      current: true,
      responsibilities: [
        "Redesigned onboarding in Figma, reducing setup time by 30%",
        "Led research with 40 customers to prioritise the roadmap",
        "Built a prototyping library adopted by 5 product teams",
      ],
    },
    {
      id: 2,
      company: "Bright Labs",
      position: "Junior Designer",
      startDate: "2019-09",
      endDate: "2021-12",
      responsibilities: [
        "Shipped 12 marketing pages that raised sign-ups by 18%",
        "Audited 60 screens for accessibility and fixed every critical issue",
      ],
    },
  ],
  education: [
    { id: 1, institution: "Design University", degree: "BA", field: "Design", startDate: "2016-09", endDate: "2019-06" },
  ],
  skills: [
    { id: 1, name: "Design", skills: ["Figma", "Research", "Prototyping", "Accessibility", "Design systems", "Usability testing"] },
  ],
  projects: [],
  references: [],
});
const rules = (data, options) =>
  analyzeResume(data, { now, ...options }).findings.map((finding) => finding.rule);
const withBullets = (bullets, entry = {}) => {
  const data = strong();
  data.experience[1] = { ...data.experience[1], ...entry, responsibilities: bullets };
  return data;
};

describe("resume coach", () => {
  it("inflects verbs, including irregular and doubling forms", () => {
    expect([pastOf("lead"), pastOf("plan"), pastOf("analyze"), pastOf("identify"), pastOf("run")]).toEqual([
      "led", "planned", "analyzed", "identified", "ran",
    ]);
    expect([gerundOf("manage"), gerundOf("ship"), gerundOf("oversee")]).toEqual([
      "managing", "shipping", "overseeing",
    ]);
    expect([thirdPersonOf("coach"), thirdPersonOf("identify"), thirdPersonOf("build")]).toEqual([
      "coaches", "identifies", "builds",
    ]);
  });

  it("gives a well-written resume a high score with no serious findings", () => {
    const result = analyzeResume(strong(), { now });
    expect(result.findings.filter((f) => f.severity !== "low")).toEqual([]);
    expect(result.score).toBeGreaterThanOrEqual(90);
    expect(result.stats).toMatchObject({ bullets: 5, quantified: 5, actionOpeners: 5 });
  });

  it("scores an empty resume at zero without throwing", () => {
    expect(analyzeResume(undefined, { now }).score).toBeLessThan(40);
    const result = analyzeResume({ personalInfo: null, experience: [null, "x"], skills: [{}] }, { now });
    expect(result.findings.map((f) => f.rule)).toEqual(
      expect.arrayContaining(["name-missing", "email-missing", "summary-missing", "experience-missing", "skills-missing"]),
    );
    expect(result.categories.find((c) => c.id === "summary").score).toBe(0);
  });

  it("rewrites duty phrasing into a direct verb in the right tense", () => {
    const past = analyzeResume(
      withBullets(["Responsible for managing a team of 5 designers", "Shipped 3 releases"]),
      { now },
    ).findings.find((f) => f.rule === "weak-opener");
    expect(past.fix.after).toBe("Managed a team of 5 designers");
    expect(past.tips.length).toBeGreaterThan(2);
    const involved = analyzeResume(
      withBullets(["Was involved in testing of the application for 3 clients"]),
      { now },
    ).findings.find((f) => f.rule === "weak-opener");
    expect(involved.fix.after).toBe("Tested the application for 3 clients");

    const data = strong();
    data.experience[0].responsibilities[0] = "- Tasked with building 4 dashboards";
    const current = analyzeResume(data, { now }).findings.find((f) => f.rule === "weak-opener");
    expect(current.fix.after).toBe("- Build 4 dashboards");
    expect(applyFix(data, current)).toMatchObject({ section: "experience" });
    expect(applyFix(data, current).value[0].responsibilities[0]).toBe("- Build 4 dashboards");
  });

  it("flags weak wording without offering a rewrite it cannot make safely", () => {
    const finding = analyzeResume(withBullets(["Helped with the redesign of 3 products"]), { now })
      .findings.find((f) => f.rule === "weak-opener");
    expect(finding.fix).toBeUndefined();
  });

  it("checks openers, tense, pronouns, passive voice and length", () => {
    expect(rules(withBullets(["Managing 4 client accounts"]))).toContain("gerund-opener");
    expect(rules(withBullets(["Manages 4 client accounts"]))).toContain("third-person");
    expect(rules(withBullets(["Manage 4 client accounts"]))).toContain("tense-past-role");
    expect(rules(withBullets(["I managed 4 client accounts"]))).toContain("bullet-pronoun");
    expect(rules(withBullets(["The dashboard for 4 clients every week"]))).toContain("no-action-verb");
    expect(rules(withBullets(["4 reports were written by me for clients"]))).toContain("passive");
    expect(rules(withBullets(["Fixed bugs"]))).toContain("bullet-short");
    expect(rules(withBullets([`Delivered ${"a very detailed thing ".repeat(10)}`]))).toContain("bullet-long");
    // Nouns that look like verbs are not treated as tense errors.
    expect(rules(withBullets(["Lead designer for 3 mobile apps"]))).not.toContain("tense-past-role");
    // Present tense is fine in a current role.
    const data = strong();
    data.experience[0].responsibilities[0] = "Manage 4 client accounts";
    expect(rules(data)).not.toContain("tense-past-role");
  });

  it("asks for numbers only where none exist", () => {
    const data = withBullets(["Designed marketing pages", "Improved the sign-up flow"]);
    expect(rules(data)).toContain("experience-no-metric");
    expect(rules(strong())).not.toContain("experience-no-metric");
    data.experience[0].responsibilities = ["Designed pages", "Ran research sessions", "Wrote guidelines"];
    expect(rules(data)).toContain("low-metric-ratio");
  });

  it("corrects spelling, spacing, capitals and repeats in one pass", () => {
    const data = withBullets([
      "managed the the developement of 3 apps  ,and recieved an award",
      "Shipped 2 releases",
    ]);
    data.personalInfo.email = "Alex@Example.com";
    data.skills[0].skills.push("figma");
    const result = applyQuickFixes(data, { now });
    expect(result.data.experience[1].responsibilities[0]).toBe(
      "Managed the development of 3 apps, and received an award",
    );
    expect(result.data.personalInfo.email).toBe("alex@example.com");
    expect(result.data.skills[0].skills.filter((s) => /figma/i.test(s))).toEqual(["Figma"]);
    expect(result.sections.sort()).toEqual(["experience", "personalInfo", "skills"]);
    expect(analyzeResume(result.data, { now }).stats.quickFixes).toBe(0);
    // Wording changes are never applied in bulk.
    const wording = withBullets(["Responsible for managing 5 people"]);
    expect(applyQuickFixes(wording, { now }).data).toEqual(wording);
  });

  it("makes punctuation consistent using the majority style", () => {
    const data = strong();
    data.experience[0].responsibilities[0] += ".";
    const finding = analyzeResume(data, { now }).findings.find((f) => f.rule === "punctuation-mixed");
    expect(finding.fix.usePeriod).toBe(false);
    const fixed = applyFix(data, finding).value;
    expect(fixed.flatMap((e) => e.responsibilities).some((b) => b.endsWith("."))).toBe(false);
  });

  it("refuses to apply a fix when the text has changed", () => {
    const data = withBullets(["Responsible for managing a team of 5"]);
    const finding = analyzeResume(data, { now }).findings.find((f) => f.rule === "weak-opener");
    data.experience[1].responsibilities[0] = "Edited since";
    expect(applyFix(data, finding)).toBeNull();
  });

  it("checks contact details", () => {
    const data = strong();
    data.personalInfo = { ...data.personalInfo, fullName: "ALEX MORGAN", email: "alex@gmial.com", phone: "12", linkedin: "my profile" };
    const result = analyzeResume(data, { now });
    const byRule = Object.fromEntries(result.findings.map((f) => [f.rule, f]));
    expect(byRule["name-case"].fix.after).toBe("Alex Morgan");
    expect(byRule["email-domain-typo"].fix.after).toBe("alex@gmail.com");
    expect(byRule["phone-invalid"]).toBeTruthy();
    expect(byRule["link-invalid"]).toBeTruthy();
  });

  it("reviews the summary", () => {
    const data = strong();
    data.personalInfo.summary = "I am a hard-working team player seeking a challenging position in a reputed company.";
    expect(rules(data)).toEqual(
      expect.arrayContaining(["summary-short", "summary-objective", "summary-pronoun", "buzzword"]),
    );
  });

  it("checks dates, order and gaps", () => {
    const data = strong();
    data.experience[1].endDate = "2019-01";
    expect(rules(data)).toContain("date-order");
    const gap = strong();
    gap.experience[1].endDate = "2020-12";
    expect(rules(gap)).toContain("employment-gap");
    const order = strong();
    order.experience.reverse();
    expect(rules(order)).toContain("experience-order");
    const future = strong();
    future.experience[0].startDate = "2030-01";
    expect(rules(future)).toContain("date-future");
    expect(rules(strong())).not.toEqual(
      expect.arrayContaining(["employment-gap"]),
    );
  });

  it("reviews skills, including ones never shown in context", () => {
    const data = strong();
    data.skills[0].skills = ["Figma", "Kubernetes", "Tableau", "Team player", "Research", "Prototyping"];
    const result = analyzeResume(data, { now });
    const unseen = result.findings.find((f) => f.rule === "skills-unevidenced");
    expect(unseen.excerpt).toBe("Kubernetes, Tableau");
    expect(result.findings.map((f) => f.rule)).toContain("skills-cliche");
  });

  it("lets findings be ignored and keeps ids stable", () => {
    const data = withBullets(["Helped with 3 launches", "Helped with 3 launches"]);
    const first = analyzeResume(data, { now });
    const ids = first.findings.map((f) => f.id);
    expect(new Set(ids).size).toBe(ids.length);
    const target = first.findings.find((f) => f.rule === "duplicate-bullet");
    const second = analyzeResume(data, { now, ignored: [target.id] });
    expect(second.findings.map((f) => f.id)).not.toContain(target.id);
    expect(second.ignoredCount).toBe(1);
    expect(analyzeResume(data, { now }).findings.map((f) => f.id)).toEqual(ids);
  });
});
