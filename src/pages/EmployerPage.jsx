import { useEffect, useState } from "react";
import { Link as RouterLink } from "react-router-dom";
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
  IconButton,
  Snackbar,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import AddRounded from "@mui/icons-material/AddRounded";
import ArrowBackRounded from "@mui/icons-material/ArrowBackRounded";
import BusinessCenterRounded from "@mui/icons-material/BusinessCenterRounded";
import { useAuth } from "../context/AuthContext";
import { CurvedSheet, NightPanel } from "../components/Neu/NightPanel";
import NotchBar from "../components/Neu/NotchBar";
import ForteFolioLogo from "../components/DashboardPage/ForteFolioLogo";
import JobPostDialog from "../components/Employer/JobPostDialog";
import ApplicantsDialog from "../components/Employer/ApplicantsDialog";
import { nightRaised } from "../design/neumorphic";
import { accent, gradients, ink, neu } from "../design/tokens";
import {
  createJobPost,
  deleteJobPost,
  saveEmployer,
  setJobPostStatus,
  subscribeApplications,
  subscribeEmployer,
  subscribeMyJobPosts,
  updateJobPost,
} from "../services/employerService";
import { LIMITS, validateEmployer } from "../services/employer/jobPostModel";
import { formatPosted, formatSalary } from "../services/jobs/jobMatch";
import { track } from "../services/usage";

const cardSx = {
  p: { xs: 2, sm: 3 },
  borderRadius: "24px",
  background: neu.face,
  boxShadow: neu.shadow.raised,
};

const STEPS = [
  ["Register your company", "Sign in with Google and add your company name and a contact email."],
  ["Post a job", "Describe the role and the skills you need. It appears to job seekers straight away."],
  ["Receive resumes", "People apply with the resume they built here. Read each one and reply by email."],
];

