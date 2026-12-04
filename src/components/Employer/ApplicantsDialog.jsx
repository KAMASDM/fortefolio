import { lazy, Suspense, useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Link,
  Stack,
  Typography,
} from "@mui/material";
import ArrowBackRounded from "@mui/icons-material/ArrowBackRounded";
import { getApplicationResume, subscribeApplications } from "../../services/employerService";
import { ink, neu } from "../../design/tokens";

// The templates are heavy; load them only when a resume is opened.
const ApplicantResume = lazy(() => import("./ApplicantResume"));

const appliedOn = (at) =>
  at ? new Date(at).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "";

const Loading = ({ label }) => (
  <Box role="status" aria-label={label} sx={{ display: "flex", justifyContent: "center", py: 6 }}>
    <CircularProgress />
  </Box>
);

/** Everyone who applied to one posting, and the resume each of them sent. */
export default function ApplicantsDialog({ job, onClose }) {
  const [applications, setApplications] = useState(null);
  const [error, setError] = useState("");
  const [viewing, setViewing] = useState(null); // { application, copy, status }

  useEffect(() => {
    setApplications(null);
    setError("");
    setViewing(null);
    if (!job) return undefined;
    return subscribeApplications(job.id, setApplications, () =>
      setError("We couldn't load the applicants. Check your connection and reopen this window."),
    );
  }, [job]);

  const openResume = async (application) => {
    setViewing({ application, copy: null, status: "loading" });
    try {
      const copy = await getApplicationResume(job.id, application.uid);
      setViewing((current) =>
        current?.application.uid === application.uid
          ? { application, copy, status: copy ? "ready" : "missing" }
          : current,
      );
    } catch {
      setViewing((current) =>
        current?.application.uid === application.uid ? { application, copy: null, status: "error" } : current,
      );
    }
  };

  const renderList = () => {
    if (error) return <Alert severity="warning">{error}</Alert>;
    if (applications === null) return <Loading label="Loading applicants" />;
    if (applications.length === 0)
      return (
        <Typography sx={{ py: 4, textAlign: "center", color: ink[700] }}>
          No one has applied yet. Applications appear here as soon as they are sent.
        </Typography>
      );
    return (
      <Box component="ul" sx={{ m: 0, p: 0, display: "grid", gap: 2 }}>
        {applications.map((application) => (
          <Box
            component="li"
            key={application.uid}
            data-testid="applicant"
            sx={{ listStyle: "none", p: 2, borderRadius: "20px", background: neu.face, boxShadow: neu.shadow.raisedSm }}
          >
            <Stack direction="row" flexWrap="wrap" alignItems="flex-start" justifyContent="space-between" gap={1}>
              <Box sx={{ minWidth: 0 }}>
                <Typography component="h3" sx={{ fontWeight: 700, color: ink[900], overflowWrap: "anywhere" }}>
                  {application.name}
                </Typography>
                <Typography sx={{ fontSize: "0.875rem", color: ink[700], overflowWrap: "anywhere" }}>
                  <Link href={`mailto:${application.email}`}>{application.email}</Link>
                  {application.phone && <> · {application.phone}</>}
                </Typography>
                <Typography sx={{ mt: 0.25, fontSize: "0.8125rem", color: ink[500] }}>
                  Applied {appliedOn(application.appliedAt)}
                </Typography>
              </Box>
              <Button
                variant="outlined"
                onClick={() => openResume(application)}
                aria-label={`View ${application.name}'s resume`}
              >
                View resume
              </Button>
            </Stack>
            {application.note && (
              <Typography
                sx={{ mt: 1.25, fontSize: "0.9375rem", lineHeight: 1.55, color: ink[700], whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}
              >
                {application.note}
              </Typography>
            )}
          </Box>
        ))}
      </Box>
    );
  };

  const renderResume = () => {
    if (viewing.status === "loading") return <Loading label="Loading resume" />;
    if (viewing.status === "error")
      return <Alert severity="warning">We couldn&apos;t load this resume. Go back and try again.</Alert>;
    if (viewing.status === "missing")
      return <Alert severity="info">This applicant has withdrawn their application.</Alert>;
    return (
      <Suspense fallback={<Loading label="Loading resume" />}>
        <ApplicantResume copy={viewing.copy} />
      </Suspense>
    );
  };

  return (
    <Dialog
      open={Boolean(job)}
      onClose={onClose}
      fullWidth
      maxWidth="md"
      aria-labelledby="applicants-dialog-title"
    >
      {job && (
        <>
          <DialogTitle id="applicants-dialog-title">
            {viewing ? `${viewing.application.name}’s resume` : `Applicants for ${job.title}`}
          </DialogTitle>
          <DialogContent>{viewing ? renderResume() : renderList()}</DialogContent>
          <DialogActions sx={{ px: 3, pb: 2.5 }}>
            {viewing && (
              <Button startIcon={<ArrowBackRounded />} onClick={() => setViewing(null)} sx={{ mr: "auto" }}>
                All applicants
              </Button>
            )}
            <Button onClick={onClose}>Close</Button>
          </DialogActions>
        </>
      )}
    </Dialog>
  );
}
