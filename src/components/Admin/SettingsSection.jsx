import { useState } from "react";
import { Alert, Box, Button, TextField, Tooltip, Typography } from "@mui/material";
import CheckCircleRounded from "@mui/icons-material/CheckCircleRounded";
import ErrorOutlineRounded from "@mui/icons-material/ErrorOutlineRounded";
import HistoryRounded from "@mui/icons-material/HistoryRounded";
import {
  getAuditLog,
  getHealth,
  grantAdmin,
  listAdmins,
  pruneEvents,
  revokeAdmin,
} from "../../services/adminService";
import { accent, ink, neu } from "../../design/tokens";
import { Card, EmptyNotice, ErrorNotice, LoadingRows, StatusChip, UserAvatar } from "./ui";
import { AUDIT_LABELS, formatDateTime, formatNumber, useAsync } from "./adminUtils";

const row = {
  display: "flex",
  alignItems: "center",
  flexWrap: "wrap",
  gap: 1.5,
  py: 1.25,
  borderBottom: `1px solid ${neu.hairline}`,
  "&:last-of-type": { borderBottom: 0 },
};

const Admins = ({ onNotice }) => {
  const { data, error, loading, reload } = useAsync(() => listAdmins(), []);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");

  const run = async (work, message) => {
    setBusy(true);
    setFailure("");
    try {
      await work();
      onNotice(message);
      reload();
      return true;
    } catch (problem) {
      setFailure(problem?.message || "That didn't work. Please try again.");
      return false;
    } finally {
      setBusy(false);
    }
  };
  const grant = async (event) => {
    event.preventDefault();
    if (await run(() => grantAdmin(email.trim()), "Admin access granted.")) setEmail("");
  };

  return (
    <Card
      title="Admins"
      subtitle="People who can open this panel. They must have signed in to the app at least once."
      headingId="admins-heading"
    >
      {error && <ErrorNotice message={error} onRetry={() => reload()} sx={{ mb: 2 }} />}
      {!data && loading ? (
        <LoadingRows rows={2} label="Loading admins" />
      ) : (
        <Box component="ul" aria-label="Admins" sx={{ listStyle: "none", p: 0, m: 0 }}>
          {(data?.admins || []).map((admin) => {
            const reason = admin.isSelf
              ? "You can't remove your own admin access."
              : admin.locked
                ? "This address is set on the server (ADMIN_EMAILS). Remove it there first."
                : "";
            return (
              <Box component="li" key={admin.uid} sx={row}>
                <UserAvatar user={admin} size={36} />
                <Box sx={{ flex: "1 1 180px", minWidth: 0 }}>
                  <Typography noWrap sx={{ fontWeight: 700, color: ink[900], fontSize: "0.9375rem" }}>
                    {admin.name || admin.email}
                  </Typography>
                  <Typography sx={{ fontSize: "0.8125rem", color: ink[500], overflowWrap: "anywhere" }}>
                    {admin.email}
                  </Typography>
                </Box>
                {admin.isSelf && <StatusChip tone="brand">You</StatusChip>}
                {admin.locked && <StatusChip>Set on the server</StatusChip>}
                <Tooltip title={reason}>
                  <span>
                    <Button
                      variant="outlined"
                      color="error"
                      disabled={Boolean(reason) || busy}
                      onClick={() => run(() => revokeAdmin(admin.uid), "Admin access removed.")}
                      aria-label={`Remove admin access for ${admin.email}`}
                    >
                      Remove
                    </Button>
                  </span>
                </Tooltip>
                {reason && (
                  <Typography sx={{ flexBasis: "100%", fontSize: "0.8125rem", color: ink[500] }}>
                    {reason}
                  </Typography>
                )}
              </Box>
            );
          })}
        </Box>
      )}

      <Box component="form" onSubmit={grant} sx={{ display: "flex", gap: 1.5, flexWrap: "wrap", mt: 2.5 }}>
        <TextField
          size="small"
          type="email"
          label="Email of the account to make admin"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          autoComplete="off"
          sx={{ flex: "1 1 260px", maxWidth: 420 }}
        />
        <Button type="submit" variant="contained" disabled={busy || !email.trim()}>
          Grant admin access
        </Button>
      </Box>
      {failure && (
        <Alert severity="error" sx={{ mt: 2 }}>
          {failure}
        </Alert>
      )}
    </Card>
  );
};

const Check = ({ ok, label, help }) => (
  <Box component="li" sx={{ ...row, flexWrap: "nowrap", alignItems: "flex-start" }}>
    {ok ? (
      <CheckCircleRounded aria-hidden sx={{ color: accent.mint, mt: "2px" }} />
    ) : (
      <ErrorOutlineRounded aria-hidden sx={{ color: accent.amber, mt: "2px" }} />
    )}
    <Box sx={{ minWidth: 0 }}>
      <Typography sx={{ fontWeight: 600, color: ink[900], fontSize: "0.9375rem" }}>
        {label}: {ok ? "OK" : "needs attention"}
      </Typography>
      {!ok && help && <Typography sx={{ fontSize: "0.8125rem", color: ink[500] }}>{help}</Typography>}
    </Box>
  </Box>
);

