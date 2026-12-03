import { useState } from "react";
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Typography,
} from "@mui/material";
import OpenInNewRounded from "@mui/icons-material/OpenInNewRounded";
import PublicOffRounded from "@mui/icons-material/PublicOffRounded";
import PublicRounded from "@mui/icons-material/PublicRounded";
import RefreshRounded from "@mui/icons-material/RefreshRounded";
import { listPublished, takedownPublished } from "../../services/adminService";
import { ink, neu } from "../../design/tokens";
import { Card, EmptyNotice, ErrorNotice, LoadingRows } from "./ui";
import { formatDate, formatNumber, useAsync } from "./adminUtils";

const PublishedSection = ({ onNotice, onOpenUser }) => {
  const { data, error, loading, reload } = useAsync(
    (force) => listPublished({ force: force === true }),
    [],
  );
  const [target, setTarget] = useState(null);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");
  const items = data?.items || [];

  const takedown = async () => {
    setBusy(true);
    setFailure("");
    try {
      await takedownPublished(target.uid, target.resumeId);
      setTarget(null);
      onNotice("Public link removed.");
      reload();
    } catch (problem) {
      setFailure(problem?.message || "Couldn't remove the link. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card
      title="Published resumes"
      subtitle={data ? `${formatNumber(items.length)} shared with a public link` : "Resumes shared with a public link"}
      headingId="published-heading"
      action={
        <Button variant="outlined" startIcon={<RefreshRounded />} onClick={() => reload(true)} disabled={loading}>
          Refresh
        </Button>
      }
    >
      {error && <ErrorNotice message={error} onRetry={() => reload(true)} sx={{ mb: 2 }} />}
      {(data?.indexing?.pending || 0) > 0 && (
        <Alert severity="info" sx={{ mb: 2 }}>
          Still checking {formatNumber(data.indexing.pending)} more accounts. Refresh in a moment.
        </Alert>
      )}
      {!data && loading ? (
        <LoadingRows rows={4} height={72} label="Loading published resumes" />
      ) : items.length ? (
        <Box component="ul" sx={{ listStyle: "none", p: 0, m: 0 }}>
          {items.map((item) => (
            <Box
              component="li"
              key={`${item.uid}/${item.resumeId}`}
              sx={{
                display: "flex",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 1.5,
                p: { xs: 1.5, sm: 2 },
                mb: 1.5,
                borderRadius: "20px",
                background: neu.face,
                boxShadow: neu.shadow.raisedSm,
              }}
            >
              <Box sx={{ flex: "1 1 220px", minWidth: 0 }}>
                <Typography noWrap sx={{ fontWeight: 700, color: ink[900] }}>
                  {item.title}
                </Typography>
                <Typography sx={{ fontSize: "0.8125rem", color: ink[500], overflowWrap: "anywhere" }}>
                  <Box
                    component="button"
                    type="button"
                    onClick={() => onOpenUser(item.uid)}
                    sx={{
                      p: 0,
                      border: 0,
                      background: "none",
                      font: "inherit",
                      color: "primary.dark",
                      fontWeight: 600,
                      textDecoration: "underline",
                      cursor: "pointer",
                      "&:focus-visible": { outline: "2px solid", outlineColor: "primary.main", outlineOffset: 2 },
                    }}
                  >
                    {item.ownerEmail || "Unknown owner"}
                  </Box>{" "}
                  · Published {formatDate(item.publishedAt)}
                </Typography>
              </Box>
              <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
                <Button
                  component="a"
                  href={`/preview-only/${item.uid}/${item.resumeId}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  variant="outlined"
                  endIcon={<OpenInNewRounded />}
                  aria-label={`Open ${item.title} in a new tab`}
                >
                  Open
                </Button>
                <Button
                  variant="outlined"
                  color="error"
                  startIcon={<PublicOffRounded />}
                  onClick={() => {
                    setFailure("");
                    setTarget(item);
                  }}
                  aria-label={`Take down ${item.title}`}
                >
                  Take down
                </Button>
              </Box>
            </Box>
          ))}
        </Box>
      ) : (
        !error && (
          <EmptyNotice icon={<PublicRounded />} title="No published resumes">
            When someone shares a resume with a public link, it is listed here.
          </EmptyNotice>
        )
      )}

      <Dialog
        open={Boolean(target)}
        onClose={busy ? undefined : () => setTarget(null)}
        aria-labelledby="takedown-title"
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle id="takedown-title">Take down this public resume?</DialogTitle>
        <DialogContent>
          <Typography sx={{ color: ink[700] }}>
            The public link for <strong>{target?.title}</strong> will stop working. The owner keeps
            their private resume and can publish it again.
          </Typography>
          {failure && (
            <Alert severity="error" sx={{ mt: 2 }}>
              {failure}
            </Alert>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => setTarget(null)} disabled={busy}>
            Cancel
          </Button>
          <Button variant="contained" color="error" onClick={takedown} disabled={busy}>
            {busy ? "Removing…" : "Take down"}
          </Button>
        </DialogActions>
      </Dialog>
    </Card>
  );
};

export default PublishedSection;
