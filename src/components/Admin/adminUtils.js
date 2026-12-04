import { format, formatDistanceToNowStrict } from "date-fns";
import { useCallback, useEffect, useRef, useState } from "react";

export const visuallyHidden = {
  position: "absolute",
  width: 1,
  height: 1,
  p: 0,
  m: -1,
  overflow: "hidden",
  clip: "rect(0 0 0 0)",
  whiteSpace: "nowrap",
  border: 0,
};

export const SECTIONS = [
  { key: "overview", label: "Overview", path: "/admin", blurb: "Who is using MakeMyForte, and how." },
  { key: "users", label: "Users", path: "/admin/users", blurb: "Everyone who has signed in." },
  { key: "activity", label: "Activity", path: "/admin/activity", blurb: "What people did, most recent first." },
  { key: "content", label: "Content", path: "/admin/content", blurb: "Blog posts and the site announcement." },
  { key: "published", label: "Published", path: "/admin/published", blurb: "Resumes that are shared with a public link." },
  { key: "settings", label: "Settings", path: "/admin/settings", blurb: "Admins, audit log and server health." },
];

export const sectionFromPath = (pathname) => {
  const key = pathname.replace(/^\/admin\/?/, "").split("/")[0] || "overview";
  return SECTIONS.find((section) => section.key === key) || null;
};

export const EVENT_LABELS = {
  session_start: "Opened the app",
  resume_created: "Created a resume",
  resume_opened: "Opened a resume",
  resume_deleted: "Deleted a resume",
  resume_duplicated: "Duplicated a resume",
  preview_opened: "Opened the preview",
  export_pdf: "Downloaded a PDF",
  export_docx: "Downloaded a Word file",
  export_print: "Printed or saved as PDF",
  resume_published: "Published a resume",
  resume_unpublished: "Unpublished a resume",
  ai_used: "Used the AI assistant",
  coach_fix_applied: "Applied a coach suggestion",
  template_changed: "Changed the template",
  import_used: "Imported a resume",
  backup_downloaded: "Downloaded a backup",
  app_installed: "Installed the app",
  jobs_searched: "Searched for jobs",
  job_apply_clicked: "Opened a job to apply",
  job_saved: "Saved a job",
  employer_registered: "Registered as an employer",
  job_posted: "Posted a job",
  job_applied: "Applied to a posted job",
};

export const AUDIT_LABELS = {
  "admins.bootstrap": "Admin access set up",
  "admins.grant": "Granted admin access",
  "admins.revoke": "Removed admin access",
  "users.disable": "Disabled an account",
  "users.enable": "Enabled an account",
  "users.delete": "Deleted an account",
  "published.takedown": "Took down a public resume",
  "events.prune": "Removed old usage events",
  "content.saveDraft": "Saved a draft",
  "content.publish": "Published a post",
  "content.unpublish": "Unpublished a post",
  "content.delete": "Deleted a post",
  "content.setOverride": "Changed a built-in post",
  "content.setAnnouncement": "Changed the announcement",
};

export const CATEGORIES = [
  { id: "resume-basics", label: "Resume basics" },
  { id: "resume-sections", label: "Resume sections" },
  { id: "ats-and-formatting", label: "ATS and formatting" },
  { id: "cover-letters", label: "Cover letters" },
  { id: "career-situations", label: "Career situations" },
  { id: "job-search", label: "Job search" },
  { id: "interviews", label: "Interviews" },
  { id: "linkedin-and-branding", label: "LinkedIn and branding" },
];
export const categoryLabel = (id) =>
  CATEGORIES.find((category) => category.id === id)?.label || "Uncategorised";

export const POST_LIMITS = { title: 120, description: 200, body: 60000, slug: 80 };
export const ANNOUNCEMENT_LIMITS = { text: 160, href: 300 };

export const slugify = (value) =>
  String(value || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, POST_LIMITS.slug)
    .replace(/-+$/g, "");

export const formatNumber = (value) =>
  typeof value === "number" && Number.isFinite(value) ? value.toLocaleString() : "–";

export const formatDate = (ms) => (ms ? format(new Date(ms), "d MMM yyyy") : "–");
export const formatDateTime = (ms) => (ms ? format(new Date(ms), "d MMM yyyy, HH:mm") : "–");
export const formatAgo = (ms) =>
  ms ? `${formatDistanceToNowStrict(new Date(ms))} ago` : "Never";
// "2026-12-03" -> "3 Dec"
export const formatDay = (isoDay) => {
  const [year, month, day] = String(isoDay).split("-").map(Number);
  return year ? format(new Date(year, month - 1, day), "d MMM") : "";
};
export const formatHour = (hour) => `${String(hour).padStart(2, "0")}:00`;

export const initialOf = (user) =>
  (user?.name || user?.email || "?").trim().charAt(0).toUpperCase();

/**
 * Runs an async loader and tracks { data, error, loading }. `reload(arg)`
 * runs it again; the latest call always wins.
 */
export const useAsync = (loader, deps = []) => {
  const [state, setState] = useState({ data: null, error: "", loading: true });
  const run = useRef(0);
  const load = useCallback(
    async (argument) => {
      const id = ++run.current;
      setState((previous) => ({ ...previous, error: "", loading: true }));
      try {
        const data = await loader(argument);
        if (id === run.current) setState({ data, error: "", loading: false });
      } catch (error) {
        if (id === run.current)
          setState((previous) => ({
            data: previous.data,
            error: error?.message || "Something went wrong. Please try again.",
            loading: false,
          }));
      }
    },
    // The caller lists what the loader depends on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    deps,
  );
  useEffect(() => {
    load();
  }, [load]);
  return { ...state, reload: load };
};