const Health = ({ onNotice }) => {
  const { data, error, loading, reload } = useAsync(() => getHealth(), []);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");

  const prune = async () => {
    setBusy(true);
    setFailure("");
    try {
      const result = await pruneEvents();
      onNotice(`${formatNumber(result.removed)} old usage events removed.`);
      reload();
    } catch (problem) {
      setFailure(problem?.message || "Couldn't remove old events. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card
      title="Server health"
      subtitle="Whether the pieces this panel relies on are set up"
      headingId="health-heading"
      action={
        <Button variant="outlined" onClick={() => reload()} disabled={loading}>
          Check again
        </Button>
      }
    >
      {!data && loading ? (
        <LoadingRows rows={3} height={40} label="Checking the server" />
      ) : !data ? (
        <>
          <Box component="ul" sx={{ listStyle: "none", p: 0, m: 0, mb: 2 }}>
            <Check ok={false} label="Server functions" help="The admin function did not answer." />
          </Box>
          <ErrorNotice message={error} onRetry={() => reload()} />
        </>
      ) : (
        <>
          <Box component="ul" sx={{ listStyle: "none", p: 0, m: 0 }}>
            <Check ok label="Server functions" />
            <Check
              ok={data.adminEmailsConfigured}
              label="ADMIN_EMAILS"
              help="Not set. Add the owner's address in the hosting environment so access can be recovered."
            />
            <Check
              ok={data.serviceAccountConfigured}
              label="Firebase service account"
              help="FIREBASE_SERVICE_ACCOUNT_JSON is not set; the server is using default credentials."
            />
            <Check
              ok={data.database && data.databaseUrlConfigured}
              label="Database"
              help="The server could not read the database. Check FIREBASE_DATABASE_URL."
            />
            <Check ok={data.aiConfigured} label="AI assistant key" help="GEMINI_API_KEY is not set, so AI tools are off." />
          </Box>
          <Box sx={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 1.5, mt: 2 }}>
            <Typography sx={{ flex: "1 1 240px", fontSize: "0.875rem", color: ink[700] }}>
              {formatNumber(data.eventsStored)} usage events stored. Events older than{" "}
              {data.eventRetentionDays} days are not used by this panel.
            </Typography>
            <Button variant="outlined" onClick={prune} disabled={busy}>
              {busy ? "Removing…" : `Remove events older than ${data.eventRetentionDays} days`}
            </Button>
          </Box>
          {failure && (
            <Alert severity="error" sx={{ mt: 2 }}>
              {failure}
            </Alert>
          )}
        </>
      )}
    </Card>
  );
};

const AuditLog = ({ refreshKey }) => {
  const { data, error, loading, reload } = useAsync(() => getAuditLog(), [refreshKey]);
  const entries = data?.entries || [];
  return (
    <Card
      title="Audit log"
      subtitle="Changes made from this panel, most recent first"
      headingId="audit-heading"
      action={
        <Button variant="outlined" onClick={() => reload()} disabled={loading}>
          Refresh
        </Button>
      }
    >
      {error && <ErrorNotice message={error} onRetry={() => reload()} sx={{ mb: 2 }} />}
      {!data && loading ? (
        <LoadingRows rows={4} height={44} label="Loading audit log" />
      ) : entries.length ? (
        <Box sx={{ overflowX: "auto" }}>
          <Box
            component="table"
            sx={{
              width: "100%",
              minWidth: 520,
              borderCollapse: "collapse",
              fontSize: "0.875rem",
              "& th": { textAlign: "left", fontSize: "0.75rem", fontWeight: 700, color: ink[500], textTransform: "uppercase", letterSpacing: "0.04em", pb: 1, pr: 2 },
              "& td": { py: 1.25, pr: 2, borderTop: `1px solid ${neu.hairline}`, color: ink[700], verticalAlign: "top", overflowWrap: "anywhere" },
            }}
          >
            <thead>
              <tr>
                <th scope="col">When</th>
                <th scope="col">Admin</th>
                <th scope="col">Change</th>
                <th scope="col">Target</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((entry) => (
                <tr key={entry.id}>
                  <td style={{ whiteSpace: "nowrap" }}>{formatDateTime(entry.at)}</td>
                  <td>{entry.adminEmail || entry.adminUid}</td>
                  <Box component="td" sx={{ fontWeight: 600, color: `${ink[900]} !important` }}>
                    {AUDIT_LABELS[entry.action] || entry.action}
                  </Box>
                  <td>{entry.detail || entry.target}</td>
                </tr>
              ))}
            </tbody>
          </Box>
        </Box>
      ) : (
        !error && (
          <EmptyNotice icon={<HistoryRounded />} title="No changes recorded yet">
            Every change made from this panel is listed here.
          </EmptyNotice>
        )
      )}
    </Card>
  );
};

const SettingsSection = ({ onNotice }) => {
  const [changes, setChanges] = useState(0);
  const notice = (message) => {
    setChanges((value) => value + 1);
    onNotice(message);
  };
  return (
    <Box sx={{ display: "grid", gap: { xs: 2, sm: 3 } }}>
      <Admins onNotice={notice} />
      <Health onNotice={notice} />
      <AuditLog refreshKey={changes} />
    </Box>
  );
};

export default SettingsSection;
