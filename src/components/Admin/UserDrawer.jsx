import { useState } from "react";
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Drawer,
  IconButton,
  TextField,
  Typography,
} from "@mui/material";
import CloseRounded from "@mui/icons-material/CloseRounded";
import BlockRounded from "@mui/icons-material/BlockRounded";
import CheckCircleOutlineRounded from "@mui/icons-material/CheckCircleOutlineRounded";
import DeleteForeverRounded from "@mui/icons-material/DeleteForeverRounded";
import { deleteUser, getUser, setUserDisabled } from "../../services/adminService";
import { ink, neu } from "../../design/tokens";
import { EventRow } from "./ActivitySection";
import { ErrorNotice, LoadingRows, StatusChip, UserAvatar } from "./ui";
import { formatAgo, formatDate, formatDateTime, useAsync } from "./adminUtils";

const Fact = ({ label, value }) => (
  <Box sx={{ minWidth: 0 }}>
    <Typography component="dt" sx={{ fontSize: "0.75rem", fontWeight: 600, color: ink[500] }}>
      {label}
    </Typography>
    <Typography component="dd" sx={{ m: 0, fontSize: "0.9375rem", fontWeight: 700, color: ink[900] }}>
      {value}
    </Typography>
  </Box>
);

const heading = { fontWeight: 700, fontSize: "1rem", color: ink[900], mt: 3, mb: 1 };

