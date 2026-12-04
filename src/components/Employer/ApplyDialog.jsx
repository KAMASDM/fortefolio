import { useEffect, useState } from "react";
import { Link as RouterLink } from "react-router-dom";
import {
  Alert,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { LIMITS, validateApplication } from "../../services/employer/jobPostModel";

/**
 * Applies to a posting made on MakeMyForte: the person picks a resume,
 * confirms how the employer can reach them and sends it.
 */
export default function ApplyDialog({ job, resumes, defaultResumeId, account, onClose, onApply }) {
  const [resumeId, setResumeId] = useState("");
  const [form, setForm] = useState({ name: "", email: "", phone: "", note: "" });
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);
  const [failure, setFailure] = useState("");

  const resume = resumes.find((record) => record.id === resumeId) || null;

  // Opening the dialog starts from the resume being matched against.
  useEffect(() => {
    if (!job) return;
    setResumeId(
      resumes.some((record) => record.id === defaultResumeId) ? defaultResumeId : resumes[0]?.id || "",
    );
    setErrors({});
    setFailure("");
    setSending(false);
    setForm((current) => ({ ...current, note: "" }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [job?.id]);

  // Contact details follow the chosen resume, falling back to the account.
  useEffect(() => {
    if (!resume) return;
    const info = resume.resumeData?.personalInfo || {};
    setForm((current) => ({
      ...current,
      name: info.fullName || account?.displayName || "",
      email: info.email || account?.email || "",
      phone: info.phone || "",
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resume?.id]);

  const change = (field) => (event) =>
    setForm((current) => ({ ...current, [field]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    if (!resume || sending) return;
    const { values, errors: found } = validateApplication(form);
    setErrors(found);
    if (Object.keys(found).length) return;
    setSending(true);
    setFailure("");
    try {
      await onApply(job, resume, values);
    } catch {
      setFailure(
        "Your application was not sent. The employer may have just closed this job, or you may be offline. Please try again.",
      );
      setSending(false);
    }
  };

  return (
    <Dialog
      open={Boolean(job)}
      onClose={sending ? undefined : onClose}
      fullWidth
      maxWidth="sm"
      aria-labelledby="apply-dialog-title"
    >
      {job && (
        <form onSubmit={submit} noValidate>
          <DialogTitle id="apply-dialog-title">
            Apply for {job.title}
            {job.company && (
              <Typography component="span" sx={{ display: "block", color: "text.secondary", fontSize: "0.9375rem" }}>
                {job.company}
              </Typography>
            )}
          </DialogTitle>
          <DialogContent>
            {resumes.length === 0 ? (
              <Alert severity="info">
                You need a resume to apply. Create one first, then come back to this job.
              </Alert>
            ) : (
              <Stack gap={2} sx={{ pt: 1 }}>
                <TextField
                  select
                  label="Resume to send"
                  value={resumeId}
                  onChange={(event) => setResumeId(event.target.value)}
                  fullWidth
                >
                  {resumes.map((record) => (
                    <MenuItem key={record.id} value={record.id}>
                      {record.metadata?.title || "Untitled resume"}
                    </MenuItem>
                  ))}
                </TextField>
                <TextField
                  label="Your name"
                  value={form.name}
                  onChange={change("name")}
                  error={Boolean(errors.name)}
                  helperText={errors.name}
                  inputProps={{ maxLength: LIMITS.name }}
                  autoComplete="name"
                  required
                  fullWidth
                />
                <TextField
                  label="Email for replies"
                  type="email"
                  value={form.email}
                  onChange={change("email")}
                  error={Boolean(errors.email)}
                  helperText={errors.email}
                  inputProps={{ maxLength: LIMITS.email }}
                  autoComplete="email"
                  required
                  fullWidth
                />
                <TextField
                  label="Phone (optional)"
                  type="tel"
                  value={form.phone}
                  onChange={change("phone")}
                  error={Boolean(errors.phone)}
                  helperText={errors.phone}
                  inputProps={{ maxLength: LIMITS.phone }}
                  autoComplete="tel"
                  fullWidth
                />
                <TextField
                  label="Note to the employer (optional)"
                  value={form.note}
                  onChange={change("note")}
                  error={Boolean(errors.note)}
                  helperText={errors.note || "A few lines on why you fit this role."}
                  inputProps={{ maxLength: LIMITS.note }}
                  multiline
                  minRows={3}
                  fullWidth
                />
                <Typography sx={{ fontSize: "0.875rem", color: "text.secondary", lineHeight: 1.55 }}>
                  {job.company || "The employer"} will receive a copy of this resume as it is now,
                  with the details above. References and sections you have hidden are left out. You
                  can withdraw the application later, which removes the copy.
                </Typography>
                {failure && <Alert severity="warning">{failure}</Alert>}
              </Stack>
            )}
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2.5 }}>
            <Button onClick={onClose} disabled={sending}>
              Cancel
            </Button>
            {resumes.length === 0 ? (
              <Button component={RouterLink} to="/dashboard" variant="contained">
                Create a resume
              </Button>
            ) : (
              <Button
                type="submit"
                variant="contained"
                disabled={sending || !resume}
                startIcon={sending ? <CircularProgress size={16} color="inherit" /> : null}
              >
                {sending ? "Sending…" : "Send application"}
              </Button>
            )}
          </DialogActions>
        </form>
      )}
    </Dialog>
  );
}
