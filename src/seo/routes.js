// The public, indexable pages that are not blog content, and the rules for
// which paths must never be indexed. One source of truth for the runtime
// <Seo> component, the prerender script and the sitemap.

export const HOME = {
  path: "/",
  title: "MakeMyForte: Build a resume you're proud to send",
  description:
    "A resume builder with 24 layouts, an AI writing assistant you stay in control of, a private share link and PDF or Word export. Free to start.",
  heading: "Build a resume you're proud to send",
  summary: [
    "MakeMyForte is a resume builder that helps with the words and leaves the decisions to you. Sign in with Google and your first resume opens with your name already on it.",
    "Choose from 24 layouts, get writing suggestions you review before anything changes, publish a read-only link you can switch off, and export a PDF or an editable Word file. It works in a phone browser and installs like an app.",
  ],
};

export const STATIC_PAGES = [
  {
    path: "/about-us",
    name: "About",
    title: "About MakeMyForte | Our mission and values",
    description:
      "MakeMyForte exists to make writing a clear, professional resume simpler for everyone, from first-time applicants to experienced professionals.",
    heading: "About MakeMyForte",
    summary: [
      "MakeMyForte is a resume builder made to simplify writing a professional, personal resume, for recent graduates and experienced professionals alike.",
    ],
  },
  {
    path: "/our-team",
    name: "Our team",
    title: "The team behind MakeMyForte",
    description:
      "Meet the people who design, build and look after MakeMyForte, the resume builder with 24 layouts and a writing assistant you control.",
    heading: "MakeMyForte team",
    summary: ["The people who design, build and look after MakeMyForte."],
  },
  {
    path: "/contact-us",
    name: "Contact",
    title: "Contact MakeMyForte | Questions and feedback",
    description:
      "Get in touch with the MakeMyForte team with a question, a problem or feedback about the resume builder. Send a message through the contact form.",
    heading: "Contact us",
    summary: [
      "Have a question, found a problem or want to suggest something? Send the MakeMyForte team a message through the contact form.",
    ],
  },
  {
    path: "/privacy-policy",
    name: "Privacy policy",
    title: "Privacy policy | MakeMyForte",
    description:
      "How MakeMyForte collects, uses, stores and protects your account details and resume content, and the choices you have over your data.",
    heading: "Privacy policy",
    summary: [
      "How MakeMyForte collects, uses, stores and protects your account details and resume content, and the choices you have over your data.",
    ],
  },
  {
    path: "/terms-and-conditions",
    name: "Terms and conditions",
    title: "Terms and conditions | MakeMyForte",
    description:
      "The terms that apply when you use MakeMyForte to create, store, publish and export resumes, including acceptable use and your responsibilities.",
    heading: "Terms and conditions",
    summary: [
      "The terms that apply when you use MakeMyForte to create, store, publish and export resumes.",
    ],
  },
  {
    path: "/copyright",
    name: "Copyright",
    title: "Copyright notice | MakeMyForte",
    description:
      "Copyright information for the MakeMyForte website, software and resume layouts, and who owns the resume content that you write with it.",
    heading: "Copyright notice",
    summary: [
      "Copyright information for the MakeMyForte website, software and resume layouts. The resume content you write remains yours.",
    ],
  },
];

export const BLOG_INDEX = {
  path: "/blogs",
  name: "Blog",
  title: "Resume and job search advice | MakeMyForte Blog",
  description:
    "Practical guides on writing resumes and cover letters, formatting for applicant tracking systems, interviews, LinkedIn and running a job search.",
  heading: "Resume and career advice",
  intro:
    "Practical, plainly written guides on resumes, cover letters, interviews and the job search. No invented statistics, no tricks.",
};

// Links shown in the prerendered navigation and the public footer, so every
// public page is reachable without JavaScript.
export const PUBLIC_NAV = [
  { path: "/", name: "Home" },
  { path: BLOG_INDEX.path, name: BLOG_INDEX.name },
  ...STATIC_PAGES.map(({ path, name }) => ({ path, name })),
];

// Signed-in or personal areas. Never indexed; also sent as X-Robots-Tag
// from public/_headers and disallowed in robots.txt.
export const PRIVATE_PREFIXES = ["/dashboard", "/resume/", "/admin", "/jobs", "/employer", "/preview-only/", "/portfolio/"];

export const isPrivatePath = (pathname = "/") =>
  PRIVATE_PREFIXES.some(
    (prefix) =>
      pathname === prefix ||
      pathname === prefix.replace(/\/$/, "") ||
      pathname.startsWith(prefix.endsWith("/") ? prefix : `${prefix}/`),
  );

export const ROBOTS_DISALLOW = ["/dashboard", "/resume/", "/admin", "/jobs", "/employer", "/preview-only/", "/portfolio/", "/.netlify/"];

export const findStaticPage = (pathname) =>
  STATIC_PAGES.find((page) => page.path === pathname) || null;