const Details = ({ uid, onChanged, onClose }) => {
  const { data, error, loading, reload } = useAsync(() => getUser(uid), [uid]);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [typed, setTyped] = useState("");

  if (!data && loading) return <LoadingRows rows={5} label="Loading account" />;
  if (!data) return <ErrorNotice message={error} onRetry={() => reload()} />;

  const { user, resumes, events } = data;
  const protectedReason = user.isSelf
    ? "This is your own account, so it can't be disabled or deleted here."
    : user.isAdmin
      ? "This account is an admin. Remove its admin access in Settings before disabling or deleting it."
      : "";

  const run = async (work, after) => {
    setBusy(true);
    setActionError("");
    try {
      await work();
      after();
    } catch (failure) {
      setActionError(failure?.message || "That didn't work. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const toggleDisabled = () =>
    run(
      () => setUserDisabled(user.uid, !user.disabled),
      () => {
        onChanged(user.disabled ? "Account enabled." : "Account disabled.");
        reload();
      },
    );
  const remove = () =>
    run(
      () => deleteUser(user.uid, typed),
      () => {
        setConfirmDelete(false);
        onChanged("Account deleted.");
        onClose();
      },
    );
  const emailMatches = typed.trim().toLowerCase() === (user.email || "").toLowerCase() && Boolean(user.email);

  return (
    <>
      <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
        <UserAvatar user={user} size={56} />
        <Box sx={{ minWidth: 0 }}>
          <Typography id="user-drawer-title" component="h2" sx={{ fontWeight: 800, fontSize: "1.25rem", color: ink[900], overflowWrap: "anywhere" }}>
            {user.name || "No name"}
          </Typography>
          <Typography sx={{ color: ink[500], fontSize: "0.9375rem", overflowWrap: "anywhere" }}>
            {user.email || "No email"}
          </Typography>
          <Box sx={{ display: "flex", gap: 1, mt: 0.75, flexWrap: "wrap" }}>
            {user.isAdmin && <StatusChip tone="brand">Admin</StatusChip>}
            {user.disabled ? <StatusChip tone="bad">Disabled</StatusChip> : <StatusChip tone="good">Active account</StatusChip>}
          </Box>
        </Box>
      </Box>

      <Box
        component="dl"
        sx={{
          display: "grid",
          gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
          gap: 2,
          m: 0,
          mt: 3,
          p: 2,
          borderRadius: "20px",
          background: neu.sunken,
          boxShadow: neu.shadow.pressed,
        }}
      >
        <Fact label="Joined" value={formatDate(user.createdAt)} />
        <Fact label="Last active" value={formatAgo(user.lastActive)} />
        <Fact label="Last sign-in" value={formatDateTime(user.lastSignIn)} />
        <Fact label="Resumes" value={resumes.length} />
      </Box>

      <Typography component="h3" sx={heading}>
        Resumes
      </Typography>
      <Typography sx={{ fontSize: "0.8125rem", color: ink[500], mb: 1 }}>
        Titles and dates only. Resume content is private to its owner.
      </Typography>
      {resumes.length ? (
        <Box component="ul" sx={{ listStyle: "none", p: 0, m: 0 }}>
          {resumes.map((resume) => (
            <Box
              component="li"
              key={resume.id}
              sx={{ display: "flex", alignItems: "center", gap: 1.5, py: 1, borderBottom: `1px solid ${neu.hairline}`, "&:last-of-type": { borderBottom: 0 } }}
            >
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography noWrap sx={{ fontWeight: 600, color: ink[900], fontSize: "0.9375rem" }}>
                  {resume.title}
                </Typography>
                <Typography sx={{ fontSize: "0.8125rem", color: ink[500] }}>
                  Edited {formatAgo(resume.lastModified)}
                </Typography>
              </Box>
              {resume.published && <StatusChip tone="good">Public link</StatusChip>}
            </Box>
          ))}
        </Box>
      ) : (
        <Typography sx={{ color: ink[500], fontSize: "0.9375rem" }}>No resumes yet.</Typography>
      )}

      <Typography component="h3" sx={heading}>
        Recent activity
      </Typography>
      {events.length ? (
        <Box component="ul" sx={{ listStyle: "none", p: 0, m: 0 }}>
          {events.slice(0, 30).map((event) => (
            <EventRow key={event.id} event={event} showUser={false} />
          ))}
        </Box>
      ) : (
        <Typography sx={{ color: ink[500], fontSize: "0.9375rem" }}>Nothing recorded for this account yet.</Typography>
      )}

      <Typography component="h3" sx={heading}>
        Account actions
      </Typography>
      {actionError && (
        <Alert severity="error" sx={{ mb: 1.5 }}>
          {actionError}
        </Alert>
      )}
      {protectedReason ? (
        <Alert severity="info">{protectedReason}</Alert>
      ) : (
        <Box sx={{ display: "flex", gap: 1.5, flexWrap: "wrap" }}>
          <Button
            variant="outlined"
            disabled={busy}
            startIcon={user.disabled ? <CheckCircleOutlineRounded /> : <BlockRounded />}
            onClick={toggleDisabled}
          >
            {user.disabled ? "Enable account" : "Disable account"}
          </Button>
          <Button
            variant="outlined"
            color="error"
            disabled={busy}
            startIcon={<DeleteForeverRounded />}
            onClick={() => {
              setTyped("");
              setActionError("");
              setConfirmDelete(true);
            }}
          >
            Delete account
          </Button>
        </Box>
      )}
      <Typography sx={{ fontSize: "0.8125rem", color: ink[500], mt: 1.5 }}>
        Disabling stops this person signing in and keeps their data. Deleting removes the account and
        everything stored for it.
      </Typography>

      <Dialog
        open={confirmDelete}
        onClose={busy ? undefined : () => setConfirmDelete(false)}
        aria-labelledby="delete-user-title"
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle id="delete-user-title">Delete this account?</DialogTitle>
        <DialogContent>
          <Typography sx={{ color: ink[700], mb: 2 }}>
            This permanently deletes the sign-in for <strong>{user.email}</strong>, all of its resumes,
            public links and usage history. It cannot be undone.
          </Typography>
          {actionError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {actionError}
            </Alert>
          )}
          <TextField
            autoFocus
            fullWidth
            label="Type the email address to confirm"
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            autoComplete="off"
            inputProps={{ spellCheck: false, autoCapitalize: "none" }}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => setConfirmDelete(false)} disabled={busy}>
            Cancel
          </Button>
          <Button variant="contained" color="error" disabled={!emailMatches || busy} onClick={remove}>
            {busy ? "Deleting…" : "Delete permanently"}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

const UserDrawer = ({ uid, onClose, onChanged }) => (
  <Drawer
    anchor="right"
    open={Boolean(uid)}
    onClose={onClose}
    PaperProps={{
      role: "dialog",
      "aria-modal": true,
      "aria-label": "Account details",
      sx: { width: { xs: "100vw", sm: 480 }, maxWidth: "100vw", backgroundColor: neu.base },
    }}
  >
    <Box sx={{ display: "flex", justifyContent: "flex-end", p: 1.5, pb: 0 }}>
      <IconButton aria-label="Close account details" onClick={onClose}>
        <CloseRounded />
      </IconButton>
    </Box>
    <Box sx={{ px: { xs: 2, sm: 3 }, pb: "calc(32px + env(safe-area-inset-bottom))", overflowY: "auto" }}>
      {uid && <Details key={uid} uid={uid} onChanged={onChanged} onClose={onClose} />}
    </Box>
  </Drawer>
);

export default UserDrawer;
