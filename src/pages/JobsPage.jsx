import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link as RouterLink, useNavigate, useSearchParams } from "react-router-dom";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  FormControlLabel,
  IconButton,
  Link,
  MenuItem,
  Skeleton,
  Snackbar,
  Stack,
  Switch,
  Tab,
  Tabs,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import ArrowBackRounded from "@mui/icons-material/ArrowBackRounded";
import BookmarkBorderRounded from "@mui/icons-material/BookmarkBorderRounded";
import BookmarkRounded from "@mui/icons-material/BookmarkRounded";
import CheckCircleRounded from "@mui/icons-material/CheckCircleRounded";
import HomeRounded from "@mui/icons-material/HomeRounded";
import OpenInNewRounded from "@mui/icons-material/OpenInNewRounded";
import SearchRounded from "@mui/icons-material/SearchRounded";
import WorkRounded from "@mui/icons-material/WorkRounded";
import { useAuth } from "../context/AuthContext";
import { CurvedSheet, NightPanel } from "../components/Neu/NightPanel";
import NotchBar from "../components/Neu/NotchBar";
import Dock from "../components/Neu/Dock";
import ForteFolioLogo from "../components/DashboardPage/ForteFolioLogo";
import { nightField, nightRaised } from "../design/neumorphic";
import { accent, gradients, ink, neu } from "../design/tokens";
import { subscribeToResumes } from "../services/resumeService";
import { searchJobs } from "../services/jobsService";
import {
  JOB_COUNTRIES,
  formatPosted,
  formatSalary,
  rankJobs,
  resumeProfile,
  scoreJob,
} from "../services/jobs/jobMatch";
import { listTracked, readTracker, setJobStatus } from "../services/jobs/jobTracker";
import { track } from "../services/usage";
import ApplyDialog from "../components/Employer/ApplyDialog";
import {
  applyToJob,
  subscribeJobPosts,
  subscribeMyApplications,
  withdrawApplication,
} from "../services/employerService";
import { DIRECT_PREFIX, filterDirectJobs, toListing } from "../services/employer/jobPostModel";

const ORIGIN = typeof window !== "undefined" ? window.location.origin : "";

const EMPTY_RESULTS = {
  status: "idle",
  jobs: [],
  nextCursor: "",
  total: null,
  attribution: null,
  remoteOnlySource: false,
  error: "",
  query: null,
};

const fieldSx = {
  ...nightField,
  "& .MuiOutlinedInput-root": {
    ...nightField["& .MuiOutlinedInput-root"],
    minHeight: 46,
  },
  "& .MuiOutlinedInput-input": { px: 2.25 },
  "& .MuiSelect-select": { color: "#fff" },
  "& .MuiOutlinedInput-root.Mui-focused": {
    boxShadow: `${neu.night.shadow.pressed}, 0 0 0 3px rgba(191, 173, 255, 0.35)`,
  },
};

const labelSx = {
  display: "block",
  mb: 0.75,
  ml: 1.5,
  fontSize: "0.8125rem",
  fontWeight: 600,
  letterSpacing: "0.01em",
  color: neu.night.soft,
};

// A label that sits above its control, on the panel, where it stays readable.
const Field = ({ id, label, select = false, children, sx }) => (
  <Box sx={{ minWidth: 0, ...sx }}>
    {select ? (
      <Typography component="span" id={`${id}-label`} sx={labelSx}>
        {label}
      </Typography>
    ) : (
      <Typography component="label" htmlFor={id} sx={labelSx}>
        {label}
      </Typography>
    )}
    {children}
  </Box>
);

const MENU_PROPS = { PaperProps: { sx: { maxHeight: 320, borderRadius: "16px" } } };

const MatchBadge = ({ match }) => {
  const strong = match.score >= 70;
  return (
    <Box
      sx={{
        flexShrink: 0,
        minWidth: 64,
        px: 1,
        py: 0.75,
        textAlign: "center",
        borderRadius: "16px",
        background: neu.face,
        boxShadow: neu.shadow.raisedSm,
      }}
    >
      <Typography
        component="span"
        sx={{
          display: "block",
          fontSize: "1.125rem",
          fontWeight: 800,
          lineHeight: 1.1,
          color: strong ? accent.mint : "primary.main",
        }}
      >
        {match.score}%
      </Typography>
      <Typography component="span" sx={{ display: "block", fontSize: "0.6875rem", color: ink[500] }}>
        match
      </Typography>
    </Box>
  );
};