const HowItWorks = () => (
  <Box component="ol" sx={{ m: 0, p: 0, display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", md: "repeat(3, 1fr)" } }}>
    {STEPS.map(([title, body], index) => (
      <Box component="li" key={title} sx={{ ...cardSx, listStyle: "none" }}>
        <Typography sx={{ fontWeight: 800, color: "primary.main" }}>Step {index + 1}</Typography>
        <Typography component="h3" sx={{ mt: 0.5, fontWeight: 700, color: ink[900] }}>
          {title}
        </Typography>
        <Typography sx={{ mt: 0.5, color: ink[700], lineHeight: 1.6 }}>{body}</Typography>
      </Box>
    ))}
  </Box>
);

/** Registers the company, or edits the profile when `employer` is given. */
const CompanyForm = ({ employer, account, onSave, onCancel }) => {
  const [form, setForm] = useState({
    companyName: employer?.companyName || "",
    contactEmail: employer?.contactEmail || account?.email || "",
    website: employer?.website || "",
    location: employer?.location || "",
    about: employer?.about || "",
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [failure, setFailure] = useState("");

  const field = (name) => ({
    value: form[name],
    onChange: (event) => setForm((current) => ({ ...current, [name]: event.target.value })),
    error: Boolean(errors[name]),
    helperText: errors[name],
    fullWidth: true,
  });

  const submit = async (event) => {
    event.preventDefault();
    if (saving) return;
    const { values, errors: found } = validateEmployer(form);
    setErrors(found);
    if (Object.keys(found).length) return;
    setSaving(true);
    setFailure("");
    try {
      await onSave(values);
    } catch {
      setFailure("Your company details were not saved. Check your connection and try again.");
    }
    setSaving(false);
  };

  return (
    <Box component="form" onSubmit={submit} noValidate aria-labelledby="company-form-title" sx={cardSx}>
      <Typography id="company-form-title" component="h2" sx={{ fontSize: "1.25rem", fontWeight: 800, color: ink[900] }}>
        {employer ? "Company details" : "Register as an employer"}
      </Typography>
      <Typography sx={{ mt: 0.5, mb: 2.5, color: ink[700], lineHeight: 1.6 }}>
        Your company name is shown on every job you post. The contact email stays private.
      </Typography>
      <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" } }}>
        <TextField
          label="Company name"
          inputProps={{ maxLength: LIMITS.companyName[1] }}
          autoComplete="organization"
          required
          {...field("companyName")}
        />
        <TextField
          label="Contact email"
          type="email"
          inputProps={{ maxLength: LIMITS.email }}
          autoComplete="email"
          required
          {...field("contactEmail")}
        />
        <TextField
          label="Website (optional)"
          placeholder="https://example.com"
          inputProps={{ maxLength: LIMITS.website }}
          autoComplete="url"
          {...field("website")}
        />
        <TextField
          label="Head office (optional)"
          placeholder="City, country"
          inputProps={{ maxLength: LIMITS.location }}
          {...field("location")}
        />
        <TextField
          label="About the company (optional)"
          inputProps={{ maxLength: LIMITS.about }}
          multiline
          minRows={3}
          sx={{ gridColumn: { sm: "1 / -1" } }}
          {...field("about")}
        />
      </Box>
      {failure && (
        <Alert severity="warning" sx={{ mt: 2 }}>
          {failure}
        </Alert>
      )}
      <Stack direction="row" gap={1} sx={{ mt: 2.5 }}>
        <Button
          type="submit"
          variant="contained"
          disabled={saving}
          startIcon={saving ? <CircularProgress size={16} color="inherit" /> : null}
        >
          {saving ? "Saving…" : employer ? "Save details" : "Create employer account"}
        </Button>
        {onCancel && (
          <Button onClick={onCancel} disabled={saving}>
            Cancel
          </Button>
        )}
      </Stack>
    </Box>
  );
};

const PostingCard = ({ post, onApplicants, onEdit, onStatus, onDelete }) => {
  const [count, setCount] = useState(null);
  useEffect(
    () => subscribeApplications(post.id, (applications) => setCount(applications.length), () => setCount(null)),
    [post.id],
  );
  const open = post.status === "open";
  const facts = [
    post.location || (post.remote ? "Remote" : ""),
    post.type,
    formatSalary(post),
    formatPosted(post.createdAt),
  ].filter(Boolean);
  const applicants = count === null ? "Applicants" : count === 1 ? "1 applicant" : `${count} applicants`;

  return (
    <Box component="li" data-testid="posting" sx={{ ...cardSx, listStyle: "none" }}>
      <Stack direction="row" alignItems="flex-start" justifyContent="space-between" gap={1.5}>
        <Typography component="h3" sx={{ fontSize: "1.0625rem", fontWeight: 700, color: ink[900], overflowWrap: "anywhere" }}>
          {post.title}
        </Typography>
        <Chip
          size="small"
          label={open ? "Open" : "Closed"}
          sx={
            open
              ? { bgcolor: accent.mintSoft, color: accent.mint, fontWeight: 700 }
              : { bgcolor: accent.amberSoft, color: accent.amber, fontWeight: 700 }
          }
        />
      </Stack>
      <Typography sx={{ mt: 0.5, fontSize: "0.9375rem", color: ink[700] }}>{facts.join(" · ")}</Typography>
      <Stack direction="row" flexWrap="wrap" gap={1} sx={{ mt: 2 }}>
        <Button
          variant="contained"
          onClick={() => onApplicants(post)}
          aria-label={`${applicants} for ${post.title}`}
        >
          {applicants}
        </Button>
        <Button onClick={() => onEdit(post)} aria-label={`Edit ${post.title}`}>
          Edit
        </Button>
        <Button
          onClick={() => onStatus(post, open ? "closed" : "open")}
          aria-label={`${open ? "Close" : "Reopen"} ${post.title}`}
        >
          {open ? "Close" : "Reopen"}
        </Button>
        <Button color="error" onClick={() => onDelete(post)} aria-label={`Delete ${post.title}`} sx={{ ml: { sm: "auto" } }}>
          Delete
        </Button>
      </Stack>
    </Box>
  );
};

export default function EmployerPage() {
  const { currentUser, handleGoogleLogin } = useAuth();
  const uid = currentUser?.uid;

  // undefined while loading, null when this account has not registered.
  const [employer, setEmployer] = useState(undefined);
  const [posts, setPosts] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [signingIn, setSigningIn] = useState(false);
  const [signInError, setSignInError] = useState("");
  const [editingCompany, setEditingCompany] = useState(false);
  const [postDialog, setPostDialog] = useState({ open: false, post: null });
  const [applicantsFor, setApplicantsFor] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    setEmployer(undefined);
    setLoadError("");
    if (!uid) return undefined;
    return subscribeEmployer(uid, setEmployer, () =>
      setLoadError("We couldn't load your employer account. Check your connection and reload."),
    );
  }, [uid]);

  const registered = Boolean(employer);
  useEffect(() => {
    setPosts(null);
    if (!uid || !registered) return undefined;
    return subscribeMyJobPosts(uid, setPosts, () =>
      setLoadError("We couldn't load your jobs. Check your connection and reload."),
    );
  }, [uid, registered]);

  const signIn = async () => {
    setSigningIn(true);
    setSignInError("");
    if (!(await handleGoogleLogin()))
      setSignInError("Sign-in didn't finish. If a Google window opened, complete it there, or try again.");
    setSigningIn(false);
  };

  const saveCompany = async (values) => {
    await saveEmployer(uid, values, employer || null);
    if (!employer) track("employer_registered");
    setEditingCompany(false);
    setNotice(employer ? "Company details saved." : "Your employer account is ready. Post your first job.");
  };

  const savePost = async (values, post) => {
    if (post) await updateJobPost(post, values);
    else {
      await createJobPost(uid, employer, values);
      track("job_posted");
    }
    setPostDialog({ open: false, post: null });
    setNotice(post ? "Job updated." : "Your job is live. Job seekers can apply now.");
  };

  const changeStatus = async (post, status) => {
    try {
      await setJobPostStatus(post.id, status);
      setNotice(status === "open" ? "Job reopened." : "Job closed. It no longer accepts applications.");
    } catch {
      setNotice("That change was not saved. Please try again.");
    }
  };

  const confirmDelete = async () => {
    const post = deleting;
    setDeleting(null);
    try {
      await deleteJobPost(post.id);
      setNotice("Job deleted.");
    } catch {
      setNotice("The job was not deleted. Please try again.");
    }
  };

  const heading = employer ? employer.companyName : "Hire through MakeMyForte";
  const intro = employer
    ? "Post jobs and read the resumes people send you."
    : "Post a job for free and receive resumes from people who built them here.";

  const renderBody = () => {
    if (!currentUser) {
      return (
        <Stack gap={3}>
          <HowItWorks />
          <Box sx={{ textAlign: "center" }}>
            <Button
              variant="contained"
              size="large"
              onClick={signIn}
              disabled={signingIn}
              startIcon={signingIn ? <CircularProgress size={18} color="inherit" /> : null}
            >
              {signingIn ? "Signing in…" : "Continue with Google"}
            </Button>
            {signInError && (
              <Alert severity="warning" sx={{ mt: 2, textAlign: "left" }}>
                {signInError}
              </Alert>
            )}
          </Box>
        </Stack>
      );
    }
    if (loadError) return <Alert severity="warning">{loadError}</Alert>;
    if (employer === undefined) {
      return (
        <Box role="status" aria-label="Loading your employer account" sx={{ display: "flex", justifyContent: "center", py: 8 }}>
          <CircularProgress />
        </Box>
      );
    }
    if (!employer) {
      return (
        <Stack gap={3}>
          <CompanyForm account={currentUser} onSave={saveCompany} />
          <HowItWorks />
        </Stack>
      );
    }
    if (editingCompany) {
      return (
        <CompanyForm
          employer={employer}
          account={currentUser}
          onSave={saveCompany}
          onCancel={() => setEditingCompany(false)}
        />
      );
    }
    return (
      <>
        <Stack direction="row" flexWrap="wrap" alignItems="center" justifyContent="space-between" gap={1.5} sx={{ mb: 3 }}>
          <Typography component="h2" sx={{ fontSize: "1.25rem", fontWeight: 800, color: ink[900] }}>
            Your jobs
          </Typography>
          <Stack direction="row" gap={1}>
            <Button onClick={() => setEditingCompany(true)}>Company details</Button>
            <Button
              variant="contained"
              startIcon={<AddRounded />}
              onClick={() => setPostDialog({ open: true, post: null })}
            >
              Post a job
            </Button>
          </Stack>
        </Stack>
        {posts === null ? (
          <Box role="status" aria-label="Loading your jobs" sx={{ display: "flex", justifyContent: "center", py: 6 }}>
            <CircularProgress />
          </Box>
        ) : posts.length === 0 ? (
          <Box sx={{ py: { xs: 5, sm: 7 }, textAlign: "center", maxWidth: 480, mx: "auto" }}>
            <Typography component="h3" sx={{ fontSize: "1.125rem", fontWeight: 700, color: ink[900] }}>
              No jobs posted yet
            </Typography>
            <Typography sx={{ mt: 1, color: ink[700], lineHeight: 1.6 }}>
              Post your first job. It is shown to job seekers whose search matches it, and they can
              apply with their resume in one step.
            </Typography>
          </Box>
        ) : (
          <Box component="ul" sx={{ m: 0, p: 0, display: "grid", gap: 2.5 }}>
            {posts.map((post) => (
              <PostingCard
                key={post.id}
                post={post}
                onApplicants={setApplicantsFor}
                onEdit={(target) => setPostDialog({ open: true, post: target })}
                onStatus={changeStatus}
                onDelete={setDeleting}
              />
            ))}
          </Box>
        )}
      </>
    );
  };

  const back = currentUser
    ? { to: "/dashboard", label: "Back to my resumes" }
    : { to: "/", label: "Back to the home page" };

  return (
    <>
      <NightPanel component="header" sx={{ pt: 0 }}>
        <NotchBar
          left={
            <Box sx={{ display: "flex", alignItems: "center", gap: 1.25, minWidth: 0 }}>
              <Tooltip title={back.label}>
                <IconButton
                  component={RouterLink}
                  to={back.to}
                  aria-label={back.label}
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
            <BusinessCenterRounded />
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
              overflowWrap: "anywhere",
            }}
          >
            {heading}
          </Typography>
          <Typography sx={{ mt: 1, color: neu.night.soft, maxWidth: "58ch", lineHeight: 1.6 }}>
            {intro}
          </Typography>
        </Container>
      </NightPanel>

      <CurvedSheet component="main">
        <Container maxWidth="md" sx={{ pt: { xs: 3, md: 4 }, pb: { xs: 8, sm: 10 } }}>
          {renderBody()}
        </Container>
      </CurvedSheet>

      <JobPostDialog
        open={postDialog.open}
        post={postDialog.post}
        onClose={() => setPostDialog({ open: false, post: null })}
        onSave={savePost}
      />
      <ApplicantsDialog job={applicantsFor} onClose={() => setApplicantsFor(null)} />
      <Dialog open={Boolean(deleting)} onClose={() => setDeleting(null)} aria-labelledby="delete-job-title">
        <DialogTitle id="delete-job-title">Delete this job?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            “{deleting?.title}” and every application sent to it will be removed for good. To stop
            new applications but keep the ones you have, close the job instead.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => setDeleting(null)}>Keep job</Button>
          <Button color="error" variant="contained" onClick={confirmDelete}>
            Delete job
          </Button>
        </DialogActions>
      </Dialog>
      <Snackbar
        open={Boolean(notice)}
        autoHideDuration={5000}
        onClose={() => setNotice("")}
        message={notice}
      />
    </>
  );
}
