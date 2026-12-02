// Rule-based resume coach. It runs entirely in the browser: no network calls,
// no model. Every rule is a plain check against the resume data, so results
// are instant, repeatable and explainable.
//
// These are writing conventions, not a hiring prediction. Rules that rely on
// heuristics are given a low severity and can be ignored by the user.

import { hasSectionContent } from "../resumeInsights";
import {
  AMBIGUOUS_BASE,
  BUZZWORDS,
  EMAIL_DOMAIN_TYPOS,
  FILLER_PATTERNS,
  GROUP_LABELS,
  METRIC_PATTERN,
  OBJECTIVE_PATTERN,
  PASSIVE_PATTERN,
  PRONOUN_PATTERN,
  SENSITIVE_PATTERNS,
  SOFT_SKILL_CLICHES,
  TYPOS,
  VERB_FORMS,
  VERB_GROUPS,
  WEAK_OPENERS,
  pastOf,
} from "./lexicon";

export const COACH_CATEGORIES = [
  { id: "basics", label: "Contact details", weight: 15 },
  { id: "summary", label: "Summary", weight: 15 },
  { id: "impact", label: "Impact", weight: 30 },
  { id: "clarity", label: "Clarity", weight: 15 },
  { id: "structure", label: "Structure", weight: 10 },
  { id: "skills", label: "Skills", weight: 15 },
];

const SEVERITY_COST = { high: 25, medium: 10, low: 4 };
const RULE_COST_CAP = 30;
const SEVERITY_ORDER = { high: 0, medium: 1, low: 2 };

const str = (value) => (typeof value === "string" ? value : "");
const trimmed = (value) => str(value).trim();
const wordsOf = (value) => trimmed(value).split(/\s+/).filter(Boolean);
const capitalize = (value) => value.charAt(0).toUpperCase() + value.slice(1);
const clone = (value) => JSON.parse(JSON.stringify(value));
const quote = (value, max = 140) => {
  const text = trimmed(value).replace(/\s+/g, " ");
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
};
const hash = (value) => {
  let result = 5381;
  for (let i = 0; i < value.length; i += 1)
    result = ((result << 5) + result + value.charCodeAt(i)) >>> 0;
  return result.toString(36);
};
// Leading list markers ("- ", "• ", "1. ") are not part of the sentence.
const stripMarker = (value) =>
  str(value).replace(/^\s*(?:[-–—•*·▪■►>]+|\d{1,2}[.)])\s*/, "");