// What a posting made on MakeMyForte offers in place of the job board link.
const DirectActions = ({ job, applied, onDirectApply, onWithdraw }) => {
  if (job.own) {
    return (
      <Button component={RouterLink} to="/employer" variant="outlined">
        Manage your posting
      </Button>
    );
  }
  if (applied) {
    return (
      <Button onClick={() => onWithdraw(job)} aria-label={`Withdraw your application for ${job.title}`}>
        Withdraw application
      </Button>
    );
  }
  if (job.status !== "open") {
    return (
      <Typography sx={{ fontSize: "0.875rem", color: ink[700] }}>
        No longer accepting applications
      </Typography>
    );
  }
  return (
    <Button
      variant="contained"
      onClick={() => onDirectApply(job)}
      aria-label={`Apply with your resume for ${job.title}${job.company ? ` at ${job.company}` : ""}`}
    >
      Apply with resume
    </Button>
  );
};

const JobCard = ({ job, status, appliedDirect = false, onStatus, onApply, onDirectApply, onWithdraw }) => {
  const salary = formatSalary(job);
  const posted = formatPosted(job.postedAt);
  const facts = [job.type, salary, posted].filter(Boolean);
  const saved = status === "saved";
  const applied = job.direct ? appliedDirect : status === "applied";
  return (
    <Box
      component="li"
      data-testid="job-card"
      sx={{
        listStyle: "none",
        p: { xs: 2, sm: 2.5 },
        borderRadius: "24px",
        background: neu.face,
        boxShadow: neu.shadow.raised,
      }}
    >
      <Box sx={{ display: "flex", gap: 1.5, alignItems: "flex-start" }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography
            component="h3"
            sx={{ fontSize: "1.0625rem", fontWeight: 700, lineHeight: 1.3, color: ink[900], overflowWrap: "anywhere" }}
          >
            {job.title}
          </Typography>
          <Typography sx={{ mt: 0.25, fontSize: "0.9375rem", color: ink[700], overflowWrap: "anywhere" }}>
            {[job.company, job.location].filter(Boolean).join(" · ")}
          </Typography>
        </Box>
        {job.match?.score > 0 && <MatchBadge match={job.match} />}
      </Box>

      {(facts.length > 0 || job.remote || applied || job.direct) && (
        <Stack direction="row" flexWrap="wrap" gap={0.75} sx={{ mt: 1.25 }}>
          {applied && (
            <Chip
              size="small"
              icon={<CheckCircleRounded />}
              label="Applied"
              sx={{ bgcolor: accent.mintSoft, color: accent.mint, fontWeight: 700, "& .MuiChip-icon": { color: accent.mint } }}
            />
          )}
          {job.direct && <Chip size="small" label="Direct apply" color="primary" sx={{ fontWeight: 700 }} />}
          {job.remote && <Chip size="small" label="Remote" variant="outlined" />}
          {facts.map((fact) => (
            <Chip key={fact} size="small" label={fact} variant="outlined" />
          ))}
        </Stack>
      )}

      {job.match?.matched.length > 0 && (
        <Typography sx={{ mt: 1.25, fontSize: "0.875rem", color: accent.mint, fontWeight: 600 }}>
          Mentions your skills: {job.match.matched.slice(0, 6).join(", ")}
        </Typography>
      )}

      {job.description && (
        <Typography
          sx={{
            mt: 1,
            fontSize: "0.875rem",
            lineHeight: 1.55,
            color: ink[700],
            display: "-webkit-box",
            WebkitLineClamp: 3,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
          }}
        >
          {job.description}
        </Typography>
      )}

      <Stack direction="row" flexWrap="wrap" alignItems="center" gap={1} sx={{ mt: 2 }}>
        {job.direct ? (
          <DirectActions job={job} applied={applied} onDirectApply={onDirectApply} onWithdraw={onWithdraw} />
        ) : (
          <>
            <Button
              component="a"
              href={job.url}
              target="_blank"
              rel="noopener noreferrer"
              variant="contained"
              endIcon={<OpenInNewRounded />}
              onClick={() => onApply(job)}
              aria-label={`Apply for ${job.title}${job.company ? ` at ${job.company}` : ""} (opens in a new tab)`}
            >
              Apply
            </Button>
            <Button
              onClick={() => onStatus(job, applied ? null : "applied")}
              aria-pressed={applied}
              aria-label={`${applied ? "Unmark" : "Mark"} ${job.title} as applied`}
            >
              {applied ? "Applied ✓" : "Mark as applied"}
            </Button>
          </>
        )}
        <Tooltip title={saved ? "Remove from saved" : "Save for later"}>
          <IconButton
            onClick={() => onStatus(job, saved ? null : "saved")}
            aria-pressed={saved}
            aria-label={`${saved ? "Remove" : "Save"} ${job.title}${saved ? " from saved" : " for later"}`}
            sx={{ ml: "auto", color: saved ? "primary.main" : ink[500] }}
          >
            {saved ? <BookmarkRounded /> : <BookmarkBorderRounded />}
          </IconButton>
        </Tooltip>
      </Stack>
    </Box>
  );
};

const Message = ({ title, children, action }) => (
  <Box sx={{ py: { xs: 5, sm: 7 }, textAlign: "center", maxWidth: 480, mx: "auto" }}>
    <Typography component="h3" sx={{ fontSize: "1.125rem", fontWeight: 700, color: ink[900] }}>
      {title}
    </Typography>
    <Typography sx={{ mt: 1, color: ink[700], lineHeight: 1.6 }}>{children}</Typography>
    {action && <Box sx={{ mt: 2.5 }}>{action}</Box>}
  </Box>
);

export default function JobsPage() {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const uid = currentUser?.uid;

  const [resumes, setResumes] = useState(null);
  const [resumeId, setResumeId] = useState(params.get("resume") || "");
  const [form, setForm] = useState({ what: "", where: "", country: "us", remoteOnly: false });
  const [results, setResults] = useState(EMPTY_RESULTS);
  const [loadingMore, setLoadingMore] = useState(false);
  const [tab, setTab] = useState("matches");
  const [tracker, setTracker] = useState(() => readTracker(uid));
  const [posts, setPosts] = useState([]);
  const [myApplications, setMyApplications] = useState({});
  const [applyFor, setApplyFor] = useState(null);
  const [withdrawing, setWithdrawing] = useState(null);
  const [notice, setNotice] = useState("");
  const requestRef = useRef(0);
  const primedRef = useRef("");
  const titleRef = useRef(null);
  const pinnedPost = params.get("post") || "";

  useEffect(() => setTracker(readTracker(uid)), [uid]);

  // Jobs posted by employers on MakeMyForte, and the ones this person applied to.
  useEffect(() => {
    if (!uid) return undefined;
    const stopPosts = subscribeJobPosts(setPosts, () => setPosts([]));
    const stopApplications = subscribeMyApplications(uid, setMyApplications, () => setMyApplications({}));
    return () => {
      stopPosts();
      stopApplications();
    };
  }, [uid]);

  useEffect(() => {
    if (!uid) return undefined;
    return subscribeToResumes(
      uid,
      (records) =>
        setResumes(
          [...records].sort(
            (a, b) => (b.metadata?.lastModified || 0) - (a.metadata?.lastModified || 0),
          ),
        ),
      () => setResumes([]),
    );
  }, [uid]);

  const selected = useMemo(
    () => resumes?.find((record) => record.id === resumeId) || resumes?.[0] || null,
    [resumes, resumeId],
  );
  const profile = useMemo(
    () =>
      resumeProfile(
        selected?.resumeData,
        typeof navigator !== "undefined" ? navigator.language : "",
      ),
    [selected],
  );

  const runSearch = useCallback(async (query) => {
    const request = ++requestRef.current;
    setTab("matches");
    setResults({ ...EMPTY_RESULTS, status: "loading", query });
    try {
      const found = await searchJobs(query);
      if (request !== requestRef.current) return;
      setResults({ ...EMPTY_RESULTS, ...found, status: "done", query });
      track("jobs_searched");
    } catch (error) {
      if (request !== requestRef.current) return;
      setResults({ ...EMPTY_RESULTS, status: "error", error: error.message, query });
    }
  }, []);

  // Each time a different resume is chosen, fill the search from it and run it.
  useEffect(() => {
    if (!selected || primedRef.current === selected.id) return;
    primedRef.current = selected.id;
    const next = { what: profile.what, where: profile.where, country: profile.country, remoteOnly: false };
    setForm(next);
    if (next.what.trim().length >= 2) runSearch(next);
    else setResults(EMPTY_RESULTS);
  }, [selected, profile, runSearch]);

  const handleSubmit = (event) => {
    event.preventDefault();
    const query = { ...form, what: form.what.trim(), where: form.where.trim() };
    if (query.what.length < 2) {
      titleRef.current?.focus();
      return;
    }
    runSearch(query);
  };

  const loadMore = async () => {
    if (!results.nextCursor || loadingMore) return;
    const request = requestRef.current;
    setLoadingMore(true);
    try {
      const found = await searchJobs({ ...results.query, cursor: results.nextCursor });
      if (request !== requestRef.current) return;
      setResults((current) => {
        const seen = new Set(current.jobs.map((job) => job.id));
        return {
          ...current,
          jobs: [...current.jobs, ...found.jobs.filter((job) => !seen.has(job.id))],
          nextCursor: found.nextCursor,
        };
      });
    } catch (error) {
      if (request === requestRef.current)
        setResults((current) => ({ ...current, nextCursor: "", error: error.message }));
    } finally {
      setLoadingMore(false);
    }
  };

  const matchProfile = useMemo(
    () => ({ what: results.query?.what || profile.what, skills: profile.skills }),
    [results.query, profile],
  );
  const ranked = useMemo(() => rankJobs(results.jobs, matchProfile), [results.jobs, matchProfile]);
  const saved = useMemo(() => listTracked(tracker, "saved"), [tracker]);
  const applied = useMemo(() => listTracked(tracker, "applied"), [tracker]);

  const listingById = useMemo(
    () =>
      new Map(
        posts.map((post) => {
          const listing = toListing(post, ORIGIN);
          return [listing.id, { ...listing, own: listing.employerUid === uid }];
        }),
      ),
    [posts, uid],
  );
  // A posting that is gone or closed is still shown where the person kept it.
  const directListing = useCallback(
    (postId, fallback = {}) =>
      listingById.get(`${DIRECT_PREFIX}${postId}`) || {
        ...toListing({ ...fallback, id: postId, status: "closed" }, ORIGIN),
        postedAt: null,
      },
    [listingById],
  );
  const direct = useMemo(() => {
    const pinnedId = `${DIRECT_PREFIX}${pinnedPost}`;
    const relevant = filterDirectJobs([...listingById.values()], results.query).filter(
      (listing) => listing.id !== pinnedId,
    );
    const pinned = listingById.get(pinnedId);
    return [
      ...(pinned ? rankJobs([pinned], matchProfile) : []),
      ...rankJobs(relevant, matchProfile),
    ];
  }, [listingById, results.query, matchProfile, pinnedPost]);
  const appliedDirect = useMemo(
    () =>
      Object.entries(myApplications)
        .sort((a, b) => (b[1]?.appliedAt || 0) - (a[1]?.appliedAt || 0))
        .map(([postId, application]) => directListing(postId, application)),
    [myApplications, directListing],
  );

  const handleDirectApply = async (job, resume, details) => {
    await applyToJob(uid, job, resume, details);
    track("job_applied");
    setApplyFor(null);
    setNotice(`Application sent${job.company ? ` to ${job.company}` : ""}.`);
  };
  const confirmWithdraw = async () => {
    const job = withdrawing;
    setWithdrawing(null);
    try {
      await withdrawApplication(uid, job.postId);
      setNotice("Application withdrawn.");
    } catch {
      setNotice("The application was not withdrawn. Please try again.");
    }
  };

  const handleStatus = (job, status) => {
    setTracker(setJobStatus(uid, job, status));
    if (status === "saved") track("job_saved");
  };
  const handleApply = () => track("job_apply_clicked");

  const renderList = (jobs) => (
    <Box component="ul" sx={{ m: 0, p: 0, display: "grid", gap: 2.5 }}>
      {jobs.map((job) => (
        <JobCard
          key={job.id}
          job={job}
          status={tracker[job.id]?.status}
          appliedDirect={job.direct && Boolean(myApplications[job.postId])}
          onStatus={handleStatus}
          onApply={handleApply}
          onDirectApply={setApplyFor}
          onWithdraw={setWithdrawing}
        />
      ))}
    </Box>
  );

  const scored = (job) => ({ ...job, match: scoreJob(job, matchProfile) });
  const renderTracked = (entries, empty, first = []) => {
    const jobs = [
      ...first,
      ...entries.map((entry) =>
        String(entry.job.id).startsWith(DIRECT_PREFIX)
          ? directListing(String(entry.job.id).slice(DIRECT_PREFIX.length), entry.job)
          : entry.job,
      ),
    ];
    return jobs.length ? renderList(jobs.map(scored)) : empty;
  };

  const renderDirect = () =>
    direct.length > 0 && (
      <Box component="section" aria-labelledby="direct-jobs-title" sx={{ mb: 4 }}>
        <Typography id="direct-jobs-title" component="h2" sx={{ fontSize: "1.125rem", fontWeight: 800, color: ink[900] }}>
          Hiring on MakeMyForte
        </Typography>
        <Typography sx={{ mt: 0.25, mb: 2, color: ink[700], fontSize: "0.9375rem" }}>
          Posted here by the employer. Apply in one step with your resume.
        </Typography>
        {renderList(direct)}
      </Box>
    );

  const renderMatches = () => (
    <>
      {renderDirect()}
      {direct.length > 0 && results.status !== "idle" && (
        <Typography component="h2" sx={{ mb: 2, fontSize: "1.125rem", fontWeight: 800, color: ink[900] }}>
          From job boards
        </Typography>
      )}
      {renderBoards()}
    </>
  );

  const renderBoards = () => {
    if (results.status === "loading" || resumes === null) {
      return (
        <Box role="status" aria-label="Loading jobs" sx={{ display: "grid", gap: 2.5 }}>
          {[0, 1, 2].map((key) => (
            <Skeleton key={key} variant="rounded" height={170} sx={{ borderRadius: "24px" }} />
          ))}
        </Box>
      );
    }
    if (results.status === "error") {
      return (
        <Alert
          severity="warning"
          action={
            <Button color="inherit" size="small" onClick={() => runSearch(results.query)}>
              Try again
            </Button>
          }
        >
          {results.error}
        </Alert>
      );
    }
    if (results.status === "idle") {
      if (direct.length > 0 && resumes.length > 0) return null;
      return resumes.length === 0 ? (
        <Message
          title="Search for a role, or start with a resume"
          action={
            <Button component={RouterLink} to="/dashboard" variant="contained">
              Create a resume
            </Button>
          }
        >
          Type a job title above to see openings. Once you have a resume, we fill the search from it
          and show how well each job fits.
        </Message>
      ) : (
        <Message title="Tell us what role you want">
          This resume has no job title or work experience yet, so there is nothing to search with.
          Type a job title above, or add one to your resume.
        </Message>
      );
    }
    if (ranked.length === 0) {
      return (
        <Message title="No jobs found for that search">
          Try a shorter or more common job title, clear the location, or search another country.
        </Message>
      );
    }
    return (
      <>
        <Typography role="status" sx={{ mb: 2, color: ink[700], fontSize: "0.9375rem" }}>
          {results.total
            ? `${results.total.toLocaleString()} jobs found for “${results.query.what}”. Showing ${ranked.length}, best fit first.`
            : `Showing ${ranked.length} jobs for “${results.query.what}”, best fit first.`}
          {results.remoteOnlySource && " These are remote roles."}
        </Typography>
        {renderList(ranked)}
        {results.error && (
          <Alert severity="warning" sx={{ mt: 2 }}>
            {results.error}
          </Alert>
        )}
        {results.nextCursor && (
          <Box sx={{ mt: 3, textAlign: "center" }}>
            <Button
              variant="outlined"
              onClick={loadMore}
              disabled={loadingMore}
              startIcon={loadingMore ? <CircularProgress size={16} /> : null}
            >
              {loadingMore ? "Loading…" : "Show more jobs"}
            </Button>
          </Box>
        )}
      </>
    );
  };

  return (
    <>
      <NightPanel component="header" sx={{ pt: 0 }}>
        <NotchBar
          left={
            <Box sx={{ display: "flex", alignItems: "center", gap: 1.25, minWidth: 0 }}>
              <Tooltip title="Back to my resumes">
                <IconButton
                  component={RouterLink}
                  to="/dashboard"
                  aria-label="Back to my resumes"
                  sx={{
                    color: "#fff",
                    width: 40,
                    height: 40,
                    ...nightRaised,
                    "&:hover": { background: neu.night.face },
                    "&:active": { boxShadow: neu.night.shadow.pressed },
                  }}
                >
                  <ArrowBackRounded fontSize="small" />
                </IconButton>
              </Tooltip>
              <Box sx={{ display: { xs: "none", sm: "flex" }, alignItems: "center", gap: 1.25 }}>
                <ForteFolioLogo />
                <Typography variant="h6" component="p" noWrap sx={{ fontWeight: 700, color: "#fff" }}>
                  MakeMyForte
                </Typography>
              </Box>
            </Box>
          }
        >
          <Box
            aria-hidden
            sx={{
              width: 54,
              height: 54,
              display: "grid",
              placeItems: "center",
              borderRadius: "50%",
              color: "#fff",
              background: gradients.glow,
              border: `3px solid ${neu.night.base}`,
              boxShadow: neu.night.shadow.raisedSm,
            }}
          >
            <WorkRounded />
          </Box>
        </NotchBar>
        <Container maxWidth="md" sx={{ pt: { xs: 6.5, md: 8 }, pb: { xs: 1, md: 2 } }}>
          <Typography
            component="h1"
            sx={{
              fontSize: "clamp(1.625rem, 1.2rem + 2vw, 2.5rem)",
              fontWeight: 800,
              lineHeight: 1.15,
              letterSpacing: "-0.02em",
            }}
          >
            Jobs that fit your resume
          </Typography>
          <Typography sx={{ mt: 1, color: neu.night.soft, maxWidth: "58ch", lineHeight: 1.6 }}>
            We search by the job title and location in your resume, then rank each opening by how
            well it matches your skills. Your resume itself is never sent to a job board.
          </Typography>

          <Box
            component="form"
            role="search"
            aria-label="Job search"
            onSubmit={handleSubmit}
            sx={{
              mt: 3,
              display: "grid",
              gap: 1.5,
              gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
            }}
          >
            {resumes && resumes.length > 1 && (
              <Field id="jobs-resume" label="Match against" select sx={{ gridColumn: { sm: "1 / -1" } }}>
                <TextField
                  select
                  fullWidth
                  hiddenLabel
                  size="small"
                  name="resume"
                  value={selected?.id || ""}
                  onChange={(event) => setResumeId(event.target.value)}
                  SelectProps={{ labelId: "jobs-resume-label", id: "jobs-resume", MenuProps: MENU_PROPS }}
                  sx={fieldSx}
                >
                  {resumes.map((record) => (
                    <MenuItem key={record.id} value={record.id}>
                      {record.metadata?.title || "Untitled resume"}
                    </MenuItem>
                  ))}
                </TextField>
              </Field>
            )}
            <Field id="jobs-what" label="Job title or keyword">
              <TextField
                id="jobs-what"
                fullWidth
                hiddenLabel
                size="small"
                name="what"
                placeholder="e.g. Frontend developer"
                autoComplete="off"
                value={form.what}
                inputRef={titleRef}
                onChange={(event) => setForm((current) => ({ ...current, what: event.target.value }))}
                inputProps={{ maxLength: 80 }}
                sx={fieldSx}
              />
            </Field>
            <Field id="jobs-where" label="City or region (optional)">
              <TextField
                id="jobs-where"
                fullWidth
                hiddenLabel
                size="small"
                name="where"
                placeholder="Anywhere in the country"
                autoComplete="off"
                value={form.where}
                onChange={(event) => setForm((current) => ({ ...current, where: event.target.value }))}
                inputProps={{ maxLength: 80 }}
                sx={fieldSx}
              />
            </Field>
            <Field id="jobs-country" label="Country" select>
              <TextField
                select
                fullWidth
                hiddenLabel
                size="small"
                name="country"
                value={form.country}
                onChange={(event) => setForm((current) => ({ ...current, country: event.target.value }))}
                SelectProps={{ labelId: "jobs-country-label", id: "jobs-country", MenuProps: MENU_PROPS }}
                sx={fieldSx}
              >
                {JOB_COUNTRIES.map((country) => (
                  <MenuItem key={country.code} value={country.code}>
                    {country.name}
                  </MenuItem>
                ))}
              </TextField>
            </Field>
            <Box
              sx={{
                display: "flex",
                alignItems: "flex-end",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: 1.5,
              }}
            >
              <FormControlLabel
                control={
                  <Switch
                    checked={form.remoteOnly}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, remoteOnly: event.target.checked }))
                    }
                    sx={{
                      "& .MuiSwitch-track": { backgroundColor: neu.night.muted, opacity: 0.6 },
                      "& .Mui-checked + .MuiSwitch-track": { backgroundColor: "#BFADFF", opacity: 0.9 },
                      "& .Mui-checked .MuiSwitch-thumb": { backgroundColor: "#fff" },
                    }}
                  />
                }
                label="Remote only"
                sx={{ color: "#fff", ml: 0, minHeight: 46, "& .MuiFormControlLabel-label": { fontWeight: 600, fontSize: "0.9375rem" } }}
              />
              <Button
                type="submit"
                variant="contained"
                startIcon={<SearchRounded />}
                disabled={results.status === "loading"}
                sx={{
                  minHeight: 46,
                  px: 3,
                  borderRadius: 999,
                  fontWeight: 700,
                  color: "#fff",
                  background: gradients.glow,
                  boxShadow: neu.night.shadow.brand,
                  "&.Mui-disabled": { color: "rgba(255,255,255,0.75)", opacity: 0.7 },
                }}
              >
                Search jobs
              </Button>
            </Box>
          </Box>
        </Container>
      </NightPanel>

      <CurvedSheet component="main">
        <Container maxWidth="md" sx={{ pt: { xs: 3, md: 4 }, pb: { xs: 14, sm: 10 } }}>
          <Tabs
            value={tab}
            onChange={(_, value) => setTab(value)}
            aria-label="Job lists"
            sx={{ mb: 3 }}
          >
            <Tab value="matches" label="Matches" />
            <Tab value="saved" label={`Saved (${saved.length})`} />
            <Tab value="applied" label={`Applied (${applied.length + appliedDirect.length})`} />
          </Tabs>

          {tab === "matches" && renderMatches()}
          {tab === "saved" &&
            renderTracked(
              saved,
              <Message title="Nothing saved yet">
                Tap the bookmark on a job to keep it here while you tailor your resume for it.
              </Message>,
            )}
          {tab === "applied" &&
            renderTracked(
              applied,
              <Message title="No applications tracked yet">
                After you apply for a job, choose “Mark as applied” to keep a record of it here.
              </Message>,
              appliedDirect,
            )}

          <Typography sx={{ mt: 4, fontSize: "0.8125rem", color: ink[500], lineHeight: 1.6 }}>
            {results.attribution && (
              <>
                <Link href={results.attribution.url} target="_blank" rel="noopener noreferrer">
                  {results.attribution.label}
                </Link>
                .{" "}
              </>
            )}
            Apply opens the listing on the job board in a new tab. Saved jobs and jobs you mark as
            applied are kept in this browser only. When you apply to an employer on MakeMyForte,
            that employer receives a copy of the resume you choose.
          </Typography>
        </Container>
      </CurvedSheet>

      <ApplyDialog
        job={applyFor}
        resumes={resumes || []}
        defaultResumeId={selected?.id || ""}
        account={currentUser}
        onClose={() => setApplyFor(null)}
        onApply={handleDirectApply}
      />
      <Dialog open={Boolean(withdrawing)} onClose={() => setWithdrawing(null)} aria-labelledby="withdraw-title">
        <DialogTitle id="withdraw-title">Withdraw this application?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            {withdrawing?.company || "The employer"} will no longer see your application for “
            {withdrawing?.title}” or the resume copy you sent.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => setWithdrawing(null)}>Keep application</Button>
          <Button color="error" variant="contained" onClick={confirmWithdraw}>
            Withdraw
          </Button>
        </DialogActions>
      </Dialog>
      <Snackbar open={Boolean(notice)} autoHideDuration={5000} onClose={() => setNotice("")} message={notice} />

      <Dock
        label="Jobs"
        sx={{ display: { xs: "flex", sm: "none" } }}
        left={[
          {
            key: "resumes",
            label: "Resumes",
            icon: <HomeRounded />,
            onClick: () => navigate("/dashboard"),
          },
        ]}
        right={[
          {
            key: "saved",
            label: "Saved",
            icon: <BookmarkRounded />,
            selected: tab === "saved",
            onClick: () => setTab("saved"),
          },
        ]}
        center={{
          label: "Search jobs",
          icon: <SearchRounded sx={{ fontSize: 28 }} />,
          onClick: () => {
            setTab("matches");
            window.scrollTo({ top: 0, behavior: "smooth" });
            titleRef.current?.focus({ preventScroll: true });
          },
        }}
      />
    </>
  );
}
