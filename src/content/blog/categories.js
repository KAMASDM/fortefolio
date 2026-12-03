// Blog categories. Plain data so Node scripts can import it; the icon and
// cover artwork for each id live in src/pages/blog/covers.jsx.

export const CATEGORIES = [
  {
    id: "resume-basics",
    label: "Resume basics",
    description:
      "Formats, length, structure and the fundamentals of a resume that is easy to read and easy to say yes to.",
  },
  {
    id: "resume-sections",
    label: "Resume sections",
    description:
      "How to write each part of a resume: summary, experience, skills, education, projects and the rest.",
  },
  {
    id: "ats-and-formatting",
    label: "ATS and formatting",
    description:
      "Plain facts about applicant tracking systems, file types, fonts and layouts that survive automated parsing.",
  },
  {
    id: "cover-letters",
    label: "Cover letters",
    description:
      "Openings, structure, closings and examples for cover letters that add something your resume cannot.",
  },
  {
    id: "career-situations",
    label: "Career situations",
    description:
      "Resume advice for career changes, gaps, first jobs, returning to work and other real-life situations.",
  },
  {
    id: "job-search",
    label: "Job search",
    description:
      "Finding roles, tailoring applications, following up and staying organised through a job search.",
  },
  {
    id: "interviews",
    label: "Interviews",
    description:
      "Preparing for interviews: common questions, telling your story clearly and what to do afterwards.",
  },
  {
    id: "linkedin-and-branding",
    label: "LinkedIn and branding",
    description:
      "Making your LinkedIn profile, portfolio and online presence agree with, and add to, your resume.",
  },
];

const byId = new Map(CATEGORIES.map((category) => [category.id, category]));

const titleCase = (id) =>
  String(id || "")
    .replace(/-/g, " ")
    .replace(/^\w/, (letter) => letter.toUpperCase());

// Admin-written posts may use a category that is not in the list above.
export const getCategory = (id) =>
  byId.get(id) || {
    id: id || "general",
    label: titleCase(id) || "General",
    description: "",
    custom: true,
  };

export const isKnownCategory = (id) => byId.has(id);
export const categoryPath = (id) => `/blogs/category/${id}`;
