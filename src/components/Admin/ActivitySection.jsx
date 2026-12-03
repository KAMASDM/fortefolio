import { useState } from "react";
import { Box, Button, FormControl, InputLabel, MenuItem, Select, Typography } from "@mui/material";
import RefreshRounded from "@mui/icons-material/RefreshRounded";
import TimelineRounded from "@mui/icons-material/TimelineRounded";
import { getRecentActivity } from "../../services/adminService";
import { ink, neu } from "../../design/tokens";
import { Card, EmptyNotice, ErrorNotice, LoadingRows, UserAvatar } from "./ui";
import { EVENT_LABELS, formatAgo, formatDateTime, formatNumber, useAsync } from "./adminUtils";

export const EventRow = ({ event, showUser = true, onOpenUser }) => (
  <Box
    component="li"
    sx={{
      display: "flex",
      alignItems: "center",
      gap: 1.5,
      py: 1.25,
      borderBottom: `1px solid ${neu.hairline}`,
      "&:last-of-type": { borderBottom: 0 },
    }}
  >
    {showUser && <UserAvatar user={event} size={36} />}
    <Box sx={{ flex: 1, minWidth: 0 }}>
      <Typography sx={{ fontWeight: 600, color: ink[900], fontSize: "0.9375rem", lineHeight: 1.35 }}>
        {EVENT_LABELS[event.type] || event.type}
      </Typography>
      {showUser &&
        (onOpenUser ? (
          <Box
            component="button"
            type="button"
            onClick={() => onOpenUser(event.uid)}
            sx={{
              display: "block",
              maxWidth: "100%",
              p: 0,
              border: 0,
              background: "none",
              font: "inherit",
              fontSize: "0.8125rem",
              color: "primary.dark",
              fontWeight: 600,
              textAlign: "left",
              cursor: "pointer",
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
              textDecoration: "underline",
              "&:focus-visible": { outline: "2px solid", outlineColor: "primary.main", outlineOffset: 2 },
            }}
          >
            {event.email || "Deleted account"}
          </Box>
        ) : (
          <Typography noWrap sx={{ fontSize: "0.8125rem", color: ink[500] }}>
            {event.email || "Deleted account"}
          </Typography>
        ))}
    </Box>
    <Typography
      component="time"
      dateTime={event.at ? new Date(event.at).toISOString() : undefined}
      title={formatDateTime(event.at)}
      sx={{ fontSize: "0.8125rem", color: ink[500], whiteSpace: "nowrap", flexShrink: 0 }}
    >
      {formatAgo(event.at)}
    </Typography>
  </Box>
);

const ActivitySection = ({ onOpenUser }) => {
  const [type, setType] = useState("");
  const { data, error, loading, reload } = useAsync(
    (force) => getRecentActivity({ limit: 150, type, force: force === true }),
    [type],
  );
  const events = data?.events || [];

  return (
    <Card
      title="Recent activity"
      subtitle={
        data
          ? `${formatNumber(data.total)} actions in the last 30 days. Showing the latest ${formatNumber(events.length)}.`
          : "What people did, most recent first"
      }
      headingId="activity-heading"
      action={
        <Box sx={{ display: "flex", gap: 1.5, flexWrap: "wrap", alignItems: "center" }}>
          <FormControl size="small" sx={{ minWidth: 200 }}>
            <InputLabel id="activity-type-label">Show</InputLabel>
            <Select
              labelId="activity-type-label"
              label="Show"
              value={type}
              onChange={(event) => setType(event.target.value)}
            >
              <MenuItem value="">All actions</MenuItem>
              {Object.entries(EVENT_LABELS).map(([key, label]) => (
                <MenuItem key={key} value={key}>
                  {label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <Button variant="outlined" startIcon={<RefreshRounded />} onClick={() => reload(true)} disabled={loading}>
            Refresh
          </Button>
        </Box>
      }
    >
      {error && <ErrorNotice message={error} onRetry={() => reload(true)} sx={{ mb: 2 }} />}
      {!data && loading ? (
        <LoadingRows rows={6} label="Loading activity" />
      ) : events.length ? (
        <Box component="ul" sx={{ listStyle: "none", p: 0, m: 0 }}>
          {events.map((event) => (
            <EventRow key={`${event.uid}-${event.id}`} event={event} onOpenUser={onOpenUser} />
          ))}
        </Box>
      ) : (
        !error && (
          <EmptyNotice icon={<TimelineRounded />} title={type ? "Nothing of this kind yet" : "No activity recorded yet"}>
            {type
              ? "Choose another action, or check back later."
              : "Actions appear here once people use the updated app."}
          </EmptyNotice>
        )
      )}
    </Card>
  );
};

export default ActivitySection;