const firstWord = (value) =>
  (stripMarker(value).match(/^[A-Za-z][A-Za-z'’-]*/) || [""])[0];
const monthIndex = (value) => {
  const match = /^(\d{4})-(\d{2})/.exec(str(value));
  return match ? Number(match[1]) * 12 + Number(match[2]) - 1 : null;
};
const suggestVerbs = (group, exclude = []) =>
  (VERB_GROUPS[group] || [])
    .map(pastOf)
    .filter((verb) => !exclude.includes(verb))
    .slice(0, 6)
    .map(capitalize);

// ---------------------------------------------------------------------------
// Reading and writing individual pieces of text

const entryName = (section, entry, index) => {
  if (section === "experience")
    return trimmed(entry.company) || trimmed(entry.position) || `Experience ${index + 1}`;
  if (section === "projects") return trimmed(entry.title) || `Project ${index + 1}`;
  if (section === "education")
    return trimmed(entry.institution) || trimmed(entry.degree) || `Education ${index + 1}`;
  return `Entry ${index + 1}`;
};

// Every free-text field the coach reads, with enough addressing information
// to write a corrected value back.
const collectTexts = (data) => {
  const texts = [];
  const summary = str(data.personalInfo?.summary);
  if (trimmed(summary))
    texts.push({
      kind: "summary",
      text: summary,
      where: "Summary",
      target: { section: "personalInfo", field: "summary" },
    });
  (data.experience || []).forEach((entry, index) => {
    if (!entry || typeof entry !== "object") return;
    const name = entryName("experience", entry, index);
    if (Array.isArray(entry.responsibilities)) {
      entry.responsibilities.forEach((bullet, sub) => {
        if (trimmed(bullet))
          texts.push({
            kind: "bullet",
            text: bullet,
            where: `${name} · bullet ${sub + 1}`,
            entry,
            target: { section: "experience", index, field: "responsibilities", sub },
          });
      });
    } else if (trimmed(entry.description)) {
      texts.push({
        kind: "bullet",
        text: entry.description,
        where: name,
        entry,
        target: { section: "experience", index, field: "description" },
      });
    }
  });
  (data.projects || []).forEach((entry, index) => {
    if (entry && trimmed(entry.description))
      texts.push({
        kind: "prose",
        text: entry.description,
        where: `${entryName("projects", entry, index)} · description`,
        entry,
        target: { section: "projects", index, field: "description" },
      });
  });
  (data.education || []).forEach((entry, index) => {
    if (entry && trimmed(entry.description))
      texts.push({
        kind: "prose",
        text: entry.description,
        where: `${entryName("education", entry, index)} · description`,
        entry,
        target: { section: "education", index, field: "description" },
      });
  });
  return texts;
};

const readTarget = (data, target) => {
  if (target.section === "personalInfo") return data.personalInfo?.[target.field];
  const entry = data[target.section]?.[target.index];
  if (!entry) return undefined;
  return target.sub === undefined
    ? entry[target.field]
    : entry[target.field]?.[target.sub];
};

const writeTarget = (data, target, value) => {
  if (target.section === "personalInfo")
    return { ...(data.personalInfo || {}), [target.field]: value };
  const section = clone(data[target.section] || []);
  if (target.sub === undefined) section[target.index][target.field] = value;
  else section[target.index][target.field][target.sub] = value;
  return section;
};

// ---------------------------------------------------------------------------
// Rules

const createCollector = () => {
  const findings = [];
  const seen = new Map();
  const add = (finding) => {
    const base = `${finding.rule}:${hash(
      `${finding.where || ""}|${finding.excerpt || ""}|${finding.title}`,
    )}`;
    const count = seen.get(base) || 0;
    seen.set(base, count + 1);
    findings.push({ ...finding, id: count ? `${base}:${count}` : base });
  };
  return { findings, add };
};

const textFix = (item, after, label, safe = false) => ({
  label,
  safe,
  before: item.text,
  after,
  target: item.target,
});

const checkBasics = (data, add) => {
  const info = data.personalInfo || {};
  const name = trimmed(info.fullName);
  const email = trimmed(info.email);
  const field = (key) => ({ section: "personalInfo", field: key });
  const basic = (finding) =>
    add({ category: "basics", section: "personalInfo", where: "Personal details", ...finding });

  if (!name)
    basic({
      rule: "name-missing",
      severity: "high",
      title: "Add your name",
      detail: "A resume without a name cannot be matched to an application.",
    });
  else {
    const letters = name.replace(/[^A-Za-z]/g, "");
    if (letters.length > 3 && (letters === letters.toUpperCase() || letters === letters.toLowerCase())) {
      const fixed = name
        .toLowerCase()
        .replace(/(^|[\s'’-])([a-z])/g, (_, lead, char) => lead + char.toUpperCase());
      basic({
        rule: "name-case",
        severity: "low",
        title: "Write your name in standard capitalisation",
        detail: "Names in all capitals or all lower case read as shouting or as a typing slip.",
        excerpt: name,
        fix: { label: "Use standard capitalisation", before: name, after: fixed, target: field("fullName") },
      });
    }
    if (wordsOf(name).length < 2)
      basic({
        rule: "name-single",
        severity: "low",
        title: "Use your full name",
        detail: "Include both a given name and a family name unless you go by one name.",
        excerpt: name,
      });
  }

  if (!email)
    basic({
      rule: "email-missing",
      severity: "high",
      title: "Add an email address",
      detail: "Email is how most employers reply.",
    });
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    basic({
      rule: "email-invalid",
      severity: "high",
      title: "Check your email address",
      detail: "This does not look like a complete email address.",
      excerpt: email,
    });
  else {
    const [local, domain] = email.split("@");
    const corrected = EMAIL_DOMAIN_TYPOS[domain.toLowerCase()];
    if (corrected)
      basic({
        rule: "email-domain-typo",
        severity: "high",
        title: "Your email domain looks mistyped",
        detail: `“${domain}” is probably meant to be “${corrected}”. A mistyped address means replies never reach you.`,
        excerpt: email,
        fix: {
          label: `Change to ${corrected}`,
          before: str(info.email),
          after: `${local}@${corrected}`,
          target: field("email"),
        },
      });
    else if (email !== email.toLowerCase())
      basic({
        rule: "email-case",
        severity: "low",
        title: "Write your email in lower case",
        detail: "Lower case is the convention and is easier to read.",
        excerpt: email,
        fix: {
          label: "Convert to lower case",
          safe: true,
          before: str(info.email),
          after: email.toLowerCase(),
          target: field("email"),
        },
      });
  }

  const phone = trimmed(info.phone);
  const digits = phone.replace(/\D/g, "");
  if (!phone)
    basic({
      rule: "phone-missing",
      severity: "medium",
      title: "Add a phone number",
      detail: "Recruiters often call to arrange a first conversation.",
    });
  else if (digits.length < 7 || digits.length > 15)
    basic({
      rule: "phone-invalid",
      severity: "medium",
      title: "Check your phone number",
      detail: "Phone numbers normally have between 7 and 15 digits, including the country code.",
      excerpt: phone,
    });

  if (!trimmed(info.location))
    basic({
      rule: "location-missing",
      severity: "low",
      title: "Add your city or region",
      detail: "City and country are enough. A full street address is not needed.",
    });
  else if (/\b\d{1,5}\s+\w+\s+(?:street|st|road|rd|avenue|ave|lane|ln|drive|dr|blvd|boulevard)\b/i.test(info.location))
    basic({
      rule: "location-address",
      severity: "low",
      title: "A street address is not needed",
      detail: "City and country are enough, and leaving out the street protects your privacy.",
      excerpt: trimmed(info.location),
    });

  if (!trimmed(info.jobTitle))
    basic({
      rule: "title-missing",
      severity: "medium",
      title: "Add a professional title",
      detail: "A title under your name tells the reader which role you are aiming for.",
    });
  else if (wordsOf(info.jobTitle).length > 8)
    basic({
      rule: "title-long",
      severity: "low",
      title: "Shorten your professional title",
      detail: "Keep it to the role you want, such as “Senior Product Designer”.",
      excerpt: trimmed(info.jobTitle),
    });

  const links = ["linkedin", "portfolio", "github", "website"];
  if (!links.some((key) => trimmed(info[key])))
    basic({
      rule: "links-missing",
      severity: "low",
      title: "Add a LinkedIn profile or portfolio link",
      detail: "A link lets the reader see more of your work without making the resume longer.",
    });
  links.forEach((key) => {
    const value = trimmed(info[key]);
    if (!value) return;
    if (/\s/.test(value) || !/^(?:https?:\/\/)?[\w-]+(?:\.[\w-]+)+(?:[/?#].*)?$/i.test(value))
      basic({
        rule: "link-invalid",
        severity: "medium",
        title: `Check your ${key === "linkedin" ? "LinkedIn" : key} link`,
        detail: "This does not look like a web address, so it may not open.",
        excerpt: value,
      });
    else if (key === "linkedin" && !/linkedin\.com\//i.test(value))
      basic({
        rule: "linkedin-domain",
        severity: "low",
        title: "The LinkedIn field does not point to linkedin.com",
        detail: "Use your public profile address, for example linkedin.com/in/your-name.",
        excerpt: value,
      });
  });
};

const checkSummary = (data, add) => {
  const summary = trimmed(data.personalInfo?.summary);
  const base = { category: "summary", section: "personalInfo", where: "Summary" };
  if (!summary) {
    add({
      ...base,
      rule: "summary-missing",
      severity: "high",
      title: "Write a professional summary",
      detail: "Two or three sentences on who you are, what you are good at and what you have achieved.",
    });
    return;
  }
  const count = wordsOf(summary).length;
  if (count < 20)
    add({
      ...base,
      rule: "summary-short",
      severity: "medium",
      title: "Your summary is very short",
      detail: `It has ${count} words. Aim for 30 to 60: your role, your strongest skills and one result.`,
      excerpt: quote(summary),
    });
  else if (count > 90)
    add({
      ...base,
      rule: "summary-long",
      severity: "medium",
      title: "Your summary is long",
      detail: `It has ${count} words. Readers skim this part, so aim for 30 to 60 and move detail into your experience.`,
      excerpt: quote(summary),
    });
  if (OBJECTIVE_PATTERN.test(summary))
    add({
      ...base,
      rule: "summary-objective",
      severity: "medium",
      title: "Lead with what you offer, not what you want",
      detail: "Phrases such as “seeking a position” describe your goal. Say what you bring to the employer instead.",
      excerpt: quote(OBJECTIVE_PATTERN.exec(summary)[0]),
    });
  if (PRONOUN_PATTERN.test(summary))
    add({
      ...base,
      rule: "summary-pronoun",
      severity: "medium",
      title: "Drop “I” and “my” from the summary",
      detail: "Resumes are written without a subject: “Product designer with six years…” rather than “I am a product designer…”.",
      excerpt: quote(summary),
    });
  if (count >= 20 && !METRIC_PATTERN.test(summary))
    add({
      ...base,
      rule: "summary-no-fact",
      severity: "low",
      title: "Add one concrete fact to your summary",
      detail: "Years of experience, team size or a headline result makes a summary believable. Only use figures that are accurate.",
      excerpt: quote(summary),
    });
  if (/\breferences? (?:are )?available (?:up)?on request\b/i.test(summary))
    add({
      ...base,
      rule: "references-on-request",
      severity: "low",
      title: "Remove “references available on request”",
      detail: "Employers assume this, so the line uses space without adding anything.",
    });
};

const checkLanguage = (item, add) => {
  const section = item.target.section;
  const base = { category: "clarity", section, where: item.where };
  const text = item.text;

  Object.entries(TYPOS).forEach(([wrong, right]) => {
    const pattern = new RegExp(`\\b${wrong}\\b`, "i");
    const match = pattern.exec(text);
    if (!match) return;
    const replacement =
      match[0][0] === match[0][0].toUpperCase() ? capitalize(right) : right;
    add({
      ...base,
      rule: "typo",
      severity: "medium",
      title: `Spelling: “${match[0]}”`,
      detail: `This is usually spelled “${replacement}”.`,
      excerpt: quote(text),
      fix: textFix(
        item,
        text.replace(new RegExp(`\\b${wrong}\\b`, "gi"), (found) =>
          found[0] === found[0].toUpperCase() ? capitalize(right) : right,
        ),
        `Change to “${replacement}”`,
        true,
      ),
    });
  });

  const repeated = /\b([A-Za-z]{2,})\s+\1\b/i.exec(text);
  if (repeated && !/^(?:that|had)$/i.test(repeated[1]))
    add({
      ...base,
      rule: "repeated-word",
      severity: "medium",
      title: `Repeated word: “${repeated[1]} ${repeated[1]}”`,
      detail: "The same word appears twice in a row.",
      excerpt: quote(text),
      fix: textFix(
        item,
        text.replace(/\b([A-Za-z]{2,})(\s+)\1\b/gi, (found, word) =>
          /^(?:that|had)$/i.test(word) ? found : word,
        ),
        "Remove the repeat",
        true,
      ),
    });

  const tidy = text
    .replace(/[ \t]{2,}/g, " ")
    .replace(/[ \t]+([,.;:!?])/g, "$1")
    .replace(/,(?=[A-Za-z])/g, ", ");
  if (tidy !== text)
    add({
      ...base,
      rule: "spacing",
      severity: "low",
      title: "Tidy the spacing",
      detail: "There are doubled spaces, a space before punctuation, or a missing space after a comma.",
      excerpt: quote(text),
      fix: textFix(item, tidy, "Fix spacing", true),
    });

  if (/(?:^|\s)i(?=\s|'|’|$)/.test(text))
    add({
      ...base,
      rule: "lowercase-i",
      severity: "low",
      title: "Capitalise “I”",
      detail: "Better still, rephrase so the sentence does not need “I” at all.",
      excerpt: quote(text),
    });

  if (/!/.test(text))
    add({
      ...base,
      rule: "exclamation",
      severity: "low",
      title: "Remove the exclamation mark",
      detail: "Let the result speak for itself. Exclamation marks read as informal in a resume.",
      excerpt: quote(text),
    });

  const lower = text.toLowerCase();
  const buzz = BUZZWORDS.filter((phrase) =>
    new RegExp(`(?:^|[^a-z])${phrase.replace(/[-\s]/g, "[-\\s]")}(?:[^a-z]|$)`).test(lower),
  );
  if (buzz.length)
    add({
      ...base,
      rule: "buzzword",
      severity: "low",
      title: `Replace the cliché “${buzz[0]}”`,
      detail: "Phrases like this appear on most resumes and prove nothing. Show the quality through something you did.",
      excerpt: quote(text),
    });

  const filler = FILLER_PATTERNS.map(([pattern, label]) => {
    const match = pattern.exec(text);
    return match ? { label, found: match[0] } : null;
  }).filter(Boolean)[0];
  if (filler)
    add({
      ...base,
      rule: "filler",
      severity: "low",
      title: `Be specific instead of “${filler.found}”`,
      detail:
        filler.label === "an unproven adverb"
          ? "Words such as “successfully” claim a result without showing it. State the outcome instead."
          : "Vague wording hides what you did. Name the items or give a number, or cut the phrase.",
      excerpt: quote(text),
    });

  const sensitive = SENSITIVE_PATTERNS.find(([pattern]) => pattern.test(text));
  if (sensitive)
    add({
      category: "structure",
      section,
      where: item.where,
      rule: "sensitive",
      severity: "low",
      title: `Consider removing ${sensitive[1]}`,
      detail: "Many countries advise leaving personal details like this off a resume. Keep it only where local convention expects it.",
      excerpt: quote(text),
    });
};

const describeVerb = (word) => VERB_FORMS.get(word.toLowerCase());

const checkBullet = (item, add) => {
  const base = { category: "impact", section: item.target.section, where: item.where };
  const text = item.text;
  const body = stripMarker(text);
  const isCurrent = Boolean(item.entry?.current) || !trimmed(item.entry?.endDate);
  const opening = firstWord(text);
  const verb = describeVerb(opening);
  const count = wordsOf(body).length;

  const weak = WEAK_OPENERS.find(({ pattern }) => pattern.test(body));
  if (weak) {
    const rest = body.replace(weak.pattern, "").trim();
    const next = describeVerb((rest.match(/^[A-Za-z]+/) || [""])[0]);
    let fix;
    if (weak.rewritable && next?.tense === "gerund") {
      const replacement = capitalize(isCurrent ? next.base : pastOf(next.base));
      const prefix = text.slice(0, text.length - text.trimStart().length);
      const marker = text.trimStart().slice(0, text.trimStart().length - body.length);
      fix = textFix(
        item,
        // "involved in testing of the app" becomes "Tested the app".
        `${prefix}${marker}${replacement}${rest.replace(/^[A-Za-z]+(?:\s+of\b)?/, "")}`,
        `Start with “${replacement}”`,
      );
    }
    add({
      ...base,
      rule: "weak-opener",
      severity: "medium",
      title: `“${weak.phrase}” describes a duty, not what you did`,
      detail: "Open with the action you took, then the result it produced.",
      excerpt: quote(text),
      tips: suggestVerbs(next?.group || weak.group),
      tipsLabel: `Verbs for ${GROUP_LABELS[next?.group || weak.group]}`,
      fix,
    });
  } else if (PRONOUN_PATTERN.test(body)) {
    // Reported below; skip the opener checks so one line gets one headline.
  } else if (verb?.tense === "gerund") {
    const replacement = capitalize(isCurrent ? verb.base : pastOf(verb.base));
    add({
      ...base,
      rule: "gerund-opener",
      severity: "low",
      title: `Start with “${replacement}” rather than “${opening}”`,
      detail: "An “-ing” opening reads as an ongoing duty. A direct verb reads as something you accomplished.",
      excerpt: quote(text),
      fix: textFix(item, text.replace(opening, replacement), `Change to “${replacement}”`),
    });
  } else if (verb?.tense === "third") {
    const replacement = capitalize(isCurrent ? verb.base : pastOf(verb.base));
    add({
      ...base,
      rule: "third-person",
      severity: "low",
      title: `Use “${replacement}” rather than “${opening}”`,
      detail: "Resume lines drop the “he/she” form of the verb.",
      excerpt: quote(text),
      fix: textFix(item, text.replace(opening, replacement), `Change to “${replacement}”`),
    });
  } else if (
    verb?.tense === "base" &&
    !isCurrent &&
    !AMBIGUOUS_BASE.has(verb.base) &&
    pastOf(verb.base) !== verb.base
  ) {
    const replacement = capitalize(pastOf(verb.base));
    add({
      ...base,
      rule: "tense-past-role",
      severity: "low",
      title: `Use past tense for a role that has ended: “${replacement}”`,
      detail: "Keep present tense for your current role only.",
      excerpt: quote(text),
      fix: textFix(item, text.replace(opening, replacement), `Change to “${replacement}”`),
    });
  } else if (
    !verb &&
    opening &&
    count >= 4 &&
    !/(?:ed|ized|ised)$/i.test(opening)
  ) {
    add({
      ...base,
      rule: "no-action-verb",
      severity: "low",
      title: "Start this line with an action verb",
      detail: `“${opening}” does not look like an action. Lines that open with what you did are easier to scan.`,
      excerpt: quote(text),
      tips: suggestVerbs("achieve"),
      tipsLabel: "Examples",
    });
  }

  if (PRONOUN_PATTERN.test(body))
    add({
      ...base,
      rule: "bullet-pronoun",
      severity: "medium",
      title: "Remove “I”, “my” or “we”",
      detail: "Start with the verb instead: “Led a team of five” rather than “I led a team of five”.",
      excerpt: quote(text),
    });

  if (count > 32)
    add({
      ...base,
      category: "clarity",
      rule: "bullet-long",
      severity: "low",
      title: "This line is long",
      detail: `It has ${count} words. Aim for one or two lines on the page, around 12 to 25 words, or split it in two.`,
      excerpt: quote(text),
    });
  else if (count > 0 && count < 4)
    add({
      ...base,
      rule: "bullet-short",
      severity: "low",
      title: "This line is too brief to show impact",
      detail: "Add what you did, how, and what changed as a result.",
      excerpt: quote(text),
    });

  if (PASSIVE_PATTERN.test(body))
    add({
      ...base,
      category: "clarity",
      rule: "passive",
      severity: "low",
      title: "Possible passive voice",
      detail: `“${PASSIVE_PATTERN.exec(body)[0]}” hides who did the work. Make yourself the one acting.`,
      excerpt: quote(text),
    });

  if (/^[a-z]/.test(body)) {
    const offset = text.length - body.length;
    add({
      ...base,
      category: "clarity",
      rule: "bullet-capital",
      severity: "low",
      title: "Start the line with a capital letter",
      detail: "Consistent capitalisation looks careful.",
      excerpt: quote(text),
      fix: textFix(
        item,
        text.slice(0, offset) + capitalize(body),
        "Capitalise the first letter",
        true,
      ),
    });
  }
};

const checkExperience = (data, texts, add, now) => {
  const entries = (data.experience || [])
    .map((entry, index) => ({ entry, index }))
    .filter(({ entry }) => hasSectionContent(entry));
  const projects = (data.projects || []).filter(hasSectionContent);
  const bullets = texts.filter((item) => item.kind === "bullet");

  if (!entries.length && !projects.length) {
    add({
      category: "impact",
      section: "experience",
      where: "Experience",
      rule: "experience-missing",
      severity: "high",
      title: "Add work experience or a project",
      detail: "This is the part readers weigh most. Internships, volunteering and personal projects all count.",
    });
    return;
  }

  entries.forEach(({ entry, index }) => {
    const name = entryName("experience", entry, index);
    const base = { section: "experience", where: name };
    const own = bullets.filter((item) => item.target.index === index);
    if (!trimmed(entry.company) || !trimmed(entry.position))
      add({
        ...base,
        category: "structure",
        rule: "experience-incomplete",
        severity: "medium",
        title: `Add the ${!trimmed(entry.company) ? "company" : "role"} for ${name}`,
        detail: "Each role needs an employer and a job title.",
      });
    const start = monthIndex(entry.startDate);
    const end = monthIndex(entry.endDate);
    if (start === null)
      add({
        ...base,
        category: "structure",
        rule: "experience-no-start",
        severity: "medium",
        title: `Add a start date for ${name}`,
        detail: "Readers look for dates to understand your career path.",
      });
    else if (start > now)
      add({
        ...base,
        category: "structure",
        rule: "date-future",
        severity: "medium",
        title: `The start date for ${name} is in the future`,
        detail: "Check the month and year.",
      });
    if (start !== null && end === null && !entry.current)
      add({
        ...base,
        category: "structure",
        rule: "experience-no-end",
        severity: "low",
        title: `Add an end date for ${name}, or mark it as current`,
        detail: "An open-ended role can look like an oversight.",
      });
    if (start !== null && end !== null && !entry.current && end < start)
      add({
        ...base,
        category: "structure",
        rule: "date-order",
        severity: "high",
        title: `Check the dates for ${name}`,
        detail: "The end date is before the start date.",
      });
    if (start !== null && now - start > 15 * 12 && entries.length > 3)
      add({
        ...base,
        category: "structure",
        rule: "experience-old",
        severity: "low",
        title: `${name} started more than 15 years ago`,
        detail: "Older roles can usually be shortened to a single line or removed to keep the focus on recent work.",
      });

    if (!own.length)
      add({
        ...base,
        category: "impact",
        rule: "experience-no-bullets",
        severity: "high",
        title: `Describe what you did at ${name}`,
        detail: "Add three to five lines covering what you did and what it achieved.",
      });
    else {
      if (own.length === 1 && wordsOf(own[0].text).length < 25)
        add({
          ...base,
          category: "impact",
          rule: "experience-few-bullets",
          severity: "low",
          title: `Add more detail for ${name}`,
          detail: "One line rarely does a role justice. Three to five lines is typical for a recent role.",
        });
      if (own.length > 7)
        add({
          ...base,
          category: "structure",
          rule: "experience-many-bullets",
          severity: "low",
          title: `${name} has ${own.length} lines`,
          detail: "Keep the five or six strongest. Long lists bury your best results.",
        });
      if (!own.some((item) => METRIC_PATTERN.test(item.text)))
        add({
          ...base,
          category: "impact",
          rule: "experience-no-metric",
          severity: "medium",
          title: `Add a measurable result for ${name}`,
          detail: "Numbers make work concrete: how many, how much, how fast, how often. Only use figures that are accurate.",
          tips: ["Team size", "Users or customers", "Time saved", "Revenue or cost", "Percentage change", "Volume handled"],
          tipsLabel: "Things you could count",
        });
    }
  });

  const dated = entries
    .map(({ entry, index }) => ({
      index,
      name: entryName("experience", entry, index),
      start: monthIndex(entry.startDate),
      end: entry.current ? now : (monthIndex(entry.endDate) ?? now),
    }))
    .filter((item) => item.start !== null);
  if (dated.some((item, i) => i > 0 && item.start > dated[i - 1].start))
    add({
      category: "structure",
      section: "experience",
      where: "Experience",
      rule: "experience-order",
      severity: "low",
      title: "List your most recent role first",
      detail: "Readers expect reverse-chronological order, newest at the top.",
    });
  const byStart = [...dated].sort((a, b) => a.start - b.start);
  let reach = byStart.length ? byStart[0].end : 0;
  byStart.slice(1).forEach((item) => {
    if (item.start - reach > 6)
      add({
        category: "structure",
        section: "experience",
        where: "Experience",
        rule: "employment-gap",
        severity: "low",
        title: `There is a gap of ${item.start - reach} months before ${item.name}`,
        detail: "Gaps are common and not a problem in themselves. Be ready to explain it, or add study, freelance or caring work that filled the time.",
        excerpt: item.name,
      });
    reach = Math.max(reach, item.end);
  });

  if (bullets.length >= 3) {
    const quantified = bullets.filter((item) => METRIC_PATTERN.test(item.text)).length;
    if (quantified / bullets.length < 0.3)
      add({
        category: "impact",
        section: "experience",
        where: "Experience",
        rule: "low-metric-ratio",
        severity: "medium",
        title: `Only ${quantified} of ${bullets.length} experience lines include a number`,
        detail: "Aim for a figure in at least a third of your lines. Only use numbers you can stand behind.",
      });

    const withPeriod = bullets.filter((item) => /[.!?]$/.test(trimmed(item.text)));
    if (withPeriod.length && withPeriod.length < bullets.length) {
      const usePeriod = withPeriod.length > bullets.length / 2;
      add({
        category: "clarity",
        section: "experience",
        where: "Experience",
        rule: "punctuation-mixed",
        severity: "low",
        title: "Some lines end with a full stop and others do not",
        detail: `Pick one style. ${usePeriod ? "Most of your lines end with a full stop" : "Most of your lines have no full stop"}, so the fix follows that.`,
        fix: {
          label: usePeriod ? "Add full stops to every line" : "Remove full stops from every line",
          safe: true,
          kind: "punctuation",
          usePeriod,
        },
      });
    }

    const openers = new Map();
    bullets.forEach((item) => {
      const word = firstWord(item.text).toLowerCase();
      if (word && describeVerb(word)) openers.set(word, (openers.get(word) || 0) + 1);
    });
    openers.forEach((times, word) => {
      if (times < 3) return;
      const verb = describeVerb(word);
      add({
        category: "clarity",
        section: "experience",
        where: "Experience",
        rule: "repeated-verb",
        severity: "low",
        title: `“${capitalize(word)}” opens ${times} lines`,
        detail: "Varying your verbs keeps the reader's attention and shows range.",
        excerpt: capitalize(word),
        tips: suggestVerbs(verb.group, [pastOf(verb.base)]),
        tipsLabel: "Alternatives",
      });
    });

    const normalised = new Map();
    bullets.forEach((item) => {
      const key = item.text.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
      if (key.length < 12) return;
      if (normalised.has(key))
        add({
          category: "clarity",
          section: "experience",
          where: item.where,
          rule: "duplicate-bullet",
          severity: "medium",
          title: "This line appears more than once",
          detail: `The same wording is used under ${normalised.get(key)}. Repeating a line wastes space.`,
          excerpt: quote(item.text),
        });
      else normalised.set(key, item.where);
    });
  }
};

const checkSkills = (data, texts, add) => {
  const groups = Array.isArray(data.skills) ? data.skills : [];
  const all = [];
  groups.forEach((group, groupIndex) => {
    (Array.isArray(group?.skills) ? group.skills : []).forEach((skill, skillIndex) => {
      if (trimmed(skill)) all.push({ skill: trimmed(skill), groupIndex, skillIndex });
    });
  });
  const base = { category: "skills", section: "skills", where: "Skills" };

  if (all.length < 3)
    add({
      ...base,
      rule: "skills-missing",
      severity: "high",
      title: all.length ? "Add more skills" : "Add your skills",
      detail: "List the tools, methods and languages the role asks for and that you can discuss in an interview.",
    });
  else if (all.length < 6)
    add({
      ...base,
      rule: "skills-few",
      severity: "low",
      title: `You list ${all.length} skills`,
      detail: "Most resumes show 8 to 15. Add the tools and methods you use regularly.",
    });
  else if (all.length > 30)
    add({
      ...base,
      rule: "skills-many",
      severity: "low",
      title: `You list ${all.length} skills`,
      detail: "A long list dilutes your strongest skills. Keep the ones most relevant to the role, usually 8 to 15.",
    });

  const seen = new Map();
  const duplicates = [];
  all.forEach(({ skill }) => {
    const key = skill.toLowerCase();
    if (seen.has(key)) duplicates.push(skill);
    else seen.set(key, true);
  });
  if (duplicates.length)
    add({
      ...base,
      rule: "skills-duplicate",
      severity: "medium",
      title: `Duplicate skill: ${[...new Set(duplicates)].slice(0, 3).join(", ")}`,
      detail: "Each skill only needs to appear once.",
      fix: { label: "Remove duplicates", safe: true, kind: "dedupeSkills" },
    });

  const sentences = all.filter(({ skill }) => wordsOf(skill).length > 5);
  if (sentences.length)
    add({
      ...base,
      rule: "skills-sentence",
      severity: "low",
      title: "Keep each skill to a few words",
      detail: "Long entries are hard to scan. Name the skill here and describe how you used it under experience.",
      excerpt: quote(sentences[0].skill),
    });

  const cliches = all.filter(({ skill }) => SOFT_SKILL_CLICHES.has(skill.toLowerCase()));
  if (cliches.length)
    add({
      ...base,
      rule: "skills-cliche",
      severity: "low",
      title: `“${cliches[0].skill}” is a trait, not a skill`,
      detail: "Anyone can claim it. Show it through a result in your experience and use the space for a concrete skill.",
      excerpt: cliches.map(({ skill }) => skill).slice(0, 4).join(", "),
    });

  groups.forEach((group) => {
    const name = trimmed(group?.name);
    const filled = (Array.isArray(group?.skills) ? group.skills : []).filter(trimmed);
    if (name && all.length >= 3 && filled.length === 1)
      add({
        ...base,
        rule: "skills-thin-group",
        severity: "low",
        title: `“${name}” has a single skill`,
        detail: "Merge it into another group or add related skills so the heading earns its space.",
      });
  });

  const evidence = texts
    .filter((item) => item.kind !== "summary")
    .map((item) => item.text)
    .concat((data.projects || []).map((project) => str(project?.technologies)))
    .join(" \n ")
    .toLowerCase();
  if (wordsOf(evidence).length >= 30) {
    const unseen = all
      .map(({ skill }) => skill)
      .filter((skill) => skill.length >= 2 && wordsOf(skill).length <= 3)
      .filter((skill) => !SOFT_SKILL_CLICHES.has(skill.toLowerCase()))
      .filter((skill) => {
        const escaped = skill.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        return !new RegExp(`(?:^|[^a-z0-9+#])${escaped}(?:[^a-z0-9+#]|$)`).test(evidence);
      });
    if (unseen.length >= 2)
      add({
        ...base,
        rule: "skills-unevidenced",
        severity: "low",
        title: `${unseen.length} listed skills are not mentioned in your experience or projects`,
        detail: "A skill is more convincing when a line shows where you used it. Mention the most important ones in context.",
        excerpt: unseen.slice(0, 6).join(", ") + (unseen.length > 6 ? "…" : ""),
      });
  }
};

const checkOtherSections = (data, add, now) => {
  (data.education || []).forEach((entry, index) => {
    if (!hasSectionContent(entry)) return;
    const name = entryName("education", entry, index);
    const base = { category: "structure", section: "education", where: name };
    if (!trimmed(entry.institution) || !trimmed(entry.degree))
      add({
        ...base,
        rule: "education-incomplete",
        severity: "medium",
        title: `Add the ${!trimmed(entry.institution) ? "school or institution" : "degree or qualification"} for ${name}`,
        detail: "Each education entry needs both the institution and what you studied or earned.",
      });
    const start = monthIndex(entry.startDate);
    const end = monthIndex(entry.endDate);
    if (start !== null && end !== null && end < start)
      add({
        ...base,
        rule: "date-order",
        severity: "high",
        title: `Check the dates for ${name}`,
        detail: "The end date is before the start date.",
      });
    if (start === null && end === null)
      add({
        ...base,
        rule: "education-no-dates",
        severity: "low",
        title: `Add dates for ${name}`,
        detail: "A graduation year is enough.",
      });
    if (wordsOf(entry.description).length > 60)
      add({
        ...base,
        rule: "education-long",
        severity: "low",
        title: `Shorten the description for ${name}`,
        detail: "Keep education brief unless you are a recent graduate: honours, relevant modules or a thesis title.",
      });
  });
  if (!(data.education || []).some(hasSectionContent))
    add({
      category: "structure",
      section: "education",
      where: "Education",
      rule: "education-missing",
      severity: "medium",
      title: "Add education or training",
      detail: "Include your highest qualification, or relevant courses and certifications.",
    });

  (data.projects || []).forEach((entry, index) => {
    if (!hasSectionContent(entry)) return;
    const name = entryName("projects", entry, index);
    const base = { category: "impact", section: "projects", where: name };
    const description = trimmed(entry.description);
    if (!trimmed(entry.title))
      add({ ...base, category: "structure", rule: "project-no-title", severity: "medium", title: `Name ${name}`, detail: "A project needs a title the reader can refer to." });
    if (!description)
      add({ ...base, rule: "project-no-description", severity: "medium", title: `Describe ${name}`, detail: "Say what the project does, your part in it and the outcome." });
    else if (wordsOf(description).length < 8)
      add({ ...base, rule: "project-short", severity: "low", title: `Add detail to ${name}`, detail: "One more sentence on what you built and what it achieved makes a project worth listing.", excerpt: quote(description) });
    if (description && !trimmed(entry.technologies))
      add({ ...base, category: "skills", rule: "project-no-tech", severity: "low", title: `List the tools or technologies used in ${name}`, detail: "This connects the project to the skills you claim." });
    const start = monthIndex(entry.startDate);
    const end = monthIndex(entry.endDate);
    if (start !== null && end !== null && !entry.current && end < start)
      add({ ...base, category: "structure", rule: "date-order", severity: "high", title: `Check the dates for ${name}`, detail: "The end date is before the start date." });
    if (start !== null && start > now)
      add({ ...base, category: "structure", rule: "date-future", severity: "medium", title: `The start date for ${name} is in the future`, detail: "Check the month and year." });
  });

  (data.references || []).forEach((entry, index) => {
    if (!hasSectionContent(entry) || !trimmed(entry.name)) return;
    if (!trimmed(entry.email) && !trimmed(entry.phone))
      add({
        category: "structure",
        section: "references",
        where: trimmed(entry.name) || `Reference ${index + 1}`,
        rule: "reference-no-contact",
        severity: "low",
        title: `Add a way to contact ${trimmed(entry.name)}`,
        detail: "A reference without an email or phone number cannot be checked.",
      });
  });
};

const checkProse = (item, add) => {
  const base = { category: "impact", section: item.target.section, where: item.where };
  const body = stripMarker(item.text);
  const weak = WEAK_OPENERS.find(({ pattern }) => pattern.test(body));
  if (weak)
    add({
      ...base,
      rule: "weak-opener",
      severity: "low",
      title: `“${weak.phrase}” undersells this`,
      detail: "Open with what you built or did, then the result.",
      excerpt: quote(item.text),
      tips: suggestVerbs(weak.group),
      tipsLabel: `Verbs for ${GROUP_LABELS[weak.group]}`,
    });
  if (PRONOUN_PATTERN.test(body))
    add({
      ...base,
      rule: "bullet-pronoun",
      severity: "low",
      title: "Remove “I”, “my” or “we”",
      detail: "Start with the verb instead: “Built a dashboard” rather than “I built a dashboard”.",
      excerpt: quote(item.text),
    });
};

const checkLength = (data, texts, add) => {
  const skillWords = (data.skills || [])
    .flatMap((group) => (Array.isArray(group?.skills) ? group.skills : []))
    .reduce((total, skill) => total + wordsOf(skill).length, 0);
  const total = texts.reduce((sum, item) => sum + wordsOf(item.text).length, 0) + skillWords;
  if (total > 0 && total < 150)
    add({
      category: "structure",
      section: "experience",
      where: "Whole resume",
      rule: "resume-thin",
      severity: total < 60 ? "medium" : "low",
      title: "Your resume is light on detail",
      detail: `It has about ${total} words of content. A one-page resume usually has 300 to 500.`,
    });
  else if (total > 800)
    add({
      category: "structure",
      section: "experience",
      where: "Whole resume",
      rule: "resume-long",
      severity: "medium",
      title: "Your resume is probably longer than two pages",
      detail: `It has about ${total} words of content. Most roles expect one or two pages, so trim older or less relevant detail.`,
    });
  return total;
};

// ---------------------------------------------------------------------------
// Public API

const gradeFor = (score) => {
  if (score >= 88) return "Polished";
  if (score >= 72) return "Strong";
  if (score >= 50) return "Getting there";
  return "Needs work";
};

export const analyzeResume = (data = {}, options = {}) => {
  const today = options.now instanceof Date ? options.now : new Date();
  const now = today.getFullYear() * 12 + today.getMonth();
  // Entries keep their positions so fixes can address them by index;
  // anything that is not an object is treated as an empty entry.
  const list = (value) =>
    (Array.isArray(value) ? value : []).map((entry) =>
      entry && typeof entry === "object" ? entry : {},
    );
  const source = data && typeof data === "object" ? data : {};
  const resume = {
    personalInfo:
      source.personalInfo && typeof source.personalInfo === "object"
        ? source.personalInfo
        : {},
    education: list(source.education),
    experience: list(source.experience),
    skills: list(source.skills),
    projects: list(source.projects),
    references: list(source.references),
  };
  const { findings, add } = createCollector();
  const texts = collectTexts(resume);

  checkBasics(resume, add);
  checkSummary(resume, add);
  checkExperience(resume, texts, add, now);
  texts.forEach((item) => {
    checkLanguage(item, add);
    if (item.kind === "bullet") checkBullet(item, add);
    if (item.kind === "prose") checkProse(item, add);
  });
  checkSkills(resume, texts, add);
  checkOtherSections(resume, add, now);
  const words = checkLength(resume, texts, add);

  const ignored = new Set(options.ignored || []);
  const active = findings.filter((finding) => !ignored.has(finding.id));
  active.sort(
    (a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity],
  );

  const categories = COACH_CATEGORIES.map((category) => {
    const own = active.filter((finding) => finding.category === category.id);
    const perRule = new Map();
    own.forEach((finding) =>
      perRule.set(
        finding.rule,
        Math.min(
          RULE_COST_CAP,
          (perRule.get(finding.rule) || 0) + SEVERITY_COST[finding.severity],
        ),
      ),
    );
    // A missing section scores zero rather than losing a few points.
    const empty = own.some((finding) =>
      ["summary-missing", "experience-missing", "skills-missing"].includes(finding.rule),
    );
    const cost = [...perRule.values()].reduce((sum, value) => sum + value, 0);
    return {
      ...category,
      count: own.length,
      score: empty ? 0 : Math.max(0, 100 - cost),
    };
  });
  const totalWeight = categories.reduce((sum, category) => sum + category.weight, 0);
  const score = Math.round(
    categories.reduce((sum, category) => sum + category.score * category.weight, 0) /
      totalWeight,
  );

  const bullets = texts.filter((item) => item.kind === "bullet");
  return {
    score,
    grade: gradeFor(score),
    categories,
    findings: active,
    ignoredCount: findings.length - active.length,
    ignoredIds: findings
      .filter((finding) => ignored.has(finding.id))
      .map((finding) => finding.id),
    stats: {
      words,
      bullets: bullets.length,
      quantified: bullets.filter((item) => METRIC_PATTERN.test(item.text)).length,
      actionOpeners: bullets.filter((item) => {
        const verb = describeVerb(firstWord(item.text));
        return verb && verb.tense !== "gerund" && verb.tense !== "third";
      }).length,
      quickFixes: active.filter((finding) => finding.fix?.safe).length,
    },
  };
};

// Returns `{ section, value }` to hand to the editor, or null when the text
// has changed since the finding was produced.
export const applyFix = (data, finding) => {
  const fix = finding?.fix;
  if (!fix) return null;
  if (fix.kind === "dedupeSkills") {
    const seen = new Set();
    const value = (data.skills || []).map((group) => ({
      ...group,
      skills: (Array.isArray(group.skills) ? group.skills : []).filter((skill) => {
        const key = trimmed(skill).toLowerCase();
        if (!key) return true;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      }),
    }));
    return { section: "skills", value };
  }
  if (fix.kind === "punctuation") {
    const value = (data.experience || []).map((entry) =>
      Array.isArray(entry?.responsibilities)
        ? {
            ...entry,
            responsibilities: entry.responsibilities.map((bullet) => {
              const text = str(bullet).trimEnd();
              if (!text) return bullet;
              if (fix.usePeriod) return /[.!?]$/.test(text) ? text : `${text}.`;
              return text.replace(/\.$/, "");
            }),
          }
        : entry,
    );
    return { section: "experience", value };
  }
  if (!fix.target || readTarget(data, fix.target) !== fix.before) return null;
  return {
    section: fix.target.section,
    value: writeTarget(data, fix.target, fix.after),
  };
};

// Applies every mechanical correction (spelling, spacing, capitals, duplicate
// skills, punctuation style). Wording changes are never applied in bulk.
export const applyQuickFixes = (data, options = {}) => {
  let working = clone(data || {});
  const changed = new Set();
  let applied = 0;
  for (let guard = 0; guard < 300; guard += 1) {
    const next = analyzeResume(working, options).findings.find(
      (finding) => finding.fix?.safe,
    );
    if (!next) break;
    const result = applyFix(working, next);
    if (!result || JSON.stringify(result.value) === JSON.stringify(working[result.section])) break;
    working = { ...working, [result.section]: result.value };
    changed.add(result.section);
    applied += 1;
  }
  return { data: working, sections: [...changed], applied };
};
