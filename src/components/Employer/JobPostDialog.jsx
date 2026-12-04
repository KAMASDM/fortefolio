import { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  MenuItem,
  Stack,
  Switch,
  TextField,
} from "@mui/material";
import { JOB_COUNTRIES } from "../../services/jobs/jobMatch";
import {
  JOB_TYPES,
  LIMITS,
  SALARY_CURRENCIES,
  SALARY_PERIODS,
  validateJobPost,
} from "../../services/employer/jobPostModel";

const BLANK = {
  title: "",
  description: "",
  location: "",
  country: "",
  remote: false,
  type: "Full-time",
  salaryMin: "",
  salaryMax: "",
  salaryCurrency: "USD",
  salaryPeriod: "year",
};

/** Creates a posting, or edits `post` when one is given. */
export default function JobPostDialog({ open, post, onClose, onSave }) {
  const [form, setForm] = useState(BLANK);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [failure, setFailure] = useState("");

  useEffect(() => {
    if (!open) return;
    setForm(
      post
        ? {
            ...BLANK,
            ...Object.fromEntries(Object.keys(BLANK).map((key) => [key, post[key] ?? BLANK[key]])),
          }
        : BLANK,
    );
    setErrors({});
    setFailure("");
    setSaving(false);
  }, [open, post]);

  const change = (field) => (event) =>
    setForm((current) => ({ ...current, [field]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    if (saving) return;
    const { values, errors: found } = validateJobPost(form);
    setErrors(found);
    if (Object.keys(found).length) return;
    setSaving(true);
    setFailure("");
    try {
      await onSave(values, post);
    } catch {
      setFailure("The job was not saved. Check your connection and try again.");
      setSaving(false);
    }
  };

  const field = (name) => ({
    value: form[name],
    onChange: change(name),
    error: Boolean(errors[name]),
    helperText: errors[name],
    fullWidth: true,
  });

  return (
    <Dialog
      open={open}
      onClose={saving ? undefined : onClose}
      fullWidth
      maxWidth="sm"
      aria-labelledby="job-post-dialog-title"
    >
      <form onSubmit={submit} noValidate>
        <DialogTitle id="job-post-dialog-title">{post ? "Edit job" : "Post a job"}</DialogTitle>
        <DialogContent>
          <Stack gap={2} sx={{ pt: 1 }}>
            <TextField
              label="Job title"
              placeholder="e.g. Frontend developer"
              inputProps={{ maxLength: LIMITS.title[1] }}
              required
              autoFocus
              {...field("title")}
            />
            <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" } }}>
              <TextField
                label="City or region"
                placeholder="e.g. Pune"
                inputProps={{ maxLength: LIMITS.location }}
                {...field("location")}
              />
              <TextField select label="Country" {...field("country")}>
                <MenuItem value="">Any country</MenuItem>
                {JOB_COUNTRIES.map((country) => (
                  <MenuItem key={country.code} value={country.code}>
                    {country.name}
                  </MenuItem>
                ))}
              </TextField>
              <TextField select label="Employment type" {...field("type")}>
                {JOB_TYPES.map((type) => (
                  <MenuItem key={type} value={type}>
                    {type}
                  </MenuItem>
                ))}
              </TextField>
              <FormControlLabel
                control={
                  <Switch
                    checked={form.remote}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, remote: event.target.checked }))
                    }
                  />
                }
                label="Can be done remotely"
              />
            </Box>
            <Box
              role="group"
              aria-label="Salary (optional)"
              sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr 1fr", sm: "1fr 1fr 0.8fr 0.9fr" } }}
            >
              <TextField label="Salary from" inputProps={{ inputMode: "numeric", maxLength: 12 }} {...field("salaryMin")} />
              <TextField label="Salary to" inputProps={{ inputMode: "numeric", maxLength: 12 }} {...field("salaryMax")} />
              <TextField select label="Currency" {...field("salaryCurrency")}>
                {SALARY_CURRENCIES.map((currency) => (
                  <MenuItem key={currency} value={currency}>
                    {currency}
                  </MenuItem>
                ))}
              </TextField>
              <TextField select label="Paid" {...field("salaryPeriod")}>
                {SALARY_PERIODS.map((period) => (
                  <MenuItem key={period.value} value={period.value}>
                    {period.label}
                  </MenuItem>
                ))}
              </TextField>
            </Box>
            <TextField
              label="Job description"
              placeholder="What the person will do, the skills you need, and what you offer."
              inputProps={{ maxLength: LIMITS.description[1] }}
              multiline
              minRows={6}
              maxRows={16}
              required
              {...field("description")}
              helperText={
                errors.description ||
                "Name the skills you need. Applicants are matched on the skills in their resume."
              }
            />
            {failure && <Alert severity="warning">{failure}</Alert>}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={saving}
            startIcon={saving ? <CircularProgress size={16} color="inherit" /> : null}
          >
            {saving ? "Saving…" : post ? "Save changes" : "Post job"}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
